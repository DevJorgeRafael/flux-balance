# Changelog

Todos los cambios relevantes de Flux Balance se documentan en este archivo.

## [3.7.9] - 2026-12-23

### Corregido

- Las hojas inferiores ya se arrastran para cerrar desde cualquier parte del sheet, no solo desde la tira superior: en los formularios con scroll, el arrastre sigue scrolleando el contenido hasta arriba y recién ahí mueve la hoja, que se puede agarrar a mitad de camino y regresa con la velocidad del dedo si no supera el umbral. La tira conserva el mismo gesto y el cierre sigue aceptando distancia o velocidad.
- El detalle de cuenta entra con la misma animación que el inicio: el esqueleto se funde con el contenido (crossfade de 240 ms) en vez de cortarse de golpe.

- Versión de la app actualizada a 3.7.9; `versionCode` se mantiene en 15.

## [3.7.8] - 2026-12-23

### Corregido

- El esqueleto de carga del detalle de cuenta coincide de nuevo con la pantalla: dibuja el segmentado de tipo a ancho completo con las píldoras de Fecha y Categoría en mitades iguales, el encabezado del grupo por fecha con su cierre del día y el saldo residual bajo cada importe.
- Estadísticas ya no muestra un spinner al cargar: su esqueleto calca la vista Categorías (selector de mes, segmentado de vista, Ingresos/Gastos, la dona con su total central y la lista de categorías en una sola Card) con los mismos estilos, para que la pantalla aparezca formada.

- Versión de la app actualizada a 3.7.8; `versionCode` se mantiene en 15.

## [3.7.7] - 2026-12-23

### Corregido

- La verificación de claves foráneas al arrancar ya no reporta filas inválidas en `transaction_splits`: la migración 012 borra las divisiones huérfanas legadas (sin movimiento o sin cuenta existente), que ningún camino actual crea —todo borrado las elimina antes o en cascada— y que ya eran invisibles para saldos y residuales. Sin cambios en los datos visibles.

- Versión de la app actualizada a 3.7.7; `versionCode` se mantiene en 15.

## [3.7.6] - 2026-12-23

### Corregido

- El splash ya no repite la caída de la moneda ni parpadea al arrancar: el timeout de inicio pasa de 8 a 30 s (la primera inicialización tras la migración de saldos residuales puede tardar más en Expo Go, y un éxito tardío ahora rescata el arranque en lugar de descartarse) y la pantalla de error de arranque se muestra sobre el splash retenido en vez de reemplazarlo, así la animación corre una sola vez por arranque —también en desarrollo, donde los remontajes de Fast Refresh ya no la repiten— y, si los datos aún no están, se ve el esqueleto del inicio hasta que cargan. Las migraciones no se repiten: siguen gobernadas por `PRAGMA user_version`, por lo que la 011 solo corre una vez.

- Versión de la app actualizada a 3.7.6; `versionCode` se mantiene en 15.

## [3.7.5] - 2026-12-22

### Cambiado

- Los filtros del historial de la cuenta ya no se arrastran: Todos, Ingresos y Gastos van agrupados en el mismo control segmentado de Estadísticas, a ancho completo y con sus conteos sin truncar, y Fecha y Categoría quedan como píldoras en una segunda fila, en mitades iguales, cada una con su hoja. Al limpiar con la «×», ambas se expanden y contraen con la misma velocidad de layout de las tabs.
- Cambiar de tab en los filtros responde al primer toque, incluso cambiando muy rápido: la selección confirma al tocar, la primavera compartida arranca en el commit sin demora inicial, el filtrado de la lista se interrumpible ante el toque siguiente y los cómputos y filas de la lista van memoizados para no repintar todo en cada cambio.
- Las transferencias cuentan según la cuenta desde la que se miran: en la cuenta destino suman como ingreso y en la de origen como gasto, tanto en los conteos y el filtro de las tabs (que ahora suman contra «Todos»), como en los totales del héroe y en el signo y color de cada fila. Siempre estuvieron en la lista general; ahora también en su tab según dirección.

- Versión de la app actualizada a 3.7.5; `versionCode` se mantiene en 15.

## [3.7.4] - 2026-12-22

### Añadido

- El detalle del movimiento muestra el saldo residual: en el desglose por cuenta, cada cuenta presenta cuánto tiene justo después del movimiento (en una transferencia, el saldo del origen tras debitar y el del destino tras acreditar, con el signo correcto en cada pierna), y en los movimientos de una sola cuenta aparece como fila propia en «Detalles de la operación» («Saldo tras el movimiento»). El desglose se muestra ahora antes de «Información adicional», por ser contenido principal del movimiento.

- Filtro por categoría en el historial de la cuenta: la fila de filtros suma una píldora de categoría con icono de embudo junto a la de fecha, cada una con su hoja; la de categoría agrupa gastos e ingresos por separado, muestra conteos por categoría y aplica al tocar. La «×» limpia fecha y categoría juntas. Entra en esta misma versión porque el AAB aún no se generó.

### Cambiado

- Versión de la app actualizada a 3.7.4; `versionCode` actualizado a 15 para su publicación en Play Console.

## [3.7.3] - 2026-12-22

### Cambiado

- La columna de números de las listas de movimientos tiene jerarquía: el importe lleva su color semántico (ingreso en verde, gasto en el rojo apagado `expenseText`, también en el resumen «Gastos» del inicio), el saldo residual va sin moneda en gris pequeño bajo el importe, y el cierre del día en el encabezado de cada fecha se muestra en texto fuerte semibold.
- El divisor entre grupos de fecha es apenas más grueso (2px) que el divisor entre filas (1px) y el título de la fecha crece un poco (14px), para que las secciones se distingan sin exagerar.
- Versión de la app actualizada a 3.7.3; `versionCode` se mantiene en 14.

## [3.7.2] - 2026-12-22

### Añadido

- Esqueleto de carga en el detalle de un movimiento, con los colores del tema ya definidos para modo claro y oscuro y las dimensiones exactas de las tarjetas al terminar de cargar (héroe, detalles de la operación, información adicional y eliminar), en lugar del indicador circular.

### Cambiado

- Las listas de movimientos del detalle de cuenta y del inicio comparten el mismo patrón: una sola tarjeta con filas separadas por divisores finos, agrupadas por fecha con encabezados estilo WhatsApp (Hoy/Ayer; nombre del día de semana dentro de la semana; fecha numérica día/mes/año desde una semana atrás). Cada fila ya no repite la fecha: en el detalle el meta es la categoría (en transferencias, la otra cuenta) y en el inicio la cuenta, con menos altura por fila.
- El detalle de cuenta muestra además, a la derecha del encabezado de cada fecha, cómo terminó ese día (saldo residual del movimiento más reciente de la fecha, calculado sobre el historial sin filtrar).
- Versión de la app actualizada a 3.7.2; `versionCode` se mantiene en 14.

## [3.7.1] - 2026-12-22

### Cambiado

- El saldo residual se muestra ahora sin la etiqueta «Saldo:» y debajo del importe, alineado a la derecha, en gris y en letra pequeña, tanto en el detalle de cuenta como en los últimos movimientos del inicio.
- Versión de la app actualizada a 3.7.1; `versionCode` se mantiene en 14.

## [3.7.0] - 2026-12-22

### Añadido

- Saldo residual tras cada movimiento: el detalle de cuenta y los últimos movimientos del inicio muestran debajo de cada movimiento, en gris y en letra pequeña, el saldo de la cuenta que la fila muestra inmediatamente después de aplicarlo (por ejemplo, tras gastar 10 desde 50 debajo del importe se lee 40; en una transferencia, el saldo de la cuenta de origen que nombra la fila), respetando el modo privado que oculta los saldos. El saldo final por sí solo ya no es la única referencia: se puede reconstruir la trayectoria completa de la cuenta movimiento a movimiento.
- El residual se guarda en una tabla derivada por cuenta y movimiento, con un saldo propio por cada pierna en las transferencias y con los depósitos a plazo fijo intercalados en la caminata cronológica. La migración 11 rellena el historial de las instalaciones existentes al actualizar (deriva el saldo inicial desde el saldo actual y verifica que la caminata cierre con él), y el recálculo se mantiene al crear, editar, borrar o restaurar movimientos, al crear depósitos, al eliminar cuentas o categorías con movimientos y al importar un respaldo, donde se reconstruye sin viajar en el archivo.

### Cambiado

- Versión de la app actualizada a 3.7.0; `versionCode` se mantiene en 14.

## [3.6.1] - 2026-12-22

### Cambiado

- El carrusel de cuentas del inicio comparte un esqueleto de 3 filas con alto de fila superior reservado, para que el nombre y el saldo queden siempre a la misma altura entre cards: el tipo se muestra específico («Corriente», «Flexible» o «Plazo fijo», los mismos nombres del selector de creación) y a la derecha va un único badge con solo el porcentaje, sin las letras «TNA» —la tasa de la cuenta flexible o, en plazo fijo, el promedio ponderado por capital de sus depósitos activos—, solo cuando hay una tasa cargada. La selección ya no se anuncia con un badge «Activa» que ocultaba la TNA, y el plazo fijo ya no repite su etiqueta como badge.
- «Todas las cuentas» comparte ese esqueleto: título junto al ícono con el estilo gris del nombre de las demás cards, una descripción corta derivada con los tipos incluidos en el filtro («Corriente · Flexible»), sin repetir el conteo del encabezado ni la palabra «Consolidado» del héroe, y el saldo un pelín mayor (22 px) con la separación título/descripción reducida para igualar los aireados sin mover el arranque del saldo respecto de las hermanas. El nombre de cada cuenta va en gris atenuado y el saldo en fuerte (azul solo cuando está seleccionada), en modo claro y oscuro.
- Versión de la app actualizada a 3.6.1; `versionCode` se mantiene en 14.

## [3.6.0] - 2026-12-21

### Añadido

- En Ajustes, «Sonido y vibración» permite elegir la respuesta al guardar, editar, eliminar o restaurar un movimiento: solo sonido (por defecto), solo vibración, ambos o ninguno. La elección se conserva entre sesiones y el sonido respeta el modo silencio del sistema.

### Cambiado

- Versión de la app actualizada a 3.6.0; `versionCode` se mantiene en 14.

## [3.5.0] - 2026-12-21

### Añadido

- Sonido breve y distinto al guardar o editar un movimiento, al eliminarlo y al restaurarlo con Deshacer, en el mismo momento del cambio visual y respetando el modo silencio del sistema.
- Al eliminar un movimiento ya no hay confirmación previa: aparece una mini-notificación con «Deshacer» durante unos 5 segundos que restaura el movimiento completo con sus saldos; se puede arrastrar hacia abajo para confirmar al instante y el temporizador se pausa con la app en segundo plano. Los borrados en cascada (cuenta, categoría) mantienen su confirmación.

### Cambiado

- Versión de la app actualizada a 3.5.0; `versionCode` se mantiene en 14.

## [3.4.0] - 2026-12-21

### Añadido

- Eliminar una categoría con movimientos ahora pregunta qué hacer con ellos, con aviso del conteo: se pueden mover a otra categoría elegida, dejar sin categoría o eliminar los movimientos completos. Al eliminar movimientos se revierten los saldos de todas sus divisiones, igual que al eliminar una cuenta. Sin movimientos asociados, la eliminación es directa con una confirmación simple.
- Papelera de eliminación en cada fila del listado de categorías de Ajustes, además del botón del formulario de edición.

### Cambiado

- Las categorías predeterminadas también se pueden eliminar para una configuración 100 % flexible: al eliminarlas no vuelven a aparecer al reiniciar la app, aunque el restablecimiento completo de datos sí las restaura.
- Al eliminar una categoría, sus reglas automáticas se reasignan a la categoría destino cuando los movimientos se mueven (o se eliminan si no hay destino) y sus presupuestos se borran, en lugar de quedar huérfanos.
- Versión de la app actualizada a 3.4.0; `versionCode` se mantiene en 14.

## [3.3.7] - 2026-12-21

### Añadido

- El detalle de cuenta muestra un esqueleto de carga con la forma de la pantalla (encabezado, saldo, flujos e historial) en lugar del indicador circular, con colores del tema para modo claro y oscuro.

### Cambiado

- Todas las hojas se pueden cerrar arrastrando la pestaña superior hacia abajo, con seguimiento del dedo, cierre por velocidad o distancia y regreso con resorte si el arrastre fue corto; el desenfoque del fondo se desvanece en sincronía con la caída, igual que al tocar la X.
- Los filtros del historial por tipo de movimiento comparten el indicador elástico de los controles segmentados, con viaje más lento y deformable y lavado de color por tipo; el filtro de fecha usa ícono de calendario y su hoja desenfoca el fondo de verdad.
- Los chips de opción (cuentas en formularios) se encogen ligeramente al presionarlos y vuelven con resorte, en lugar de solo bajar la opacidad.
- El calendario ya no parpadea al abrir ni satura al primer pintado: el mes visible se dibuja de inmediato y los vecinos entran por tandas.
- Versión de la app actualizada a 3.3.7; `versionCode` se mantiene en 14.

## [3.3.6] - 2026-12-21

### Cambiado

- El calendario permite deslizar entre meses arrastrando con el dedo, igual que cualquier página en una app móvil; las flechas siguen disponibles y al llegar a un límite el mes rebota al último válido.
- El selector de hora deja de parar en seco: el desplazamiento frena de forma progresiva y asienta en la fila con un resorte que conserva la velocidad del gesto, con un pequeño rebote al llegar.
- La ventana central de los rodillos y el indicador de AM/PM se deforman como gelatina mientras viajan (se estiran en ancho y se comprimen en alto) y recuperan su forma al asentar, con el mismo resorte que la píldora de la barra inferior.
- Versión de la app actualizada a 3.3.6; `versionCode` se mantiene en 14.

## [3.3.5] - 2026-12-19

### Corregido

- El resumen de Ingresos, Gastos y Neto muestra los gastos con signo negativo, igual que los movimientos, en lugar de un `+` que contradecía la regla de signo y color del importe.
- Versión de la app actualizada a 3.3.5; `versionCode` actualizado a 14 para generar el AAB.

## [3.3.4] - 2026-12-19

### Corregido

- La hoja «Seleccionar fecha» al crear una meta separa el calendario del botón «Aceptar» con el mismo espaciado que los formularios, para que dejen de tocarse.
- Los encabezados de sección del inicio comparten tipografía y badge de conteo: «Mis cuentas» y «Avisos» muestran el mismo pill con los tokens del tema.
- Versión de la app actualizada a 3.3.4; `versionCode` se mantiene en 13.

## [3.3.3] - 2026-12-19

### Corregido

- Los recortes internos de los iconos rellenos del tab activo coinciden con el hueco del trazo original: la puerta de Home y el círculo de Settings dejan de verse más expandidos, sin alterar el contorno ni el tamaño del glifo.
- Versión de la app actualizada a 3.3.3; `versionCode` se mantiene en 13.

## [3.3.2] - 2026-12-19

### Cambiado

- El primer uso del Home muestra una sola `EmptyState` para crear la primera cuenta con un CTA claro; «Últimos movimientos» y «Para revisar» aparecen solo cuando ya existe una cuenta.
- El botón «+» de la barra inferior crea la primera cuenta mientras no haya ninguna y vuelve a registrar movimientos después.
- «Últimos movimientos» usa un estado vacío completo con icono, beneficio y acción para registrar el primer ingreso o gasto cuando la cuenta aún no tiene transacciones.
- Versión de la app actualizada a 3.3.2; `versionCode` se mantiene en 13.

## [3.3.1] - 2026-12-19

### Cambiado

- Los iconos del tab activo usan la variante rellena/sólida del mismo glifo, con recortes internos y contorno redondeado idéntico al del estado inactivo: Home, Accounts, Stats y Settings conservan su forma original.
- Se compensa el tamaño visual de los iconos rellenos para que no parezcan más pequeños que los de trazo.
- Versión de la app actualizada a 3.3.1; `versionCode` se mantiene en 13.

## [3.3.0] - 2026-12-19

### Cambiado

- La barra inferior deja de expandir el tab activo: los cuatro tabs tienen el mismo ancho y muestran siempre icono y etiqueta; el botón «+» pasa al centro, con dos tabs a cada lado.
- La píldora del tab activo se desplaza con un resorte amortiguado y una deformación ligada a su progreso: viaja comprimida en ancho y ligeramente más alta, recupera su forma al llegar y rebota sin pasar el destino; mantiene 24 px extra, radio concéntrico e iconos quietos y centrados.
- El toque acusa el movimiento de la píldora desde el primer frame y la navegación se despacha de forma síncrona para reducir la espera percibida.
- Se agrupan las cargas al cambiar de pestaña, se diferencia el refresco de Ajustes y se evita recargar Estadísticas con datos sin cambios para reducir micro-lags.
- Versión de la app actualizada a 3.3.0; `versionCode` se mantiene en 13.

## [3.2.8] - 2026-12-17

### Añadido

- Validación inline con `FieldError` y borde de error en movimientos, recordatorios, metas, presupuestos y simulador; los errores se limpian al corregir el campo y los datos inválidos ya no abren un alert global.
- Borradores persistentes por entidad para movimientos y recordatorios, incluidos los borradores de edición por identificador.
- Selección de la cuenta por defecto según su uso y recencia al crear movimientos.

### Cambiado

- El bloque de señales del inicio se llama «Avisos», mantiene las cuatro filas activas por defecto (pendientes → recordatorios → anticipaciones → metas), cada fila navega a su pantalla y queda debajo de Últimos movimientos con su separación superior.
- En metas y presupuestos se conserva el engranaje de personalizar inicio; se retiran etiquetas duplicadas y los errores de sus formularios se muestran junto a cada campo.
- El simulador conserva el último resultado válido si falla un cálculo, acepta inicial y mensual vacíos como cero, valida la tasa entre 0 y 1000 % y el plazo entero entre 1 y 1200 meses.
- Los recordatorios y metas solo permiten fechas futuras; los movimientos admiten fechas pasadas. La edición de movimientos bloquea el cambio a transferencia y conserva su borrador.
- El modo privacidad oculta los importes en detalle de cuenta, proyecciones, rendimientos y detalle de movimiento, además del inicio.
- En el detalle de movimiento, «Información adicional» queda plegada por defecto, muestra notas solo si existen y elimina «Sin observaciones».
- El desglose por categorías de Estadísticas usa una sola Card con divisores finos; la barra inferior muestra siempre icono y etiqueta en vertical con ajuste de fuente, y mantiene el botón circular de 56 px.
- Mejoras de accesibilidad en switches, filas de ajustes, errores de formulario y navegación por pestañas.
- Versión de la app actualizada a 3.2.8; `versionCode` se mantiene en 13.

### Corregido

- La edición de movimientos rechaza tipos no editables y ya no permite guardar una transferencia desde el formulario de edición.
- Los borradores de edición quedan aislados por movimiento y por recordatorio, sin mezclarse con los de creación.

## [3.2.7] - 2026-12-16

### Añadido

- Ayuda contextual de TNA mediante el botón de información en el simulador de ahorro y en la tarjeta de proyección de rendimiento de la cuenta.

### Cambiado

- En Seguridad, cada interruptor muestra la descripción de lo que hace en lugar de repetir su estado; se conservan la nota de privacidad y el aviso de bloqueo no disponible.
- Versión de la app actualizada a 3.2.7; `versionCode` se mantiene en 13.

## [3.2.6] - 2026-12-16

### Cambiado

- El inicio reemplaza las tarjetas independientes de pendientes, recordatorios, anticipaciones y metas por un único bloque «Para revisar» debajo de Últimos movimientos, con una fila por señal activa y navegación directa a su pantalla.
- Cada fila resume la señal en título y detalle con el mismo tratamiento visual, se oculta cuando no tiene datos y el bloque desaparece si no queda ninguna señal. Se retiraron del inicio el botón «Nuevo» de recordatorios y el anillo de progreso de metas.
- Los pendientes solo aparecen cuando hay movimientos pendientes; la selección de señales sigue en Personalizar inicio.
- Versión de la app actualizada a 3.2.6; `versionCode` se mantiene en 13.

## [3.2.5] - 2026-12-16

### Cambiado

- Instrumentación de navegación en desarrollo, precarga de los módulos de los modales cuando el inicio ya es visible y arranque inmediato del bottom sheet sin modificar sus duraciones.
- Versión de la app actualizada a 3.2.5; `versionCode` se mantiene en 13.

## [3.2.4] - 2026-12-16

### Cambiado

- La bandeja de movimientos pendientes se simplifica: ofrece una sola acción para activar la captura de notificaciones y explica el flujo en una frase breve.
- Se eliminó la importación de movimientos CSV/Excel, junto con su ruta, su guía, el parser y las pruebas asociadas.
- Por defecto el inicio solo muestra los próximos recordatorios; los movimientos pendientes se activan manualmente y aparecen antes de los recordatorios.
- Versión de la app actualizada a 3.2.4; `versionCode` se mantiene en 13.

## [3.2.3] - 2026-12-15

### Cambiado

- Se alinearon los radios de segmentados, chips, botones, campos y del `DatePicker` anidado con los tokens del sistema.
- El selector de ingresos y gastos de Stats usa el mismo track 16/12 que Categories/Trend/Balance.
- Las confirmaciones destructivas de Android recuperan un rojo apagado más marcado; el primer paso de «Delete account» usa el mismo botón destructivo y iOS conserva el alert nativo.
- El fundido entre pestañas usa una curva ease-out de 150 ms; el stack usa `expo-router/js-stack` con slide de 380 ms al entrar y 340 ms al salir, y fundido de 150 ms con reduce motion.
- Los estados vacíos de Pendientes, Stats y Cuentas quedan centrados dentro de su contenedor.
- Versión preparada para Play Store con `versionCode` 13.

## [3.2.2] - 2026-12-15

### Cambiado

- Se consolidaron `ScreenHeader`, `SheetHeader`, `EmptyState` y la variante `surfaceOutline` de `Button` para compartir diseño y reducir código.
- Los formularios usan inputs sin borde, radio 16 y altura 52; el placeholder de Meta ya no repite la etiqueta.
- Se alinearon segmentados, avisos de color y `radius.full`; `fontWeight.extraBold` sustituye los pesos 800 sueltos.

## [3.2.1] - 2026-12-15

### Cambiado

- Los diálogos de confirmación apilan la acción principal o destructiva a ancho completo sobre la acción secundaria, para que la jerarquía se lea de un vistazo.
- El encabezado de esos diálogos, incluidos los alerts themed, alinea el ícono y el título en una sola fila, usa la misma separación entre encabezado, texto y acciones, y dibuja el botón secundario con borde sobre fondo transparente.
- `Button` mide al menos 48 px por defecto; los alerts heredan esa altura y ya no necesitan un estilo local de botón.
- Las confirmaciones destructivas usan el botón primario azul; el riesgo se comunica con el ícono `TriangleAlert` y el texto, igual que Delete account. Se eliminó el botón rojo.
- Gasto y destructive comparten familia cromática pero tienen tokens separados (`expense*` y `error*`) para que el importe de gasto y el borrado se vean homogéneos sin acoplarlos.

## [3.2.0] - 2026-12-14

### Añadido

- Eliminación de cuentas desde el detalle. Las cuentas sin datos ligados se borran con una confirmación destructiva; las que tienen movimientos, depósitos, recordatorios, metas o pendientes requieren escribir BORRAR/DELETE.
- El borrado de una cuenta con datos se hace en una sola transacción: revierte saldos, elimina movimientos completos y depósitos, desvincula recordatorios y metas, y limpia los pendientes y sus eventos capturados.

## [3.1.5] - 2026-12-14

### Cambiado

- Las indicaciones e informaciones de moneda, licencias, importación y exportación se muestran como texto plano, sin Card, con el mismo patrón que Seguridad.
- Los avisos y ayudas contextuales de captura, recordatorios e importación de movimientos dejan de usar Cards cuando solo contienen texto.

## [3.1.4] - 2026-12-14

### Cambiado

- La navegación hacia atrás usa la flecha chevron de iOS en toda la app.
- Las acciones superiores ya no usan fondos circulares: back, ajustes y crear registro mantienen el mismo estilo plano.

## [3.1.3] - 2026-12-14

### Añadido

- La bandeja de movimientos pendientes incluye un engranaje que abre la configuración de captura de notificaciones y un acceso a “Cómo funciona” desde el estado vacío.
- El estado vacío de pendientes ofrece acciones directas para importar un CSV/Excel o activar la captura de notificaciones.

## [3.1.2] - 2026-12-14

### Añadido

- El formulario de movimientos permite crear la primera cuenta desde el propio sheet y ofrece “Nueva cuenta” en el selector cuando hay 3 o más cuentas.
- El borrador del movimiento se conserva al crear una cuenta, incluidos tipo, monto, fecha, descripción y categoría.
- Las transferencias con una sola cuenta piden crear la segunda antes de guardar.

## [3.1.1] - 2026-12-14

### Corregido

- La captura de notificaciones ya no depende de una variable de compilación: el servicio está disponible en release y solo se activa cuando el usuario concede acceso a notificaciones.

## [3.1.0] - 2026-12-13

### Cambiado

- El proyecto usa pnpm con `pnpm-lock.yaml`, `nodeLinker: hoisted` y `packageManager` fijado; los scripts locales de AAB y APK se ejecutan con `pnpm run aab:local` y `pnpm run apk:local`.
- El generador de licencias lee el lockfile de pnpm y la documentación de instalación usa pnpm.

### Corregido

- La captura vuelve a habilitarse con las reglas sintéticas de debug aunque no tengan `packagePattern`.
- El aviso local de movimientos pendientes usa el singular cuando solo hay uno.
- El splash nativo de Android usa el degradado como fondo de la ventana y oculta el logo y el fade nativos; el color obligatorio del splash del sistema se iguala al primer tono del degradado para reducir el destello inicial.
- La animación del splash arranca en el primer frame de JS y solo espera a que estén listos los datos para revelar el home.

## [3.0.5] - 2026-12-13

### Cambiado

- La captura de notificaciones queda desactivada por defecto en compilaciones publicadas y solo se habilita de forma explícita en desarrollo o con la variable `FLUX_BANK_CAPTURE_ENABLED=1`.
- Los eventos capturados se conservan hasta que SQLite confirma su inserción; los fallos se reintentan hasta tres veces con un límite de 24 horas.
- Las notificaciones bancarias recibidas con la app en primer plano se procesan sin esperar a cambiar de pantalla.
- El aviso opcional de pendientes solicita el permiso de notificaciones antes de activarse y usa un canal propio.

## [3.0.4] - 2026-12-13

### Cambiado

- El detalle del movimiento coloca Editar en el header y Eliminar como acción secundaria centrada al final, sin duplicar la acción destructiva.

## [3.0.3] - 2026-12-13

### Corregido

- El selector de tipo mantiene su altura y expande solamente la opción de transferencia; las etiquetas usan Ingreso, Gasto y Transferencia en singular.
- Cuenta origen, cuenta destino y categoría comparten la misma altura en el formulario, sin saltos al cambiar de tipo.
- Se elimina el chip redundante «Confirmado en cuenta» del detalle del movimiento.

## [3.0.2] - 2026-12-13

### Corregido

- Cualquier movimiento pendiente puede confirmarse como transferencia: el formulario ofrece Ingreso, Gasto y Transferencia para filas nuevas y existentes, y solicita cuenta origen y destino.

## [3.0.1] - 2026-12-13

### Corregido

- Los movimientos pendientes detectados como transferencia se identifican con una etiqueta en la bandeja y muestran el importe sin signo de gasto.

## [3.0.0] - 2026-12-13

### Añadido

- Bandeja de movimientos pendientes con importación desde CSV/Excel, confirmación o descarte atómico, deduplicación, detección de posibles duplicados y asignación de cuenta y categoría.
- Captura local de movimientos desde notificaciones de Banco Pichincha y De Una, con reglas configurables por preset, pantalla de permiso y procesamiento sin envío a servidores.
- Transferencias entre cuentas propias a partir de notificaciones de entrada y salida del mismo importe; la confirmación pide cuenta origen y destino y mantiene el saldo neto.
- Aviso local opcional de movimientos pendientes y ayuda sobre la pausa de la captura cuando el sistema cierra la app.

### Cambiado

- El formulario de confirmación y la bandeja siguen el patrón visual del resto de pantallas; las acciones destructivas quedan como opciones secundarias.
- Los movimientos pendientes viven en SQLite local, no entran en los respaldos y solo cambian el saldo cuando el usuario los confirma.

### Corregido

- La bandeja y los contadores se refrescan en vivo al llegar nuevos pendientes.
- La cola privada conserva eventos recientes, evita duplicados y descarta texto innecesario.
- Las fechas ambiguas quedan en revisión y el arranque entre Expo Go y development build queda diferenciado.

## [2.6.3] - 2026-12-01

### Añadido

- Campo de fecha compacto al crear o editar movimientos, con el calendario existente en una hoja separada para no agrandar el formulario.

## [2.6.2] - 2026-11-30

### Añadido

- Vista previa del shimmer del inicio desde Modo desarrollador en Ajustes, para poder ajustar su diseño sin depender de la carga de datos.
- Transición del splash al home con un círculo revelador: la moneda cae en el cerdito, vuelve a salir y abre la app desde arriba.

### Cambiado

- El count-up del saldo del inicio baja de 1750 ms a 900 ms.
- El skeleton del inicio replica la distribución real del home y usa colores con contraste en claro y oscuro.
- La animación del splash dura 2600 ms y usa `@expo/ui` 58.0.30 para recortar el reveal.
- El cerdito y la moneda del splash son SVG vectorizados desde la misma fuente: la ranura se abre y el ojo guiña dos veces al recibir la moneda.
- La moneda y el cerdito interactúan antes del reveal: la moneda nace en el punto donde se abre el círculo, cae girando en 3D al cerdito, y luego vuelve a ese mismo punto para convertirse en la apertura.
- La apertura del círculo es más lenta para apreciar la transición.

### Corregido

- El tema guardado se aplica antes del primer render y ya no destella el tema del sistema al reiniciar.
- El home ya no se monta dos veces al terminar el splash, evitando la recarga de datos y el count-up duplicado.
- El círculo blanco ya no tapa el home durante la apertura: la máscara empieza a mostrar la app desde el primer instante.
- El splash ya no espera a que terminen de cargar los datos; si siguen en camino, el reveal muestra el shimmer/skeleton del inicio.
- El paso del shimmer a los datos reales es un crossfade: el home ya no se remonta ni se rearma al terminar la carga.
- Guardar un movimiento borra su borrador: el siguiente gasto no hereda la descripción ni la categoría del anterior.

## [2.6.0] - 2026-11-28

### Añadido

- Bloqueo de app con huella, Face ID o PIN del dispositivo, configurable en Ajustes › Seguridad. Se pide al abrir la app y al volver de segundo plano, sin crear cuentas de usuario ni enviar datos a servidores.
- Protección anti-capturas independiente del bloqueo, también configurable en Ajustes › Seguridad.
- Esqueleto animado (shimmer) en el inicio mientras se cargan los datos; el bloqueo se muestra antes que el home para no exponer información.

### Cambiado

- Versión preparada para Play Store con `versionCode` 11.

### Corregido

- El home ya no se ve unos instantes antes de la pantalla de desbloqueo; el bloqueo aparece al terminar el splash.

## [2.5.7] - 2026-11-26

### Añadido

- Cinco imágenes promocionales para Play Store y su generador reproducible, con el splash corregido como imagen principal.

### Cambiado

- Splash único para claro y oscuro con el degradado del logo y el cerdito animado; fondo nativo alineado con `#1e5ae6`.
- Versión preparada para Play Store con `versionCode` 10.

## [2.5.6] - 2026-11-25

### Añadido

- Capturas de pantalla de tablet de 10 pulgadas y galería separada en el README.

### Cambiado

- Layout adaptable en tablets y plegables: fondos a todo el ancho, contenido centrado y estadísticas en dos columnas en pantallas expandidas.
- Versión preparada para Play Store con `versionCode` 10.

### Corregido

- El degradado inferior tapa el contenido detrás de la barra flotante, sin filas cortadas.

## [2.5.5] - 2026-11-23

### Cambiado

- Home más limpio: resumen sin puntos de color, gastos en blanco, carrusel compacto sin etiquetas duplicadas ni insignias decorativas, e iconos +/- neutros.
- Cuentas más limpias: icono único por fila, estimado y vencimiento como texto neutro, barra de vencimiento en azul del tema y distribución de un solo acento.
- Versión preparada para Play Store con `versionCode` 9.

## [2.5.4] - 2026-11-23

### Añadido

- El formulario de movimientos conserva un borrador en el dispositivo si se interrumpe o se cierra la app.
- Ayuda contextual para «anticipaciones», «cerebro local» y la tasa nominal anual.

### Corregido

- Las tarjetas del home vuelven a renderizarse al regresar de Metas o Anticipaciones, sin dejar espacios reservados.
- El botón «Limpiar filtro» del selector de fechas ya no se parte en dos líneas.

## [2.5.3] - 2026-11-23

### Cambiado

- El azul del hero en la status bar se desvanece con el scroll; al desplazarse, la barra adopta el fondo del tema.

## [2.5.2] - 2026-11-23

### Cambiado

- Home más limpio: una sola Card por sección, iconos neutros, acciones con nombre y anillo de progreso compartido entre el inicio y la pantalla de Metas.
- Todas las Cards usan el mismo fondo que la barra inferior; la elevación se expresa con sombra.

## [2.5.1] - 2026-11-23

### Añadido

- Desde el selector de categorías del formulario principal de movimientos se puede crear una categoría nueva sin salir del flujo. Al volver, la categoría creada queda seleccionada y el resto del formulario se conserva.

## [2.5.0] - 2026-11-23

### Cambiado

- El estado de la app usa Zustand en lugar de la mayoría de los React Context: tarjetas del inicio, splash, tema, idioma, moneda, dashboard, alertas y notificaciones.

## [2.4.4] - 2026-11-23

### Añadido

- Filtro por fecha en el historial de movimientos de cada cuenta: permite elegir un solo día o un rango con el DatePicker, sin fechas futuras. El filtro comparte fila con los filtros Todos/Ingresos/Gastos.

### Cambiado

- «Ver más» del inicio muestra como máximo 10 movimientos adicionales por vez, sin ocultar el acceso al historial de la cuenta.

### Corregido

- Eliminado el botón «Ajustar saldo» que aparecía en el detalle de cuenta fuera de contexto.

## [2.4.3] - 2026-11-23

### Añadido

- «Personalizar inicio» en Ajustes: permite ocultar o volver a mostrar las tarjetas de anticipaciones, progreso de metas y próximos recordatorios.
- Acceso directo a la nueva pantalla desde los engranajes de Presupuestos y Metas. La preferencia se guarda en el dispositivo y se conserva en el respaldo.

## [2.4.2] - 2026-11-23

### Cambiado

- Ajustes reordenados: Sistema aparece primero, seguido de Recordatorios y Categorías; Presupuestos, Cerebro local, Metas y Simulador de ahorro se agrupan en Planificación.
- Datos y Modo desarrollador se mantienen juntos y por encima de Acerca de.

## [2.4.1] - 2026-11-21

### Añadido

- Metas de ahorro con importe objetivo, fecha límite y cuenta opcional.
- Simulador de ahorro con interés compuesto y cálculo de la aportación necesaria.
- Tarjeta de progreso de la meta en el inicio.

### Mejorado

- El botón destructivo de las confirmaciones usa un rojo más sobrio en tema oscuro, con contraste AA.

## [2.4.0] - 2026-11-21

### Añadido

- Cerebro local: sugiere la categoría al escribir la descripción y aprende de las correcciones, sin enviar datos a ningún servidor.
- Pantalla de reglas aprendidas en Ajustes, con opción de borrarlas.

## [2.3.1] - 2026-11-21

### Añadido

- Presupuestos mensuales por categoría, con alta, edición y borrado en Ajustes.
- Tarjeta de anticipaciones en el inicio: avisa de presupuestos al límite, plazos fijos por vencer, saldo bajo y gastos atípicos.
- Notificación del sistema una vez al día cuando hay anticipaciones; al tocarla se abre la pantalla de presupuestos.

## [2.3.0] - 2026-11-21

### Añadido

- Transferencias reales entre cuentas: descuentan del origen, abonan en el destino y no contaminan las estadísticas.
- Ajuste manual de saldo en el detalle de cuenta, registrado como un movimiento.
- Los respaldos conservan las transferencias con sus dos cuentas.

## [2.2.5] - 2026-11-21

### Añadido

- Los respaldos JSON y Excel incluyen los recordatorios con sus vínculos de cuenta y categoría.
- Los respaldos conservan las preferencias de tema e idioma.
- El resumen de importación muestra cuántos recordatorios contiene el respaldo.

### Mejorado

- Los respaldos de versiones anteriores se migran automáticamente al formato v2.

## [2.2.4] - 2026-11-21

### Añadido

- Los próximos recordatorios aparecen en el inicio con creación rápida.
- Ajustes muestra los recordatorios activos y acceso directo a crear uno.

### Mejorado

- El inicio muestra 5 movimientos y permite expandirlos en la misma pantalla.
- “Ver historial” aparece solo cuando no quedan movimientos por expandir.

## [2.2.3] - 2026-11-21

### Añadido

- Los movimientos simples se editan desde su detalle.
- La edición cambia tipo, importe, descripción, cuenta y categoría.
- Los saldos se ajustan al cambiar de cuenta.

### Mejorado

- El detalle y el saldo se actualizan al volver de editar.

## [2.2.2] - 2026-11-20

### Corregido

- Las esquinas del selector de ingresos y gastos de Estadísticas quedan alineadas con su tarjeta.

## [2.2.1] - 2026-11-20

### Mejorado

- Los datos demo reparten movimientos realistas en las últimas 3 semanas.

### Corregido

- El inicio muestra solo los movimientos del mes actual.
- Si no hay movimientos del mes, muestra los últimos 5.
- La moneda del splash se ve redondeada y sin el recorte inferior.

## [2.2.0] - 2026-11-20

### Añadido

- Nueva vista Tendencia con la evolución diaria de ingresos y gastos.
- Nueva vista Saldo con la evolución diaria del saldo del mes.
- Filtro por cuenta en la vista Saldo.
- Resumen con saldo inicial, saldo final y variación.

### Mejorado

- Las estadísticas muestran los decimales de la moneda.
- Los gráficos permiten tocar un día para ver su detalle.
- La vista Tendencia resume promedio diario, día más alto y días con ingresos o gastos.
- La vista Saldo admite cuentas con saldo negativo.

### Corregido

- Los movimientos con fecha sin hora ya no se agrupan en el día anterior.
- La vista Saldo no muestra importes antes de crear la cuenta.

## [2.1.1] - 2026-11-20

### Corregido

- El ojo que oculta saldos también oculta Todas las cuentas, cada cuenta y los movimientos del inicio.

## [2.1.0] - 2026-11-20

### Añadido

- El splash anima al cerdo y la moneda.
- El balance del inicio hace un conteo ascendente.

### Mejorado

- El splash aparece antes y el arranque es más rápido.
- El conteo se reproduce una vez por sesión y respeta la reducción de movimiento.
- Las animaciones usan una sola librería y la app pesa menos.

### Corregido

- El ícono adaptativo de Android coincide con el arte de Play Store.

## [2.0.4] - 2026-11-18

### Mejorado

- Selectores de cuenta y categoría unificados en movimientos y recordatorios, con búsqueda y hoja inferior.
- Los formularios usan chips de cuenta cuando hay pocas y una fila con hoja inferior cuando hay muchas.
- Los segmentos de ingreso/gasto y los filtros de movimientos usan fondos suaves con texto de alto contraste en modo claro.
- El botón Guardar movimiento usa el color principal del tema.
- Mejor contraste y jerarquía en el resumen de cuenta, el indicador de rendimiento y las tarjetas del inicio.
- La navegación entre pestañas usa un fundido breve y respeta la reducción de movimiento.

### Corregido

- El selector de categorías ya no requiere desplazamiento horizontal.
- La app admite rotación y ya no declara la pantalla vertical como requisito obligatorio, ampliando la disponibilidad en Google Play.

## [2.0.3] - 2026-11-17

### Mejorado

- Selector de tipo unificado en movimientos y recordatorios.
- Chips, tarjetas y botones con áreas táctiles de al menos 44 pt y etiquetas accesibles.
- Fechas, cuentas y movimientos respetan el idioma y la configuración regional.
- Se unificaron los estados presionados de la interfaz.

### Cambiado

- Se reemplazaron los TouchableOpacity restantes por Pressable.

### Corregido

- Los botones y segmentos de ingreso y gasto tienen mejor contraste en modo claro.
- El punto de color de la categoría se distingue sobre el chip seleccionado.
- Guardar el tema ya no puede fallar por una base de datos bloqueada.
- Ya no aparece el aviso de splash al usar Expo Go.

## [2.0.2] - 2026-11-17

### Añadido

- Selector de fecha con calendario en recordatorios.
- Selector de hora con ruedas de hora y minuto.

### Mejorado

- Fecha y hora se eligen en una hoja inferior.
- Los selectores respetan el idioma y el tema.
- El calendario inicia en lunes en español.

### Cambiado

- orn-ui actualizado a 0.3.1.

## [2.0.1] - 2026-11-09

### Corregido

- El teclado ya no tapa los campos del formulario de recordatorios.
- El botón Guardar recordatorio permanece visible con el teclado abierto.

### Mejorado

- "Siguiente" recorre los campos y "Listo" cierra el teclado.
- El selector de categorías usa una fila con hoja inferior y búsqueda.
- La búsqueda de categorías ignora mayúsculas y acentos.
- El selector de cuentas usa chips o fila según la cantidad.

## [2.0.0] - 2026-11-09

Versión mayor por la nueva función de recordatorios. Tus datos existentes no cambian.

### Añadido

- Nuevos recordatorios de gastos e ingresos.
- Notificaciones locales para avisar de cada recordatorio.
- Toca una notificación para registrar el movimiento.
- El monto de los recordatorios ahora es opcional.
- Los recordatorios archivados se pueden eliminar con confirmación.
- Nueva nota sobre el ahorro de batería del teléfono.
- Nuevo ícono para las notificaciones de recordatorios.

### Corregido

- Las notificaciones de recordatorios ya no se duplican.
- Al conceder notificaciones ya no aparece un aviso adicional.
- El encabezado de recordatorios ya no muestra un bloque vacío.
- Los respaldos aceptan cuentas con saldo negativo.

## [1.6.7] - 2026-11-04

### Corregido

- El teclado ya no tapa los campos ni el botón de guardar en los formularios de movimiento y cuenta.
- El enlace de privacidad ya aparece en Acerca de.

## [1.6.6] - 2026-11-01

Versión para la prueba cerrada.

### Añadido

- Nueva política de privacidad.

### Mejorado

- La pantalla de licencias abre más rápido y ya no apila pantallas al tocar varias veces.
- Nuevo splash y nuevos íconos.

## [1.6.5] - 2026-10-31

Migración del proyecto a npm.

### Cambiado

- Dependencias y scripts usan npm en lugar de pnpm.
- README actualizado con los comandos de npm.
- React Native actualizado a 0.88.1.
- La generación de licencias lee `package-lock.json`.

### Corregido

- La pantalla de licencias aparece al instante con un indicador de carga.
- El catálogo de licencias se genera agrupado y ordenado.
- Los toques repetidos ya no apilan la pantalla de licencias.

## [1.6.4] - 2026-10-31

Nuevo ícono, splash y arranque más consistente.

### Añadido

- Ícono de app 1024 y variantes adaptive y monochrome.
- Splash con variantes clara y oscura.
- Nombre visible `Flux Balance`.

### Cambiado

- El splash espera base de datos, preferencias y moneda.
- Tope de 8 s con pantalla de error si el arranque falla.

### Corregido

- La moneda guardada ya no parpadea al iniciar.

## [1.6.3] - 2026-10-31

Alertas migradas a orn-ui y atribución de licencias.

### Cambiado

- Alertas y confirmaciones usan orn-ui.
- Las alertas respetan el tema y el idioma.
- Licencias de terceros incluye orn-ui, versión y MIT.

### Añadido

- `THIRD_PARTY_LICENSES.md` con la atribución de orn-ui.

## [1.6.2] - 2026-10-30

Exportación e importación rediseñadas con opciones JSON/Excel y sin respaldo previo.

## [1.6.1] - 2026-10-30

Exportación e importación de respaldos en Excel.

### Añadido

- Exportar e importar copias de seguridad en Excel.
- Hojas de cuentas, categorías y movimientos en español e inglés.
- Plantilla de Excel cuando faltan hojas o columnas.
- Se conservan depósitos a plazo y movimientos divididos.
- Errores de importación con hoja y fila.
- Respaldo automático antes de reemplazar los datos.

### Corregido

- La importación de Excel lee el archivo elegido en Android y Expo Go.

## [1.6.0] - 2026-10-29

Exportación e importación de copias de seguridad.

### Añadido

- Exportar cuentas, categorías, movimientos y moneda a un JSON.
- Importar un respaldo con validación, resumen y confirmación.
- Respaldo automático antes de reemplazar los datos.
- Reemplazo transaccional de todos los datos.

### Corregido

- La importación lee el archivo elegido en Android y Expo Go.

## [1.5.5] - 2026-10-29

Ajustes reorganizados y reinicio de datos seguro.

### Añadido

- Sección Datos con Reiniciar datos.
- Doble confirmación escribiendo BORRAR o DELETE.
- Reinicio transaccional que conserva moneda, tema e idioma y restaura las categorías por defecto.
- Pruebas de visibilidad, confirmación y rollback.

### Cambiado

- Modo desarrollador solo conserva Cargar datos demo.
- Modo desarrollador sigue oculto en producción.
- Datos queda visible en producción.
- Tras reiniciar, la app vuelve al inicio y actualiza todas las pantallas sin reiniciar.

## [1.5.4] - 2026-10-28

Sección Acerca de y catálogo de licencias.

### Añadido

- Sección Acerca de con versión, código abierto, licencias y apoyo.
- Pantalla de licencias de terceros agrupada por licencia.
- Buscador de paquetes y textos de licencia colapsables.
- Apoyo voluntario mediante Ko-fi.
- Licencia MIT del proyecto y enlace al archivo `LICENSE`.

## [1.5.3] - 2026-10-28

Contraste AA en chips de Stats y ajustes visuales.

### Corregido

- Chips de porcentaje de Stats con texto blanco y fondo oscurecido hasta contraste AA; el donut mantiene el color original.
- Check del selector de color de categorías legible sobre cualquier muestra.

### Cambiado

- El total del donut se ajusta al diámetro interior.
- El placeholder de importe usa el separador decimal del idioma (`0,00` / `0.00`).

## [1.5.2] - 2026-10-27

Tema e idioma persistentes con opción Sistema.

### Añadido

- Tema e idioma persistentes, con `Sistema` por defecto y selección desde Ajustes.

### Cambiado

- Las preferencias se cargan antes del primer render, sin parpadeos.
- `Sistema` sigue en vivo los cambios del dispositivo.
- Un idioma distinto de ES o EN se resuelve como inglés.
- El formato de montos sigue el idioma efectivo.
- Los usuarios existentes arrancan en `Sistema`; no se migra el idioma guardado antes.

### Compatibilidad

- No cambian datos financieros, cálculos ni rutas existentes.

## [1.5.1] - 2026-10-27

Espaciado uniforme y sombras compactas en el inicio.

### Añadido

- Token `cardShadowSm` y prop `shadowSize` en `Card`.

### Cambiado

- Separación uniforme entre los títulos de sección del inicio y sus cards.
- El carrusel de cuentas reserva espacio para la sombra y reduce la altura de sus cards.

## [1.5.0] - 2026-10-27

Estilo visual de cards unificado.

### Añadido

- Componente base `Card` con variantes `default`, `raised` y `flat`.
- Tokens `radius.card` y `cardShadow`.

### Cambiado

- Todas las cards comparten radio, borde y fondo; se eliminan sombras y fondos locales.
- El carrusel, el resumen del inicio y las filas de la app usan el nuevo estilo.
- Se elimina el token `shadow`.

## [1.4.0] - 2026-10-27

Barra de navegación inferior flotante, tipo píldora.

### Añadido

- Tabs centralizados en `tabConfig.ts`.
- Componente `BottomFade` para el degradado inferior.
- La barra se oculta al abrir el teclado.

### Cambiado

- La barra pasa de franja fija a píldora flotante, con animación en el tab activo.
- El botón central de nuevo movimiento se separa de la barra y conserva su función.
- Los tabs inactivos muestran solo el ícono; el activo usa el color de acento.

## [1.3.2] - 2026-10-27

Modo desarrollador en Ajustes.

### Añadido

- Bandera `IS_DEVELOPMENT_MODE` basada en `NODE_ENV`.

### Cambiado

- La sección Datos de Ajustes pasa a Modo desarrollador y solo aparece fuera de producción.
- El menú del Inicio aplica la misma regla para datos demo y reinicio.

## [1.3.1] - 2026-10-27

Configuración de moneda y limpieza de los importes.

### Añadido

- Selector de 15 divisas en Ajustes, con la preferencia guardada en la base local.
- Formato de montos por moneda e idioma, con decimales propios para JPY y CLP.

### Cambiado

- Todos los montos usan la moneda elegida; se elimina el prefijo fijo `$ USD`.

### Compatibilidad

- La moneda solo cambia el formato; no se convierten valores. La moneda por defecto es USD.

## [1.3.0] - 2026-10-27

Rediseño de la pestaña Cuentas.

### Añadido

- Encabezado con total consolidado y distribución por cuenta con porcentajes.
- Cuentas agrupadas por tipo, con saldo y movimientos del mes por cuenta.
- Estado vacío con acción para crear una cuenta.
- Visibilidad de saldos compartida entre Inicio y Cuentas.

### Cambiado

- La pestaña Cuentas reemplaza el carrusel por una lista agrupada por tipo.
- El detalle de cuenta muestra cada movimiento en una tarjeta.

## [1.2.1] - 2026-10-27

Fondos y tema oscuro renovados en el Dashboard.

### Cambiado

- El tema oscuro pasa a una paleta azul marino con niveles de elevación.
- El héroe usa degradados con `expo-linear-gradient`; sus textos e íconos usan el token `onHero`.
- Se reemplazan colores hex sueltos por tokens.

### Corregido

- La barra de estado y la barra inferior respetan el nuevo tema.

## [1.2.0] - 2026-10-26

Categorías de ingresos y gastos separadas, editables y con color propio.

### Añadido

- Gestión de categorías por tipo en Ajustes: listar, crear, editar y eliminar.
- Paletas de 54 colores: azul para ingresos y naranja para gastos.
- Validación de nombre único por tipo y traslado de movimientos a Sin categoría al eliminar.

### Cambiado

- Las categorías se guardan en tablas separadas: `income_categories` y `expense_categories`.
- Las categorías heredadas se migran sin perder movimientos ni divisiones.
- Las predeterminadas se pueden editar, pero no eliminar.
- El selector de movimientos y Stats usan solo categorías del tipo correspondiente.

### Compatibilidad

- La migración es idempotente y crea un respaldo en `categories_backup_v1`.
- Las categorías personalizadas heredadas se conservan en ambos tipos para no romper referencias.

## [1.1.2] - 2026-10-26

Stats pasa a ser funcional con análisis mensual de movimientos.

### Añadido

- Selector de mes y de ingresos/gastos.
- Gráfico de dona y desglose por categorías, con porcentajes que suman `100%`.
- Estados vacíos para meses sin movimientos.

### Cambiado

- Stats carga y analiza los movimientos reales desde SQLite.

### Corregido

- Se evita que cargas anteriores sobrescriban datos más recientes.

## [1.1.1] - 2026-10-26

Nueva pestaña Stats en la navegación principal, con estado próximamente y traducciones ES/EN.

## [1.1.0] - 2026-10-26

Navegación inferior persistente y estado compartido del dashboard.

### Añadido

- Tabs Inicio, Cuentas y Ajustes con barra inferior personalizada y botón central de nuevo movimiento.
- `DashboardContext` centraliza cuentas, balance, movimientos, filtros y modales.
- Ajustes como pantalla independiente con tema, idioma, datos demo y reinicio.

### Cambiado

- La pantalla inicial pasa a un grupo de rutas `(tabs)` de Expo Router.
- Los modales se montan una sola vez en `DashboardProvider`.
- Las pantallas reservan espacio para la barra inferior y el área segura.

### Corregido

- La barra inferior ya no cubre el final de las listas.
- El botón flotante ya no se solapa con la navegación.

## [1.0.5] - 2026-10-26

Rediseño visual del dashboard.

### Mejorado

- Zona superior azul con hoja superpuesta para reforzar la jerarquía del balance.
- Tarjeta resumen de Ingresos, Gastos y Neto y carrusel de cuentas con sombras corregidas.

## [1.0.4] - 2026-10-26

Cierre animado del `BottomSheetModal`.

## [1.0.3] - 2026-10-21

Primera versión formal documentada del producto.

### Añadido

- Proyección financiera para plazo fijo y fondos flexibles, con interés compuesto diario.
- Internacionalización ES/EN con detección del idioma del dispositivo, fallback a inglés y persistencia local.
- Menú de ajustes con tema, idioma, datos demo y reinicio.
- Soporte de `expo-localization`, `expo-blur` y `expo-system-ui`.

### Corregido

- Duplicación del capital inicial en cuentas de plazo fijo.
- Persistencia visual obsoleta tras reiniciar los datos.
- Seed de datos demo alineado al esquema SQLite actual.

### Mejorado

- Animaciones, diseño responsive y contraste en temas claro/oscuro.

## Versionado

- `package.json` y `app.json` mantienen la misma versión de la aplicación.
- Este proyecto comienza el versionado formal con `1.0.3`; no existen tags anteriores en el historial de Git de `main`.
