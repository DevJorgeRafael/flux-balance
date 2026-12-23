import { useLayoutEffect, useRef } from 'react';
import { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

/**
 * The elastic standard for every segmented control in the app: the same
 * spring as the floating tab bar's pill (500 ms, damping ratio 0.74) plus a
 * jelly squash that settles after the position. One indicator travels with
 * it, so changing the selection is one continuous motion — not one fill
 * vanishing and another appearing.
 */
export const ELASTIC_SPRING = { duration: 500, dampingRatio: 0.74 } as const;
/** Bouncier spring for the jelly: same duration, lower damping ratio. */
export const ELASTIC_JELLY_SPRING = { duration: 500, dampingRatio: 0.44 } as const;
/** How much the indicator stretches across and squashes down while it travels. */
export const ELASTIC_STRETCH = 0.07;
export const ELASTIC_SQUASH = 0.06;

export interface SegmentFrame {
  /** Offset from the first segment's left edge, in layout direction. */
  x: number;
  width: number;
}

/**
 * Per-control tuning of the standard feel. The defaults are the app standard
 * (tab-pill spring, subtle jelly); a control may travel slower and squash
 * harder when its segments sit close together and the standard travel reads
 * too quick to notice.
 */
export interface ElasticFeel {
  duration?: number;
  dampingRatio?: number;
  stretch?: number;
  squash?: number;
}

export interface ElasticIndicator {
  /** False until every segment has been measured (or nothing is selected). */
  visible: boolean;
  /** Style for the absolutely positioned indicator, anchored at the first segment. */
  style: ReturnType<typeof useAnimatedStyle>;
}

/**
 * useElasticIndicator
 * Drives the sliding pill behind a segmented control. The pill springs from
 * segment to segment —position, width and colour together, on the UI thread—
 * stretching like jelly on the way and settling with a small rebound. When
 * each option has its own colour, the pill's colour is interpolated along the
 * way, so a green segment turning into a red one washes through instead of
 * popping.
 *
 * `frames` are the measured segment boxes, normalized so the first segment
 * sits at 0, and `colors` the pill colour per segment. The first placement
 * (and Reduce Motion) jumps; only a change of selection travels.
 */
export function useElasticIndicator(
  index: number,
  frames: SegmentFrame[] | null,
  colors: string[],
  reduceMotion: boolean,
  feel?: ElasticFeel
): ElasticIndicator {
  const posX = useSharedValue(0);
  const posWidth = useSharedValue(0);
  const posIndex = useSharedValue(0);
  // 0 = at rest, 1 = stretched. It springs back while the pill travels.
  const squeeze = useSharedValue(0);
  const placed = useRef(false);
  const previousIndex = useRef(index);

  const target = index >= 0 && frames ? frames[index] : undefined;
  const visible = target !== undefined && target.width > 0;

  // The effect re-runs only when the destination actually changes: parents
  // build fresh arrays each render, and a spring must not restart on those.
  // Layout effect on purpose: the spring starts at commit, before paint, so
  // a tap never waits on passive-effect scheduling to begin moving. The
  // spring itself is unchanged everywhere this hook is shared.
  const colorsKey = colors.join('|');
  const spring = {
    duration: feel?.duration ?? ELASTIC_SPRING.duration,
    dampingRatio: feel?.dampingRatio ?? ELASTIC_SPRING.dampingRatio,
  };
  const signature = `${index}|${frames?.map((frame) => `${frame.x}:${frame.width}`).join(',') ?? ''}|${colorsKey}|${spring.duration}|${spring.dampingRatio}`;

  useLayoutEffect(() => {
    if (!visible || !target) return;
    if (!placed.current || reduceMotion) {
      placed.current = true;
      previousIndex.current = index;
      posX.set(target.x);
      posWidth.set(target.width);
      posIndex.set(index);
      squeeze.set(0);
      return;
    }
    if (previousIndex.current !== index) {
      previousIndex.current = index;
      squeeze.set(1);
      squeeze.set(withSpring(0, ELASTIC_JELLY_SPRING));
    }
    posX.set(withSpring(target.x, spring));
    posWidth.set(withSpring(target.width, spring));
    posIndex.set(withSpring(index, spring));
    // The signature already encodes index, frames and colors.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  // Stable deps on purpose: the style worklet must not re-register on every
  // parent render (a view switch re-renders the whole screen while the pill
  // travels, and re-registering mid-flight is the hitch). The key changes
  // only when the colours themselves change.
  const style = useAnimatedStyle(() => {
    const stretch = squeeze.get();
    // interpolateColor needs at least two stops; a single colour is itself.
    const stops = colors.length <= 1 ? [colors[0] ?? 'transparent', colors[0] ?? 'transparent'] : colors;
    return {
      width: posWidth.get(),
      backgroundColor: interpolateColor(
        posIndex.get(),
        stops.map((_, stopIndex) => stopIndex),
        stops
      ),
      transform: [
        { translateX: posX.get() },
        { scaleX: 1 + (feel?.stretch ?? ELASTIC_STRETCH) * stretch },
        { scaleY: 1 - (feel?.squash ?? ELASTIC_SQUASH) * stretch },
      ],
    };
  }, [colorsKey]);

  return { visible, style };
}
