/**
 * Medidas de la barra flotante. Son la única fuente de verdad para el alto de
 * la barra y para el padding que las pantallas dejan para que el contenido
 * nunca quede tapado.
 */

import { Easing } from 'react-native-reanimated';

/** Alto de la píldora de la barra. */
export const TAB_BAR_HEIGHT = 64;

/** Alto de la píldora de cada pestaña; su inset debe ser igual en ambos ejes. */
export const TAB_BAR_TAB_HEIGHT = 52;

/** Separación entre la barra y el borde inferior de la pantalla. */
export const TAB_BAR_BOTTOM_MARGIN = 12;

/** Separación entre la barra y los bordes laterales de la pantalla. */
export const TAB_BAR_HORIZONTAL_MARGIN = 16;

/** Diámetro del círculo con el ＋. */
export const TAB_BAR_ACTION_SIZE = 56;

/** Separación entre la barra y el círculo con el ＋. */
export const TAB_BAR_ACTION_GAP = 12;

/** Aire que queda entre el contenido y la barra. */
export const TAB_BAR_CONTENT_GAP = 20;

/** Alto que la barra ocupa por encima del borde inferior (sin safe area). */
export const TAB_BAR_CONTENT_OFFSET = TAB_BAR_HEIGHT + TAB_BAR_BOTTOM_MARGIN;

/** Duración compartida por la píldora móvil y el cambio de ancho de los tabs. */
export const TAB_ANIMATION_DURATION = 220;

/** Duración del cruce de icono y color del tab seleccionado. */
export const TAB_SELECTION_DURATION = 180;

/** Avance mínimo de la píldora al tocar, retomado al confirmar la ruta. */
export const PILL_LEAD_DURATION = 700;

/** Curva compartida para que píldora y tabs expandidos viajen al mismo ritmo. */
export const TAB_EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const TAB_EASE_IN_OUT = Easing.bezier(0.4, 0, 0.2, 1);

/** Resorte amortiguado de la píldora: llega sin sobrepaso y asienta suave. */
export const TAB_PILL_SPRING = {
  duration: 500,
  dampingRatio: 0.74,
} as const;

/** Ancho extra de la píldora, repartido entre ambos lados del tab activo. */
export const PILL_EXTRA_WIDTH = 24;

/** Distancia que se transforma en estiramiento máximo de la píldora. */
export const PILL_STRETCH_DISTANCE = 240;

/** Compresión en X y expansión en Y mientras viaja, ligada al progreso real. */
export const PILL_DEFORM_FACTOR = 0.85;
/** Ganancia del rebote de forma cuando el resorte pasa brevemente el destino. */
export const PILL_REBOUND_GAIN = 2.5;
export const PILL_STRETCH_X = 0.1;
export const PILL_STRETCH_Y = 0.03;
