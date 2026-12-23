import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Text,
  TouchableOpacity,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { createStyles } from '../theme/createStyles';
import { useAllowFontScaling, useLabels } from '../theme/UIProvider';
import { useReduceMotion } from '../theme/useReduceMotion';
import { IconButton } from '../atoms/IconButton';

export const DEFAULT_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** Index 0 = Sunday, to line up with Date.getDay(). */
export const DEFAULT_WEEKDAY_NAMES = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export interface DateRange {
  start: Date;
  /** Missing while the range is half-picked (only the start was tapped). */
  end?: Date;
}

export interface DatePickerProps {
  /**
   * 'single' picks one date; 'range' picks an interval with two taps.
   * @default 'single'
   */
  mode?: 'single' | 'range';
  /** Selected date in mode="single". */
  value?: Date;
  /** Called in mode="single". */
  onChange?: (date: Date) => void;
  /** Selected range in mode="range". */
  range?: DateRange;
  /** Called in mode="range", both when setting the start and when closing the range. */
  onRangeChange?: (range: DateRange) => void;
  /** Earliest selectable day; earlier days are dimmed and the back arrow stops there. */
  minDate?: Date;
  /** Latest selectable day; later days are dimmed and the forward arrow stops there. */
  maxDate?: Date;
  /** Month shown on open if there's no `value`. @default today */
  defaultMonth?: Date;
  /** Month names. @default those from `useLabels()` */
  monthNames?: string[];
  /** Day initials, index 0 = Sunday. @default those from `useLabels()` */
  weekdayNames?: string[];
  /** 0 = Sunday, 1 = Monday. @default 0 */
  firstDayOfWeek?: 0 | 1;
  /** Reports which month became visible, by arrows or by swiping. */
  onVisibleMonthChange?: (month: Date) => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** The day's timestamp, to compare without creating a Date again in each cell. */
function dayTime(d: Date): number {
  return startOfDay(d).getTime();
}

function dayTimeOf(d: Date | undefined): number | undefined {
  return d ? dayTime(d) : undefined;
}

/** Milliseconds left until the next local midnight. */
function msUntilNextMidnight(from: Date): number {
  const next = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);
  return next.getTime() - from.getTime();
}

/** Absolute month number (year * 12 + month), to compare months with a `<`. */
function monthIndex(d: Date): number {
  return d.getFullYear() * 12 + d.getMonth();
}

/**
 * Returns the month grid: 6 rows of 7 cells. Cells outside the month are
 * null, so the layout doesn't jump in height between months (a month can
 * need 4, 5 or 6 rows depending on which day the 1st falls on).
 */
export function buildMonthGrid(year: number, month: number, firstDayOfWeek: 0 | 1): (Date | null)[][] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leading = (first.getDay() - firstDayOfWeek + 7) % 7;

  const cells: (Date | null)[] = [];
  for (let i = 0; i < leading; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length < 42) cells.push(null);

  const rows: (Date | null)[][] = [];
  for (let r = 0; r < 6; r++) rows.push(cells.slice(r * 7, r * 7 + 7));
  return rows;
}

/**
 * Months the pager can travel in each direction: a century each way. The
 * list virtualizes, so only the pages around the visible one are ever
 * rendered and the wide canvas costs nothing. It is wide enough that the
 * pager never has to recenter its content (which flashes), and a swipe past
 * the limits simply slides back.
 */
const PAGE_RADIUS = 600;
const PAGE_COUNT = PAGE_RADIUS * 2 + 1;
const MIDDLE_PAGE = PAGE_RADIUS;
const PAGES = Array.from({ length: PAGE_COUNT }, (_, index) => index);

/** Drawn size of a day; hitSlop takes the touch target to 44pt (Fitts). */
const DAY_SIZE = 36;
const MIN_TOUCH = 44;
const DAY_HIT_SLOP = (MIN_TOUCH - DAY_SIZE) / 2;
const DAY_HIT = { top: DAY_HIT_SLOP, bottom: DAY_HIT_SLOP, left: DAY_HIT_SLOP, right: DAY_HIT_SLOP };

const useStyles = createStyles((theme) => ({
  container: {
    // Raised, like Card: in dark the calendar reads as a panel, not only as a border.
    backgroundColor: theme.colors.surfaceRaised,
    borderRadius: theme.tokens.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.tokens.spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.tokens.spacing.sm },
  monthLabel: { fontSize: theme.tokens.fontSize.lg, fontWeight: theme.tokens.fontWeight.semibold, color: theme.colors.text },
  weekRow: { flexDirection: 'row' },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: theme.tokens.fontSize.xs,
    fontWeight: theme.tokens.fontWeight.semibold,
    color: theme.colors.textLight,
    paddingVertical: theme.tokens.spacing.sm,
  },
  row: { flexDirection: 'row' },
  // The plain grid shown under the pager until its first page lays out.
  pageFallback: { position: 'absolute', top: 0, left: 0, right: 0 },
  cell: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  dayButton: { width: DAY_SIZE, height: DAY_SIZE, borderRadius: DAY_SIZE / 2, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: theme.tokens.fontSize.md, color: theme.colors.text },
  daySelected: { backgroundColor: theme.colors.primary },
  dayTextSelected: { color: theme.colors.onPrimary, fontWeight: theme.tokens.fontWeight.bold },
  // The highlight of the in-between stretch goes on the cell (square, no gaps)
  // and not on the round button, so the range bar looks continuous.
  cellInRange: { backgroundColor: theme.colors.primarySoft },
  cellRangeStart: { borderTopLeftRadius: 18, borderBottomLeftRadius: 18 },
  cellRangeEnd: { borderTopRightRadius: 18, borderBottomRightRadius: 18 },
  dayTextInRange: { color: theme.colors.primaryText, fontWeight: theme.tokens.fontWeight.semibold },
  dayToday: { borderWidth: 1, borderColor: theme.colors.primary },
  dayTextDisabled: { color: theme.colors.textLight, opacity: 0.4 },
}));

type Styles = ReturnType<typeof useStyles>;

interface DayCellProps {
  day: Date;
  label: string;
  selected: boolean;
  inRange: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isToday: boolean;
  disabled: boolean;
  allowFontScaling: boolean;
  styles: Styles;
  onPress: (day: Date) => void;
}

/**
 * A calendar cell. It is memoized separately because the whole month is 42
 * cells: without this, any parent render reconciles all 42.
 */
const DayCell = memo(
  ({
    day,
    label,
    selected,
    inRange,
    isRangeStart,
    isRangeEnd,
    isToday,
    disabled,
    allowFontScaling,
    styles,
    onPress,
  }: DayCellProps) => (
    <View
      style={[
        styles.cell,
        (inRange || isRangeStart || isRangeEnd) && styles.cellInRange,
        isRangeStart && styles.cellRangeStart,
        isRangeEnd && styles.cellRangeEnd,
      ]}
    >
      <TouchableOpacity
        style={[styles.dayButton, selected && styles.daySelected, !selected && isToday && styles.dayToday]}
        onPress={() => onPress(day)}
        disabled={disabled}
        activeOpacity={PRESSED_OPACITY}
        hitSlop={DAY_HIT}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected, disabled }}
      >
        <Text
          allowFontScaling={allowFontScaling}
          style={[
            styles.dayText,
            inRange && styles.dayTextInRange,
            selected && styles.dayTextSelected,
            disabled && styles.dayTextDisabled,
          ]}
        >
          {day.getDate()}
        </Text>
      </TouchableOpacity>
    </View>
  )
);
DayCell.displayName = 'DayCell';

/**
 * DatePicker
 * Monthly calendar drawn with plain View/Text — without
 * @react-native-community/datetimepicker or any native picker, to keep the
 * library at zero dependencies and look the same on iOS and Android.
 *
 * Gestalt, common region and alignment: 6 rows of 7 cells always (the grid
 * never jumps between months), weekdays aligned over their column. Similarity:
 * every day is the same circle; state changes only fill and color (selected
 * filled, today outlined, out of range dimmed). Continuity: a range is one
 * band from start to end, not separate dots. Fitts: each day reaches a 44pt touch target (36pt circle + hitSlop).
 *
 * Continuity, again, for the month: it isn't only changed with the arrows.
 * The grid is a paged horizontal list, so on a phone the month is swiped like
 * every other page, and the arrows just jump the same pager. The list is
 * virtualized over a century each way, so pages never have to be recentered
 * (which would flash), and a swipe past a limit slides back to the month it
 * left.
 *
 * Accessibility: the month is a header, each day reads its full date, and the
 * arrows' names come from `labels` (`previousMonth`, `nextMonth`). Pages other
 * than the visible one leave the accessibility tree.
 */
const PRESSED_OPACITY = 0.7;

export const DatePicker = memo(
  ({
    mode = 'single',
    value,
    onChange,
    range,
    onRangeChange,
    minDate,
    maxDate,
    defaultMonth,
    monthNames,
    weekdayNames,
    firstDayOfWeek = 0,
    onVisibleMonthChange,
    style,
    testID,
  }: DatePickerProps) => {
    const styles = useStyles();
    const labels = useLabels();
    const allowFontScaling = useAllowFontScaling();
    const reduceMotion = useReduceMotion();
    const isRange = mode === 'range';

    const months = monthNames ?? labels.months;
    const weekdays = weekdayNames ?? labels.weekdaysShort;

    const handlePress = useCallback(
      (day: Date) => {
        if (!isRange) {
          onChange?.(day);
          return;
        }
        // First tap (or range already closed, or a tap before the start): starts
        // a new range. Second tap onward: closes it.
        if (!range?.start || range.end || dayTime(day) < dayTime(range.start)) {
          onRangeChange?.({ start: day });
        } else {
          onRangeChange?.({ start: range.start, end: day });
        }
      },
      [isRange, onChange, onRangeChange, range?.start, range?.end]
    );

    const anchor = value ?? range?.start ?? defaultMonth;
    const [visibleMonth, setVisibleMonth] = useState(
      () => new Date((anchor ?? new Date()).getFullYear(), (anchor ?? new Date()).getMonth(), 1)
    );

    // The pager is a fixed canvas of months around the one it mounted with:
    // baseMonth is what page MIDDLE_PAGE maps to.
    const baseMonth = useRef(visibleMonth);
    const listRef = useRef<FlatList<number>>(null);
    const [pageWidth, setPageWidth] = useState(0);
    const syncedWidth = useRef(0);
    // The plain grid stays mounted underneath until the pager has laid out
    // its first page: swapping it out cold left one blank frame (a blink)
    // whenever the picker opened.
    const [listLaidOut, setListLaidOut] = useState(false);

    const toPage = useCallback((month: number) => MIDDLE_PAGE + month - monthIndex(baseMonth.current), []);
    const fromPage = useCallback((page: number) => {
      const month = monthIndex(baseMonth.current) + page - MIDDLE_PAGE;
      return new Date(Math.floor(month / 12), month % 12, 1);
    }, []);
    // Clamped: an anchor centuries away from the mounted one would ask for a
    // page outside the canvas.
    const scrollToMonth = useCallback(
      (month: number, animated: boolean) => {
        const index = Math.min(Math.max(toPage(month), 0), PAGE_COUNT - 1);
        listRef.current?.scrollToIndex({ index, animated });
      },
      [toPage]
    );

    // The selected date can change from outside (controlled use): without this,
    // the calendar stayed stuck on the month it mounted with.
    const anchorMonth = anchor ? monthIndex(anchor) : undefined;
    const lastAnchorMonth = useRef(anchorMonth);
    useEffect(() => {
      if (anchorMonth === undefined || anchorMonth === lastAnchorMonth.current) return;
      lastAnchorMonth.current = anchorMonth;
      setVisibleMonth(new Date(Math.floor(anchorMonth / 12), anchorMonth % 12, 1));
      scrollToMonth(anchorMonth, false);
    }, [anchorMonth, scrollToMonth]);

    // "Today" is recalculated at the next midnight: an app left open all
    // night marked the previous day.
    const [todayTs, setTodayTs] = useState(() => dayTime(new Date()));
    useEffect(() => {
      const timer = setTimeout(() => setTodayTs(dayTime(new Date())), msUntilNextMidnight(new Date()));
      return () => clearTimeout(timer);
    }, [todayTs]);

    const orderedWeekdays = useMemo(
      () => (firstDayOfWeek === 0 ? weekdays : [...weekdays.slice(1), weekdays[0]!]),
      [weekdays, firstDayOfWeek]
    );

    // The limits are resolved once and not 42 times per render: comparing
    // timestamps is free, creating a Date per cell isn't.
    const bounds = useMemo(
      () => ({
        min: dayTimeOf(minDate),
        max: dayTimeOf(maxDate),
        start: dayTimeOf(range?.start),
        end: dayTimeOf(range?.end),
        selected: dayTimeOf(value),
      }),
      [minDate, maxDate, range?.start, range?.end, value]
    );

    // A month entirely outside the limits has nothing to pick: the arrow
    // leading there turns off instead of letting you navigate into the void.
    const visibleIndex = monthIndex(visibleMonth);
    const canGoBack = !minDate || visibleIndex > monthIndex(minDate);
    const canGoForward = !maxDate || visibleIndex < monthIndex(maxDate);

    const shiftMonth = (delta: number) => {
      const next = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth() + delta, 1);
      setVisibleMonth(next);
      onVisibleMonthChange?.(next);
      scrollToMonth(monthIndex(next), !reduceMotion);
    };

    // The width of a page is the width of the grid: the pager only exists
    // once it is known, and before that the plain grid is drawn (identical
    // pixels, so the swap isn't visible).
    const handlePagerLayout = useCallback((event: LayoutChangeEvent) => {
      const width = event.nativeEvent.layout.width;
      setPageWidth((current) => (current === width ? current : width));
    }, []);

    // A new width (rotation, resize) changes getItemLayout but not the native
    // offset in pixels: put the pager back on the visible month.
    useEffect(() => {
      if (pageWidth <= 0 || syncedWidth.current === pageWidth) return;
      syncedWidth.current = pageWidth;
      setListLaidOut(false);
      scrollToMonth(monthIndex(visibleMonth), false);
    }, [pageWidth, visibleMonth, scrollToMonth]);

    const handlePageSettled = useCallback(
      (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (pageWidth <= 0) return;
        const page = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
        const month = fromPage(page);
        const target = monthIndex(month);
        const current = monthIndex(visibleMonth);
        if (target === current) return;
        const backwards = target < current;
        if ((backwards && !canGoBack) || (!backwards && !canGoForward)) {
          // The pager ran past a limit: slide back to the month it left.
          scrollToMonth(current, !reduceMotion);
          return;
        }
        setVisibleMonth(month);
        onVisibleMonthChange?.(month);
      },
      [pageWidth, fromPage, scrollToMonth, visibleMonth, canGoBack, canGoForward, reduceMotion, onVisibleMonthChange]
    );

    const renderGrid = useCallback(
      (month: Date) => {
        const grid = buildMonthGrid(month.getFullYear(), month.getMonth(), firstDayOfWeek);
        return (
          <>
            {grid.map((row, rowIndex) => (
              <View style={styles.row} key={rowIndex}>
                {row.map((day, cellIndex) => {
                  if (!day) return <View style={styles.cell} key={cellIndex} />;

                  const t = dayTime(day);
                  const disabled = (bounds.min !== undefined && t < bounds.min) || (bounds.max !== undefined && t > bounds.max);
                  const isStart = isRange && bounds.start === t;
                  const isEnd = isRange && bounds.end === t;
                  const closed = isRange && bounds.start !== undefined && bounds.end !== undefined;
                  const between = closed && t > bounds.start! && t < bounds.end!;
                  const selected = isRange ? isStart || isEnd : bounds.selected === t;

                  return (
                    <DayCell
                      key={cellIndex}
                      day={day}
                      label={`${months[day.getMonth()]} ${day.getDate()}, ${day.getFullYear()}`}
                      selected={selected}
                      // A day outside the limits isn't painted as part of the
                      // range: it looks disabled, and that is what it is.
                      inRange={between && !disabled}
                      isRangeStart={!!closed && isStart && !disabled}
                      isRangeEnd={isEnd && !disabled}
                      isToday={t === todayTs}
                      disabled={disabled}
                      allowFontScaling={allowFontScaling}
                      styles={styles}
                      onPress={handlePress}
                    />
                  );
                })}
              </View>
            ))}
          </>
        );
      },
      [firstDayOfWeek, bounds, isRange, months, todayTs, allowFontScaling, styles, handlePress]
    );

    const currentPage = toPage(visibleIndex);
    const monthLabel = `${months[visibleMonth.getMonth()]} ${visibleMonth.getFullYear()}`;

    return (
      <View style={[styles.container, style]} testID={testID}>
        <View style={styles.header}>
          <IconButton
            iconName="chevron-left"
            accessibilityLabel={labels.previousMonth}
            disabled={!canGoBack}
            onPress={() => shiftMonth(-1)}
          />
          <Text allowFontScaling={allowFontScaling} style={styles.monthLabel} accessibilityRole="header">
            {monthLabel}
          </Text>
          <IconButton
            iconName="chevron-right"
            accessibilityLabel={labels.nextMonth}
            disabled={!canGoForward}
            onPress={() => shiftMonth(1)}
          />
        </View>

        <View style={styles.weekRow}>
          {orderedWeekdays.map((w, i) => (
            <Text allowFontScaling={allowFontScaling} key={`${w}-${i}`} style={styles.weekday}>
              {w}
            </Text>
          ))}
        </View>

        <View onLayout={handlePagerLayout}>
          {pageWidth > 0 ? (
            <>
              {!listLaidOut && (
                <View
                  pointerEvents="none"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={styles.pageFallback}
                >
                  {renderGrid(visibleMonth)}
                </View>
              )}
              <FlatList
                ref={listRef}
                data={PAGES}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onLayout={() => setListLaidOut(true)}
                keyExtractor={(page) => String(page)}
              getItemLayout={(_, index) => ({ length: pageWidth, offset: pageWidth * index, index })}
              initialScrollIndex={currentPage}
              // Only the visible month paints on open; neighbours stream in
              // by batch. The defaults render 10 pages (420 cells) in one
              // jolt, which saturates the JS thread right after opening.
              initialNumToRender={1}
              maxToRenderPerBatch={2}
              windowSize={3}
              // No extraData: changing it at every settle made the list
              // recompute its window and blank a frame. Pages re-render via
              // the renderItem closure on the picker's own renders instead.
              removeClippedSubviews={false}
              onMomentumScrollEnd={handlePageSettled}
              renderItem={({ item: page }) => {
                const isCurrent = page === currentPage;
                return (
                  <View
                    style={{ width: pageWidth }}
                    accessibilityElementsHidden={!isCurrent}
                    importantForAccessibility={isCurrent ? 'auto' : 'no-hide-descendants'}
                    testID={testID && `${testID}-page-${page === currentPage - 1 ? 'prev' : page === currentPage ? 'current' : 'next'}`}
                  >
                    {renderGrid(fromPage(page))}
                  </View>
                );
                }}
              />
            </>
          ) : (
            renderGrid(visibleMonth)
          )}
        </View>
      </View>
    );
  }
);
DatePicker.displayName = 'DatePicker';
