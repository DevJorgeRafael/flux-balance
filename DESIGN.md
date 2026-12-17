# Diseño de Flux Balance

Reglas de UI extraídas de correcciones del usuario. Antes de construir o cambiar UI, leer este archivo.

## Surfaces

- **Antes de crear un formulario, replicar la estructura de una pantalla existente** (`Record expense`, `New reminder`). No inventar patrones nuevos.
  Why: *inferido* — el usuario corrigió repetidamente que los formularios nuevos no se parecían a los ya construidos.
  <!-- 2026-11-23: "no te estás fijando en lo que ya está construido" -->

- **Cada sección del home lleva una sola `Card`**, con las filas separadas por divisores finos, nunca Cards apiladas.
  Why: los bordes repetidos y las sombras múltiples hacían que el home pareciera generado y desordenado.
  <!-- 2026-11-23: aprobado en el pulido de "Próximos recordatorios", "Anticipaciones" y "Metas" -->

- **Las listas largas se paginan en bloques de 20 con «Ver más movimientos».**
  Why: renderizar cientos de filas de una vez castiga el scroll en Android.
  <!-- 2026-11-23: aprobado en la evaluación crítica (rendimiento) -->

- **Todas las Cards usan `colors.surface`, igual que la barra inferior.** La elevación se expresa con sombra, nunca con un fondo más claro.
  Why: en dark la cuenta seleccionada y las cards quedaban más claras que la navegación y rompían la paleta.
  <!-- 2026-11-23: "el color de las cards es igual al del seleccionada y diferente al del bottom navigationbar eso también hay que corregir" -->

- **La Card de `EmptyState` se centra con `alignSelf: 'center'` aunque tenga `width: '100%'` y `maxWidth`.**
  Why: con ancho explícito, Yoga no aplica stretch y la tarjeta quedaba pegada al borde izquierdo; los estados vacíos de Pendientes, Stats y Cuentas deben verse centrados.

- **El azul del hero en la status bar se desvanece durante los primeros 100 px de scroll; luego el área usa el fondo del tema.**
  Why: el azul acompaña al balance arriba, pero estorba cuando el contenido ya scrolleó; el cambio sigue al dedo en vez de ser decoración.
  <!-- 2026-11-23: "ese azul superior es molestoso" / "asimilar el comportamiento de Flutter" -->

- **En el home, cada fila de «Para revisar» navega a su pantalla; la Card contenedora no es un botón.** Las tarjetas de sección que abren una sola pantalla siguen siendo navegables en su conjunto y no llevan un enlace adicional.
  Why: el bloque agrupa destinos distintos; hacer cada fila accionable evita una Card con una navegación que no tiene un único destino.
  <!-- 2026-11-23: "quitar eso de esas 3 y que tenga la misma funcionalidad que el de metas navegar a su pantalla" -->

- **Por defecto el home solo muestra la fila de recordatorios dentro de «Para revisar»; Pendientes se activa manualmente y aparece antes de los recordatorios, seguido de Anticipaciones y Metas.** «Customize home» usa ese mismo orden.
  Why: los pendientes solo existen cuando el usuario activa la captura, así que mostrarlos vacíos de entrada ensucia el inicio. El orden va de lo que pide acción a lo informativo.

- **Las señales secundarias del home comparten un único bloque «Para revisar» debajo de Últimos movimientos.** Una fila por señal activa y con datos (pendientes → recordatorios → anticipaciones → metas), sin encabezados ni Cards independientes; si no hay señales, el bloque no se muestra.
  Why: cuatro secciones apiladas convertían el inicio en un segundo feed y competían con Últimos movimientos.

- **Si una sección muestra más de un elemento, el encabezado incluye el conteo.**
  Why: el usuario necesita saber cuántos avisos hay sin leerlos uno por uno.
  <!-- 2026-11-23: aprobado en el pulido del home -->

- **Las Cards del carrusel de cuentas son compactas y no repiten etiquetas ni badges decorativos.**
  Why: «Todas las cuentas» aparecía dos veces y, al quitar la insignia de rendimiento, quedaban huecos muertos por una altura fija antigua.
  <!-- 2026-11-23: aprobado en la simplificación del home y cuentas -->

## Color

- **Todo icono lucide pasado como nodo a `IconButton` lleva `color` explícito con un token.** La prop `color` de `IconButton` se ignora cuando se pasa un nodo `icon`.
  Why: en tema oscuro los iconos sin color caen al negro y casi no se ven.
  <!-- 2026-11-23: "los íconos casi ni se ven en dark" -->

- **En Android themed, las confirmaciones destructivas usan `colors.destructive` (`#cc4841`) con `colors.onDestructive` (`#ffffff`); iOS conserva el alert nativo del sistema.** Nunca `#dc2626` ni `#ef4444` como relleno.
  Why: la psicología del color exige rojo para eliminar, pero limitar la saturación evita que brille demasiado en dark. Este rojo apagado da 4.59:1 con texto blanco y 3.50:1 sobre `surface`; el riesgo además se comunica con `TriangleAlert` y el texto. El primer paso de Delete account también usa destructive porque ya pertenece al flujo de eliminación.

- **El color de ingreso/gasto vive en el importe, no en el fondo del icono.** Los iconos de las cards van en `colors.primarySoft` sobre `colors.primaryText`.
  Why: los círculos verde/rojo competían entre sí y hacían ruido; el importe ya comunica el tipo con signo y color.

- **Gasto usa `colors.expense*`, errores usan `colors.error*` y acciones destructivas usan `colors.destructive*`. Nunca se comparten como token.**
  Why: el rojo significa salida de dinero, error y peligro, pero son semánticas distintas; separar los tokens permite que el destructive sea más apagado sin teñir importes ni mensajes de error.
  <!-- 2026-11-23: aprobado en el pulido del home -->

- **El progreso usa `colors.primary` sobre `colors.controlTrack`.** No se introducen colores nuevos para barras ni anillos.
  Why: el usuario pidió usar solo los colores del tema y organizar los existentes.
  <!-- 2026-11-23: aprobado en el pulido del home -->

- **La distribución usa una sola familia de acento con opacidades; los badges de estado no usan fondos semánticos.**
  Why: el usuario pidió menos colores sueltos; el `Zap` verde y la barra multicolor competían con el saldo.
  <!-- 2026-11-23: aprobado en la simplificación de cuentas -->

## Spacing & layout

- **Toda hoja con botón primario lleva `bottomPaddingExtra={16}` y el formulario `paddingBottom: spacing.xl`.**
  Why: *inferido* — el botón quedaba pegado al teclado en el modal.
  <!-- 2026-11-23: "un poquito de padding sobre el botón de guardar o Aceptar en la captura" -->

- **Los formularios no envuelven los campos en `Card`, no repiten el título de la pantalla en un `SectionLabel`, y sus placeholders son valores de ejemplo, no la etiqueta del campo.** Los inputs usan `colors.inputBackground`, radio 16, `minHeight: 52` y `fontWeight: 600`.
  Why: *inferido* — el simulador seguía viéndose distinto de los formularios existentes pese a haber igualado tokens.

- **Los controles equivalentes comparten radio:** segmentados `radius.xl`/`radius.lg`, chips de opción `radius.xl`, value pills y botones `radius.lg`. Los círculos usan `radius.full` y las cards `radius.card`. Un `DatePicker` anidado usa `radius.xl` y su contenedor `radius.card`.
  Why: el mismo control no debe verse más cuadrado en una pantalla que en otra; los radios sueltos 8/10/14/18/20 rompían la familia visual y el picker anidado parecía más redondeado que su borde.
  <!-- 2026-11-23: "el formulario del simulador sigue siendo diferente", "aplica los mismos estilos" -->

## Interaction

- **El cambio entre pestañas mantiene un fundido breve de 150 ms con ease-out; el stack desliza en 380 ms al entrar y 340 ms al salir, y usa fundido de 150 ms con reduce motion.** No se introducen slides entre pestañas.
  Why: las pestañas son pares y el deslizamiento sugiere una jerarquía que no existe. Corregir la curva del fundido existente devuelve respuesta sin añadir movimiento nuevo; acortar el slide del stack evita que la navegación se sienta lenta y reduce motion conserva la continuidad con opacidad.

- **Los movimientos pendientes vienen solo de la captura de notificaciones; no hay importación CSV/Excel ni guías largas en la bandeja.**
  Why: el usuario se cansaba leyendo formatos y opciones para una función que no convencía. La bandeja ofrece una sola acción clara —activar la captura— y explica el resto en una frase corta.

- **Las acciones de fila (editar/borrar) usan `IconButton` con nodo de icono, nunca botones de texto.**
  Why: *inferido* — los botones de texto rompían la homogeneidad con el resto de la app.
  <!-- 2026-11-23: "en el edit y el delete en lugar de texto sería mejor con íconos" -->

- **Las acciones principales de una sección llevan nombre; el icono solo acompaña.** El patrón es `Ver todos ›`, `Ver presupuestos ›`, `Nuevo`.
  Why: un botón con solo `+` obliga a adivinar; nombrarlo hace la interfaz predecible y profesional.
  <!-- 2026-11-23: aprobado en el pulido del home -->

- **El texto respeta el escalado del sistema, las filas interactivas llevan etiqueta y los backdrops son invisibles al lector de pantalla.**
  Why: la accesibilidad no puede depender de que el usuario adivine qué anuncia cada control.

- **`Button` mide al menos 48 px de alto por defecto; `size="sm"` y `variant="link"` son las únicas excepciones explícitas.**
  Why: cumple el mínimo táctil de Android y mantiene alerts y diálogos alineados sin estilos locales. Quien necesite otro tamaño lo pide explícitamente.
  <!-- 2026-11-23: aprobado en la evaluación crítica (accesibilidad) -->

- **Los formularios largos conservan un borrador en `app_settings`; los términos del dominio llevan ayuda contextual.**
  Why: una interrupción no debe destruir lo escrito y «anticipaciones», «cerebro local» o «TNA» no deben exigir memoria previa.
  <!-- 2026-11-23: aprobado en la evaluación crítica (borrador y ayuda) -->

- **Las confirmaciones usan `appConfirm`. Está prohibido usar `appAlert` con botones de cancelar/confirmar.**
  Why: en Android `appAlert` con dos botones cae al diálogo nativo del sistema, que no sigue el tema de la app.
  <!-- 2026-11-23: "esto no debe ser el nativo mira los demás componentes" -->

- **Los diálogos de confirmación apilan la acción principal o destructiva a ancho completo sobre la acción secundaria, alinean ícono y título en una sola fila, usan la misma separación entre encabezado, texto y acciones, y dibujan el botón secundario con borde sobre fondo transparente.**
  Why: dos botones con distinta importancia no deben verse igual; el usuario pidió diferenciar claramente confirmar de cancelar.

- **Las confirmaciones destructivas usan el ícono `TriangleAlert` de `lucide-react-native` con `colors.errorText`, igual que Delete account.**
  Why: el usuario pidió que el ícono del alert themed fuera totalmente homogéneo con el del modal de eliminación de cuenta.

- **Los campos de fecha usan `DatePicker` con `minDate={new Date()}`. Nunca un `TextInput` con formato `YYYY-MM-DD`.**
  Why: *inferido* — el usuario señaló el date-picker del formulario de recordatorios y pidió que no se pudiera elegir una fecha pasada.
  <!-- 2026-11-23: "fíjate en el formulario de reminders ahí tengo un componente de calendario… que no le deje seleccionar una fecha del pasado" -->
