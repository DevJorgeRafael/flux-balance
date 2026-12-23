# Diseño de Flux Balance

Reglas de UI extraídas de correcciones del usuario. Antes de construir o cambiar UI, leer este archivo.

## Surfaces

- **Antes de crear un formulario, replicar la estructura de una pantalla existente** (`Record expense`, `New reminder`). No inventar patrones nuevos.
  Why: *inferido* — el usuario corrigió repetidamente que los formularios nuevos no se parecían a los ya construidos.
  <!-- 2026-11-23: "no te estás fijando en lo que ya está construido" -->

- **Cada sección del home lleva una sola `Card`**, con las filas separadas por divisores finos, nunca Cards apiladas.
  Why: los bordes repetidos y las sombras múltiples hacían que el home pareciera generado y desordenado.
  <!-- 2026-11-23: aprobado en el pulido de "Próximos recordatorios", "Anticipaciones" y "Metas" -->

- **Las listas de estadísticas y desgloses también usan una sola `Card` con divisores finos entre filas.**
  Why: apilar una Card por categoría multiplicaba bordes y sombras; el desglose debe leerse como una lista continua.
  <!-- 2026-12-17: auditoría UX, desglose por categorías en Estadísticas -->

- **Las listas de movimientos (detalle de cuenta e inicio) van en una sola `Card` agrupadas por fecha**: encabezado de grupo dentro de la card estilo WhatsApp (Hoy/Ayer; nombre del día de semana si fue hace menos de una semana; fecha numérica día/mes/año desde una semana atrás; en `textLight` y mayúsculas), filas con divisores finos y **sin fecha en cada fila** —en el detalle el meta es la categoría (en transferencias, la otra cuenta) y en el inicio la cuenta—, con el tipo, la fecha y la categoría en píldoras separadas (la de categoría con icono de embudo y su hoja agrupada por gastos e ingresos); el saldo residual sigue bajo el importe a la derecha y el detalle de cuenta muestra además, a la derecha del encabezado de cada fecha, cómo terminó ese día (residual del movimiento más reciente del día, calculado sobre el historial sin filtrar); el importe lleva su color semántico (`successText`/`expenseText`), el residual va sin moneda en gris pequeño y el cierre del día en `text` semibold, para que la columna de números tenga jerarquía y no sea una pila uniforme.
  Why: una Card por movimiento multiplicaba bordes y sombras, la fecha repetida en cada fila no aportaba información nueva y las dos superficies presentaban el mismo movimiento con patrones distintos; agrupar da el ancla temporal una sola vez y libera la segunda línea de la fila para categoría o cuenta.
  <!-- 2026-12-22: rediseño de listas de movimientos por fecha -->

- **Las listas largas se paginan en bloques de 20 con «Ver más movimientos».**
  Why: renderizar cientos de filas de una vez castiga el scroll en Android.
  <!-- 2026-11-23: aprobado en la evaluación crítica (rendimiento) -->

- **Todas las Cards usan `colors.surface`, igual que la barra inferior.** La elevación se expresa con sombra, nunca con un fondo más claro.
  Why: en dark la cuenta seleccionada y las cards quedaban más claras que la navegación y rompían la paleta.
  <!-- 2026-11-23: "el color de las cards es igual al del seleccionada y diferente al del bottom navigationbar eso también hay que corregir" -->

- **La Card de `EmptyState` se centra con `alignSelf: 'center'` aunque tenga `width: '100%'` y `maxWidth`.**
  Why: con ancho explícito, Yoga no aplica stretch y la tarjeta quedaba pegada al borde izquierdo; los estados vacíos de Pendientes, Stats y Cuentas deben verse centrados.

- **El primer uso del Home muestra una sola `EmptyState` para crear la primera cuenta y oculta «Últimos movimientos» y «Para revisar» hasta que exista una cuenta; el `+` de la barra crea la cuenta mientras no haya ninguna.**
  Why: un usuario nuevo necesita una sola acción clara y alcanzable en la zona del pulgar; dos tarjetas vacías seguidas repiten información sin ofrecer una salida y contradicen el copy «Crear mi primera cuenta».

- **Con la primera cuenta creada pero sin movimientos, «Últimos movimientos» usa `EmptyState` completa con icono, beneficio y CTA para registrar el primer ingreso o gasto.**
  Why: es un estado de primer uso, no un «sin resultados»; explicar qué aparecerá y dar la acción siguiente reduce la carga cognitiva y acelera el primer valor.

- **El azul del hero en la status bar se desvanece durante los primeros 100 px de scroll; luego el área usa el fondo del tema.**
  Why: el azul acompaña al balance arriba, pero estorba cuando el contenido ya scrolleó; el cambio sigue al dedo en vez de ser decoración.
  <!-- 2026-11-23: "ese azul superior es molestoso" / "asimilar el comportamiento de Flutter" -->

- **En el home, cada fila de «Avisos» navega a su pantalla; la Card contenedora no es un botón.** Las tarjetas de sección que abren una sola pantalla siguen siendo navegables en su conjunto y no llevan un enlace adicional.
  Why: el bloque agrupa destinos distintos; hacer cada fila accionable evita una Card con una navegación que no tiene un único destino.
  <!-- 2026-11-23: "quitar eso de esas 3 y que tenga la misma funcionalidad que el de metas navegar a su pantalla" -->

- **Por defecto el home muestra las cuatro filas de «Avisos» cuando tienen datos: pendientes → recordatorios → anticipaciones → metas.** «Personalizar inicio» usa ese mismo orden.
  Why: ocultar pendientes de entrada hacía que una señal accionable no apareciera hasta entrar a personalización; el bloque sigue sin mostrarse si no hay ninguna señal.

- **Las señales secundarias del home comparten un único bloque «Avisos» debajo de Últimos movimientos, con `marginTop: spacing.xl` y `spacing.lg` entre el encabezado y su Card.** Una fila por señal activa y con datos (pendientes → recordatorios → anticipaciones → metas), sin encabezados ni Cards independientes; si no hay señales, el bloque no se muestra.
  Why: cuatro secciones apiladas convertían el inicio en un segundo feed y competían con Últimos movimientos; el título «Avisos» no promete revisión para recordatorios, anticipaciones ni metas, y la separación superior mantiene el ritmo entre secciones.

- **Si una sección muestra más de un elemento, el encabezado incluye el conteo.**
  Why: el usuario necesita saber cuántos avisos hay sin leerlos uno por uno.
  <!-- 2026-11-23: aprobado en el pulido del home -->

- **Las Cards del carrusel de cuentas son compactas y no repiten etiquetas ni badges decorativos.**
  Why: «Todas las cuentas» aparecía dos veces y, al quitar la insignia de rendimiento, quedaban huecos muertos por una altura fija antigua.
  <!-- 2026-11-23: aprobado en la simplificación del home y cuentas -->

- **Las cards del carrusel comparten un esqueleto de 3 slots con fila superior de alto fijo (`spacing.xxl`): el tipo específico a la izquierda (`checking`/`flexible`/`fixedTerm`, los mismos nombres del selector de creación, nunca el genérico «Cuenta») y, a la derecha, un único badge en los mismos parámetros que la creación —solo el `%`, sin las letras «TNA»: la tasa de la flexible o, en plazo fijo, el promedio ponderado por capital de sus depósitos activos— o el slot vacío reservado si no hay tasa cargada; «Todas las cuentas» comparte ese mismo esqueleto de 3 filas —título junto al ícono `Layers` en la fila superior pero con el estilo del nombre de las hermanas (`textLight`, 16 px, 700), descripción corta derivada con los tipos incluidos (`checking` · `flexible` · `fixedTerm`, solo los presentes) y saldo un pelín mayor (22 px, solo en esta card) con la separación título/descripción reducida a `spacing.xs` y la fila del título en 28 px, para que ambos aireados se vean iguales sin mover el arranque del saldo respecto de las hermanas—, sin pill de conteo (ya está el badge del encabezado «Mis cuentas»), sin la palabra «Consolidado» que ya dice el hero y sin saldo agrandado que lo repita más fuerte. En las cards de cuenta el nombre va en `textLight` semibold y el saldo en `text` (azul `primaryText` solo cuando está seleccionada); la selección no se anuncia con un badge «Activa» y el plazo fijo no repite su etiqueta como badge.**
  Why: sin alto reservado, la fila superior crecía con el badge y nombre/saldo saltaban de altura entre cards, y «Todas las cuentas» dejaba un hueco muerto al final de su `minHeight` compartido; el badge «Activa» además ocultaba la TNA, el de plazo fijo duplicaba la etiqueta de tipo, «Cuenta» no distinguía el tipo y «Consolidado» repetía el hero.
  <!-- 2026-12-22: auditoría de alineación del carrusel (slots fijos) -->

- **«Todas las cuentas» solo aparece en el carrusel cuando hay más de una cuenta.**
  Why: con una sola cuenta duplicaba el mismo saldo y añadía una Card que no ofrecía una vista distinta.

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

- **Las acciones de crear o guardar una categoría usan `Button` con `colors.primary`/`colors.onPrimary`; el color de la categoría no pinta el botón.**
  Why: crear una categoría no es un gasto ni un ingreso; el acento fijo por tipo no seguía el tema oscuro y competía con el color elegido en la cuadrícula.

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

- **La etiqueta, el control y `FieldError` van juntos: 8 px entre etiqueta y control y 4 px entre control y error.**
  Why: el error debe leerse como parte del campo que lo causó, no como un aviso suelto al final del formulario.

- **Los formularios validan al guardar de forma inline: cada error pinta el borde con `colors.errorText`, usa `FieldError` y se limpia al editar el campo; los datos inválidos nunca abren un `appAlert`.**
  Why: un alert global obliga a recordar qué campo falló y rompe el contexto de edición; `FieldError` anuncia el error con `accessibilityLiveRegion`.

- **El simulador conserva el último resultado válido si el nuevo intento falla; inicial y mensual vacíos valen 0, la tasa debe estar entre 0 y 1000 % y el plazo es un entero entre 1 y 1200 meses.**
  Why: borrar el resultado anterior castigaba un error de tipeo y obligaba a recalcular; los límites evitan bucles y valores no finitos.

- **Las pantallas de metas y presupuestos mantienen el engranaje de personalizar inicio en la cabecera; el acceso de Ajustes > Inicio se conserva como alternativa.**
  Why: el engranaje da acceso directo desde las pantallas que alimentan las filas del inicio sin obligar a volver a Ajustes.

- **Los controles equivalentes comparten radio:** segmentados `radius.xl`/`radius.lg`, chips de opción `radius.xl`, value pills y botones `radius.lg`. Los círculos usan `radius.full` y las cards `radius.card`. Un `DatePicker` anidado usa `radius.xl` y su contenedor `radius.card`.
  Why: el mismo control no debe verse más cuadrado en una pantalla que en otra; los radios sueltos 8/10/14/18/20 rompían la familia visual y el picker anidado parecía más redondeado que su borde.
  <!-- 2026-11-23: "el formulario del simulador sigue siendo diferente", "aplica los mismos estilos" -->

- **La píldora del tab activo mide 52 px de alto; el inset vertical es 6 px y la barra reserva 12 px horizontales a cada lado para que la píldora de 24 px extra quepa centrada sin salirse.**
  Why: el padding horizontal reserva la mitad del ancho extra; así el icono queda centrado en la píldora sin desplazarlo y el radio de cápsula sigue paralelo a la barra.

## Interaction

- **El cambio entre pestañas es instantáneo, sin fundido ni slide; el stack desliza en 380 ms al entrar y 340 ms al salir, y usa fundido de 150 ms con reduce motion.** No se introducen slides entre pestañas.
  Why: las pestañas son pares y se cambian muchas veces por sesión; un fundido o slide añade espera percibida y trabajo de opacidad sobre toda la pantalla, así que el contenido debe aparecer en cuanto la ruta está lista. Acortar el slide del stack evita que la navegación se sienta lenta y reduce motion conserva la continuidad con opacidad.

- **La barra flotante usa cuatro tabs de igual ancho con icono y etiqueta siempre visibles en vertical —dos a cada lado del `+` integrado—, sin expansión ni `LinearTransition`; una sola píldora viaja entre tabs en el UI thread con un resorte (`withSpring` de 500 ms, `dampingRatio` 0.74, con sobrepaso mínimo) y deformación ligada al progreso real (`width`/`height`, compresión del ancho hasta 8,5 % y expansión del alto hasta 2,5 %, con `borderRadius` de cápsula intacto) que se normaliza al llegar y rebota con la forma cuando el resorte pasa el destino; la píldora suma 24 px al ancho de la celda del tab activo, 12 px por lado, centrada sobre el icono que no se mueve; la barra reserva ese margen para que no se salga y el radio siga siendo de cápsula; la deformación elástica solo altera su forma mientras viaja.** El inactivo conserva el glifo Lucide original (Stats usa barras de trazo grueso); el activo usa ese mismo contorno relleno con recortes internos —puerta, banda de tarjeta, hueco central y barras separadas—; ambos cruzan su opacidad y escala en 180 ms ease-out. El toque da feedback inmediato en el tab pulsado (opacidad y escala) y `onPressIn` inicia la navegación de forma síncrona con `dispatchSync` desde el tab activo (el tab destino puede ser un placeholder preloaded que rechaza acciones, evitando además la cola asíncrona del router, que añadía un render extra antes de confirmar la ruta); el toque inicia un avance mínimo y lineal de la píldora; el resorte y el resaltado arrancan cuando la ruta activa queda confirmada (`useLayoutEffect`), junto con el contenido nuevo y no antes, para que la píldora no llegue antes de la pantalla. La posición final se lee del layout fijo del tab destino, y `onPress` solo navega como respaldo si no hubo `onPressIn`. Las pantallas de las pestañas se montan desde el inicio (`lazy: false`) para que el primer cambio no espere su montaje. Con reduce motion la píldora salta y el color cambia sin animación.
  Why: el usuario pidió eliminar el movimiento de expansión: el texto junto al icono hacía crecer el tab activo; dejar la etiqueta siempre visible en tabs iguales quita ese cambio de ancho y el trabajo de layout. Los iconos son fijos: el contenido no se mueve en ningún eje y la píldora se centra sobre ellos con su ancho completo, sin reducirse. La píldora móvil conserva la selección líquida: viaja comprimida en ancho y ligeramente más alta, como si la masa se desplazara al centro, y se normaliza al llegar; se deforma cambiando `width` y `height`, no con escalas que distorsionan el radio, para que la cápsula siga paralela a la barra. El pequeño sobrepaso del resorte se amplifica como rebote de forma, así que la elasticidad sale del mismo movimiento, sin delays fijos ni recuperaciones tardías; siempre después de que la ruta se confirma y el contenido ya cambió. El render JS de la pantalla destino tarda decenas de milisegundos; el avance lineal del toque acusa la pulsación sin recorrer apenas distancia y el resorte se retoma al confirmarse la ruta, así que no hay que esperar a ver movimiento pero la píldora no llega antes que la pantalla; despachar la navegación de forma síncrona acorta la espera entre el toque y el cambio de contenido, y el feedback de pulsación acusa el toque de inmediato sin señalar como activa una pestaña que aún no cambió; montar las pantallas al inicio evita que el primer cambio de pestaña pague el montaje perezoso.

- **Todo control segmentado comparte el mismo indicador elástico**: una sola píldora viaja entre segmentos con el resorte de la barra inferior (500 ms, `dampingRatio` 0.74) y deformación gelatina (estiramiento en ancho y compresión en alto al salir, que se normaliza al asentar con un rebote menor). Cuando cada opción tiene su color (Ingreso/Gasto/Transferencia, Ingresos/Gastos), el color de la píldora se interpola durante el viaje en vez de cambiar de golpe. La implementación es `useElasticIndicator`; antes de medir los segmentos, el segmento seleccionado pinta su fondo. Con reduce motion la píldora salta sin deformar.
  Why: el usuario notó que el resorte existía en la navegación y en el selector Categorías/Tendencia/Saldo, pero no en el cambio Ingreso/Gasto/Transferencia ni en Ingresos/Gastos, y pidió un estándar único donde haya tabs.
  <!-- 2026-12-21: "que sea un estandar y se implemente, donde haya tabs" -->

- **Los movimientos pendientes vienen solo de la captura de notificaciones; no hay importación CSV/Excel ni guías largas en la bandeja.**
  Why: el usuario se cansaba leyendo formatos y opciones para una función que no convencía. La bandeja ofrece una sola acción clara —activar la captura— y explica el resto en una frase corta.

- **Las acciones de fila (editar/borrar) usan `IconButton` con nodo de icono, nunca botones de texto.**
  Why: *inferido* — los botones de texto rompían la homogeneidad con el resto de la app.
  <!-- 2026-11-23: "en el edit y el delete en lugar de texto sería mejor con íconos" -->

- **Las acciones principales de una sección llevan nombre; el icono solo acompaña.** El patrón es `Ver todos ›`, `Ver presupuestos ›`, `Nuevo`.
  Why: un botón con solo `+` obliga a adivinar; nombrarlo hace la interfaz predecible y profesional.
  <!-- 2026-11-23: aprobado en el pulido del home -->

- **El botón circular de nuevo movimiento va integrado en el centro de la barra, entre Cuentas y Stats, con 56 px de diámetro y `accessibilityLabel`; quedan dos pestañas a cada lado, con `flex: 1` y ajuste de fuente para pantallas de 320 px.**
  Why: las etiquetas solo en la pestaña activa obligaban a memorizar iconos; el ajuste evita truncar «Estadísticas» en equipos compactos, y el `+` central equilibra la barra sin dejarlo flotando fuera.

- **El texto respeta el escalado del sistema, las filas interactivas llevan etiqueta y los backdrops son invisibles al lector de pantalla.**
  Why: la accesibilidad no puede depender de que el usuario adivine qué anuncia cada control.

- **`SettingsRow` anuncia etiqueta y valor (`Etiqueta: valor`) cuando existe; los switches de personalización usan título y descripción como etiqueta accesible y `accessibilityState.checked`.**
  Why: el lector de pantalla debe oír el valor actual y el estado del interruptor sin depender de textos decorativos repetidos.

- **El modo privacidad propaga `isBalanceVisible` a detalle de cuenta y de movimiento y aplica `format(..., { hidden: true })` a todos los importes, incluidos flujos, rendimientos, proyecciones, depósitos, divisiones y el hero del movimiento.**
  Why: ocultar saldos solo en el home filtraba las cifras reales al entrar a una cuenta o transacción.

- **La hora registrada, las notas (solo si existen) y el identificador interno de un movimiento viven en «Información adicional», una sección plegable con `accessibilityState.expanded`; nunca se muestra «Sin observaciones».**
  Why: es metadato de baja utilidad que alargaba el detalle y empujaba la acción de eliminar; mostrar el vacío de notas añadía ruido sin información.

- **`Button` mide al menos 48 px de alto por defecto; `size="sm"` y `variant="link"` son las únicas excepciones explícitas.**
  Why: cumple el mínimo táctil de Android y mantiene alerts y diálogos alineados sin estilos locales. Quien necesite otro tamaño lo pide explícitamente.
  <!-- 2026-11-23: aprobado en la evaluación crítica (accesibilidad) -->

- **Los formularios largos conservan un borrador por entidad en `app_settings` (`transactionDraft`, `transactionEditDraft:<id>`, `reminderDraft:new`, `reminderDraft:edit:<id>`); los términos del dominio llevan ayuda contextual.**
  Why: una interrupción no debe destruir lo escrito, y editar un movimiento o recordatorio no debe mezclar su borrador con el de otro; «anticipaciones», «cerebro local» o «TNA» no deben exigir memoria previa.
  <!-- 2026-11-23: aprobado en la evaluación crítica (borrador y ayuda) -->

- **Las confirmaciones usan `appConfirm`. Está prohibido usar `appAlert` con botones de cancelar/confirmar.**
  Why: en Android `appAlert` con dos botones cae al diálogo nativo del sistema, que no sigue el tema de la app.
  <!-- 2026-11-23: "esto no debe ser el nativo mira los demás componentes" -->

- **Al eliminar un solo movimiento no hay confirmación: se borra al instante y aparece una mini-notificación global con «Deshacer» (~5 s) que restaura la copia completa, saldos incluidos; el temporizador se pausa con la app en segundo plano y arrastrar hacia abajo confirma ya. Los borrados en cascada (cuenta, categoría con movimientos, restablecer datos) mantienen su confirmación.**
  Why: el undo elimina la fricción del diálogo en la acción más frecuente sin riesgos (la copia se restaura entera), mientras que un borrado masivo no se puede deshacer con una copia simple.
  <!-- 2026-12-21: feedback con sonido y mini-notificaciones con deshacer -->

- **Los diálogos de confirmación apilan la acción principal o destructiva a ancho completo sobre la acción secundaria, alinean ícono y título en una sola fila, usan la misma separación entre encabezado, texto y acciones, y dibujan el botón secundario con borde sobre fondo transparente.**
  Why: dos botones con distinta importancia no deben verse igual; el usuario pidió diferenciar claramente confirmar de cancelar.

- **Las confirmaciones destructivas usan el ícono `TriangleAlert` de `lucide-react-native` con `colors.errorText`, igual que Delete account.**
  Why: el usuario pidió que el ícono del alert themed fuera totalmente homogéneo con el del modal de eliminación de cuenta.

- **Los campos de fecha con fechas futuras (recordatorios y metas) usan `DatePicker` con `minDate={new Date()}`; la fecha de un movimiento permite fechas pasadas y no aplica `minDate`.** Nunca un `TextInput` con formato `YYYY-MM-DD`.
  Why: *inferido* — el usuario señaló el date-picker del formulario de recordatorios y pidió que no se pudiera elegir una fecha pasada; un movimiento histórico sí debe poder registrarse con su fecha real.
  <!-- 2026-11-23: "fíjate en el formulario de reminders ahí tengo un componente de calendario… que no le deje seleccionar una fecha del pasado" -->

- **Los filtros del historial no se arrastran: tipos agrupados en `SegmentedControl` a ancho completo (como en Estadísticas, con conteo y sin truncar) y Fecha/Categoría como píldoras en mitades iguales con su sheet separado cada una.** Nada de scroll horizontal pegado al borde (chocaba con el gesto de volver y obligaba a arrastrar para ver Categoría), ni sheet combinado con dos filtros, ni tabs que truncan etiquetas.
  Why: el usuario corrigió repetidamente que arrastrar desde «Todos» disparaba el back o no movía nada, y pidió la filosofía simple y rápida del Home/Stats: tocar y ver, sin capas que intercepten el gesto.
  <!-- 2026-12-22: reingeniería de filtros del detalle de cuenta -->

- **En el detalle de una cuenta, una transferencia cuenta como ingreso en la cuenta destino y como gasto en la cuenta origen** (`getEffectiveTypeForAccount`): conteos y filtro de tabs, totales del héroe y signo/color de la fila usan el tipo efectivo, para que Ingresos + Gastos siempre sumen Todos.
  Why: el usuario pidió que las transferencias sumaran según la cuenta; antes los conteos no cerraban (28 ≠ 7 + 19) y las transferencias solo vivían en «Todos».
  <!-- 2026-12-22: transferencias por cuenta en el historial -->
