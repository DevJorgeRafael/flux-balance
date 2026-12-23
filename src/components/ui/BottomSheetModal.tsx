import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type DimensionValue,
  type FlatListProps,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
  LegacyFlatList,
  LegacyScrollView,
} from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { useColors, useInsets, useReduceMotion } from '@/components/ui/theme';
import { BackdropBlur } from '@/components/ui/BackdropBlur';
import { markPerfEnd } from '@/components/navigation/performanceMetrics';

interface BottomSheetModalProps {
  visible: boolean;
  onClose: () => void;
  blurTarget?: React.RefObject<React.ComponentRef<typeof View> | null>;
  children: React.ReactNode;
  maxHeight?: DimensionValue;
  bottomPaddingExtra?: number;
  sheetStyle?: StyleProp<ViewStyle>;
}

const OPEN_DURATION = 300;
const CLOSE_DURATION = 220;
const OPEN_EASING = Easing.bezier(0.22, 1, 0.36, 1);
const CLOSE_EASING = Easing.bezier(0.4, 0, 1, 1);
/** Drag-to-dismiss: a flick (velocity) or a pull (distance) both close it. */
const DISMISS_DISTANCE = 110;
const DISMISS_VELOCITY = 600;
/**
 * Far past the sheet's own height: the spring's slow tail (where every spring
 * creeps asymptotically) then happens fully offscreen, so the exit never
 * appears to stall near the bottom edge before the close takes over.
 */
const OFFSCREEN_TRAVEL = 1200;
/** Upward drags meet friction instead of a hard wall. */
const UPWARD_FRICTION = 0.35;

// El arrastre para cerrar nace en todo el sheet, no solo en la tira del
// handle. Cuando el contenido scrollea, el Pan corre simultáneo a su gesto
// y la hoja no se mueve hasta que el scroll llega arriba: el exceso de
// arrastre pasa a la hoja (la cesión nativa de iOS/Android). Los sheets con
// scroll registran su lista con estos componentes para participar; los que
// no scrollean se arrastran desde cualquier parte sin registrar nada.
interface SheetScrollContextValue {
  scrollRef: React.RefObject<React.ComponentRef<typeof ScrollView> | null>;
  scrollOffsetY: SharedValue<number>;
}

const SheetScrollContext = createContext<SheetScrollContextValue | null>(null);

type SheetScrollProps = Omit<ScrollViewProps, 'onScroll' | 'scrollEventThrottle'> & {
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  scrollEventThrottle?: number;
};

export function SheetScrollView({ onScroll, scrollEventThrottle, ...props }: SheetScrollProps) {
  const sheetScroll = useContext(SheetScrollContext);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    sheetScroll?.scrollOffsetY.set(
      Math.max(0, event.nativeEvent.contentOffset.y)
    );
    onScroll?.(event);
  };

  // El envoltorio de RNGH registra el handler nativo del scroll: sin él,
  // `simultaneousWithExternalGesture` no encuentra qué enlazar y el Pan de
  // la hoja le gana el gesto al contenido (no scrollea, mueve la hoja).
  return (
    <LegacyScrollView
      {...props}
      ref={sheetScroll?.scrollRef}
      onScroll={handleScroll}
      scrollEventThrottle={scrollEventThrottle ?? 16}
    />
  );
}

export function SheetFlatList<ItemT>(props: FlatListProps<ItemT>) {
  const sheetScroll = useContext(SheetScrollContext);
  const { onScroll, scrollEventThrottle, ...rest } = props;

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    sheetScroll?.scrollOffsetY.set(
      Math.max(0, event.nativeEvent.contentOffset.y)
    );
    onScroll?.(event);
  };

  return (
    <LegacyFlatList<ItemT>
      {...rest}
      ref={sheetScroll?.scrollRef as unknown as React.Ref<FlatList<ItemT>> | undefined}
      onScroll={handleScroll}
      scrollEventThrottle={scrollEventThrottle ?? 16}
    />
  );
}

export function BottomSheetModal({
  visible,
  onClose,
  blurTarget,
  children,
  maxHeight,
  bottomPaddingExtra = 24,
  sheetStyle,
}: BottomSheetModalProps) {
  const colors = useColors();
  const insets = useInsets();
  const reduceMotion = useReduceMotion();

  const [isRendered, setIsRendered] = useState(false);
  const isAnimatingIn = visible && isRendered;
  const sheetProgress = useSharedValue(0);
  // Extra travel from dragging the sheet down by its handle.
  const dragY = useSharedValue(0);
  // Scroll registrado por el contenido (si scrollea) y foto al iniciar el
  // arrastre: offset del scroll y posición de la hoja, para ceder el gesto
  // al scroll hasta arriba y poder agarrar la hoja a mitad de un spring.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const scrollOffsetY = useSharedValue(0);
  const dragStartOffsetY = useSharedValue(0);
  const dragStartY = useSharedValue(0);
  const sheetScrollContext = useMemo<SheetScrollContextValue>(
    () => ({ scrollRef, scrollOffsetY }),
    [scrollOffsetY]
  );

  const closeFromGesture = useCallback(() => onClose(), [onClose]);

  // A drag-dismiss closes immediately, like the X: the backdrop fade and the
  // sheet's own close run in parallel with the drag-out spring, instead of
  // starting only when the spring lands (which left the screen dark for a
  // beat after the sheet was already gone). If a parent ever refuses the
  // close, the sheet springs back once the exit finishes offscreen.
  const visibleRef = useRef(visible);
  useEffect(() => {
    visibleRef.current = visible;
  }, [visible]);
  const reconcileAfterDismiss = useCallback(() => {
    if (visibleRef.current) {
      dragY.set(withSpring(0, { duration: 300, dampingRatio: 0.8 }));
    }
  }, [dragY]);

  // A fresh open never inherits the last drag.
  useEffect(() => {
    if (visible) dragY.set(0);
  }, [visible, dragY]);

  useEffect(() => {
    if (!isRendered) return;
    if (isAnimatingIn) markPerfEnd('transactionModalOpen');
    sheetProgress.set(
      withTiming(isAnimatingIn ? 1 : 0, {
        duration: isAnimatingIn ? OPEN_DURATION : CLOSE_DURATION,
        easing: isAnimatingIn ? OPEN_EASING : CLOSE_EASING,
      })
    );
  }, [isAnimatingIn, isRendered, sheetProgress]);

  const sheetAnimatedStyle = useAnimatedStyle(() => {
    const value = sheetProgress.get();
    return {
      opacity: value,
      transform: [{ translateY: (1 - value) * 500 + dragY.get() }],
    };
  });

  // El arrastre nace en todo el sheet: sigue el dedo 1:1 en destino, un
  // flick (velocidad) cierra incluso desde un tirón corto y soltar antes de
  // tiempo regresa con la velocidad que traía. Si el contenido scrollea, el
  // gesto corre simultáneo a su scroll y la hoja solo recoge el arrastre
  // que sobra tras llegar arriba; agarrarla a mitad de un spring la retoma
  // desde ahí. Con reduce motion no hay gesto.
  /* eslint-disable react-hooks/refs -- los callbacks del gesto son worklets: corren fuera del render */
  const dragGesture = Gesture.Pan()
    // Range form: activates on any downward move, and after 4px upward (the
    // upward travel then meets friction instead of a hard stop).
    .activeOffsetY([-4, 0])
    .simultaneousWithExternalGesture(scrollRef as never)
    .onStart(() => {
      dragStartOffsetY.set(Math.max(0, scrollOffsetY.get()));
      dragStartY.set(dragY.get());
    })
    .onUpdate((event) => {
      const startOffsetY = dragStartOffsetY.get();
      const startY = dragStartY.get();
      const y = event.translationY;
      // Hacia abajo, el scroll se come primero su propio offset; lo que
      // sobra mueve la hoja. Hacia arriba, la hoja solo cede si el scroll
      // ya está arriba (si no, el dedo está scrolleando el contenido).
      const sheetY =
        y >= 0
          ? Math.max(0, y - startOffsetY)
          : startOffsetY > 0
            ? 0
            : y * UPWARD_FRICTION;
      dragY.set(startY + sheetY);
    })
    .onEnd((event) => {
      const effectiveDrag = Math.max(0, event.translationY - dragStartOffsetY.get());
      const shouldDismiss =
        effectiveDrag > DISMISS_DISTANCE ||
        (effectiveDrag > 0 && event.velocityY > DISMISS_VELOCITY);
      if (shouldDismiss) {
        // Close now, in sync with the backdrop fade; the spring keeps the
        // finger's velocity so the exit never stalls at a seam.
        scheduleOnRN(closeFromGesture);
        dragY.set(
          withSpring(OFFSCREEN_TRAVEL, { duration: 300, dampingRatio: 1, velocity: event.velocityY }, (finished) => {
            if (finished) scheduleOnRN(reconcileAfterDismiss);
          })
        );
      } else if (dragY.get() > 0) {
        dragY.set(withSpring(0, { duration: 300, dampingRatio: 0.8, velocity: event.velocityY }));
      } else {
        dragY.set(withSpring(0, { duration: 300, dampingRatio: 0.8 }));
      }
    });
  /* eslint-enable react-hooks/refs */

  useEffect(() => {
    const timeout = setTimeout(
      () => setIsRendered(visible),
      visible ? 0 : CLOSE_DURATION
    );
    return () => clearTimeout(timeout);
  }, [visible]);

  const handleClose = () => onClose();

  if (!isRendered) return null;

  const sheetElement = (
    <Animated.View
      layout={LinearTransition.duration(OPEN_DURATION).easing(OPEN_EASING)}
      style={[
        styles.sheet,
        {
          backgroundColor: colors.modal,
          paddingBottom: insets.bottom + bottomPaddingExtra,
          maxHeight,
        },
        sheetStyle,
        sheetAnimatedStyle,
      ]}
    >
      <View style={styles.handleRow}>
        <View style={[styles.handle, { backgroundColor: colors.textLight }]} />
      </View>
      <SheetScrollContext.Provider value={sheetScrollContext}>
        {children}
      </SheetScrollContext.Provider>
    </Animated.View>
  );

  return (
    <Modal
      visible={isRendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      {/*
        A Modal lives in its own native hierarchy: the app-level
        GestureHandlerRootView does not reach inside, so the sheet brings
        its own root for the drag gesture.
      */}
      <GestureHandlerRootView style={styles.gestureRoot}>
        <KeyboardAvoidingView
          style={styles.keyboardAvoider}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
        <BackdropBlur visible={isAnimatingIn} onPress={handleClose} blurTarget={blurTarget} />

        <View style={styles.backdrop} pointerEvents="box-none">
          {reduceMotion ? (
            sheetElement
          ) : (
            <GestureDetector gesture={dragGesture}>{sheetElement}</GestureDetector>
          )}
        </View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
  },
  keyboardAvoider: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    position: 'relative',
    zIndex: 1,
    elevation: 1,
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
    paddingTop: 24,
    zIndex: 1,
    elevation: 1,
  },
  handleRow: {
    height: 28,
    alignItems: 'center',
    justifyContent: 'flex-start',
    marginTop: -16,
    marginBottom: 2,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 9999,
    opacity: 0.45,
  },
});

