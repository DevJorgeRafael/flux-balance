# Pruebas manuales de captura de notificaciones

Estas pruebas se hacen en el celular secundario o en un AVD con un development build. No se instalan apps de bancos. Con `expo.extra.bankCaptureEnabled: false` y el plugin `./plugins/withBankNotificationListener` con `enabled: false`, el servicio no se inyecta en release: la captura queda limitada a compilaciones de desarrollo y preview. Si se habilita (`enabled: true` o `FLUX_BANK_CAPTURE_ENABLED=1`), una compilación release sí incluiría el servicio y pediría acceso a notificaciones. Además, `BuildConfig.DEBUG`/`__DEV__` controla la aceptación de notificaciones de `com.android.shell`.

Estado de ejecución: **probado en Xiaomi M2101K7BL, Android 13** o **no probado** se indica en cada caso.

Ejecución del 14/12/2026 con development build y `FLUX_BANK_CAPTURE_ENABLED=1`:

- Se corrigió el gate de disponibilidad: una regla sintética de debug sin `packagePattern` vuelve a habilitar la captura.
- El permiso de notificaciones se concedió por adb, pero MIUI bloqueó el enlace del listener hasta activar **Autoinicio** para Flux Balance. En ese equipo, sin autoinicio, `NotificationListenerService` no se conecta aunque el permiso aparezca concedido.
- Se verificaron: compra sintética en primer plano, doble drenaje tras reinicio, notificación no reconocida, revocación de acceso, evento recibido con la app cerrada, aviso local con el interruptor activo y singular del texto del aviso.
- No se crearon movimientos ni cambió el saldo: la tabla `transactions` se mantuvo en 29 filas durante todas las pruebas.
- Quedan sin probar en dispositivo: reinicio del celular, notificación real de un banco y TTL de 10 minutos.

## Cola local y confirmación

El evento se conserva en la cola privada hasta que la base de datos confirma el movimiento pendiente. Si el drenaje no puede confirmarlo, se reintenta un número limitado de veces; agotados esos reintentos el evento se descarta sin guardar el texto de la notificación. `POST_NOTIFICATIONS` no participa en la captura: dentro de esta función solo habilita el aviso local opcional de movimientos pendientes.

## Preparación

1. Instala el development build y abre la app al menos una vez para que corra la migración 008.
2. Activa Ajustes → Personalizar inicio → Movimientos pendientes si quieres ver el badge en el Home.
3. Para conceder el acceso por adb:

```bash
adb shell cmd notification allow_listener com.devjorgerafael.flux_balance/expo.modules.fluxbankcapture.BankNotificationListenerService
```

4. Abre Ajustes → Captura de notificaciones. Debe decir **Acceso concedido**. Si no, pulsa **Activar acceso a notificaciones** y activa el permiso.

## Secuencia general

### 1. Conceder acceso y comprobar el estado

- **Qué hacer:** ejecutar el comando anterior y volver a entrar a Ajustes → Captura de notificaciones.
- **Debe pasar:** el texto cambia a “Acceso concedido”.
- **Estado en la app:** si no se concede, muestra “Acceso no concedido” y el botón sigue disponible; importación y entrada manual siguen funcionando.

### 2. Compra sintética de Pichincha

```bash
adb shell "cmd notification post -S bigtext -t 'Banco Pichincha' fixture_pichincha 'Compra por USD 12,50 en LA TONDI el 07/12 ref REF-001'"
```

- **Debe pasar:** 1 pendiente nuevo, 0 movimientos, saldo intacto.
- **Estado en la app:** Ajustes → Datos → Movimientos pendientes muestra una fila con descripción `la tondi`, monto `12,50`, tipo gasto y fecha `07/12/2026`.
- **Resultado:** probado en Xiaomi M2101K7BL, Android 13. La fila apareció con `Revisar` porque la fecha del texto estaba a más de 3 días del `postTime`.

### 3. Drenar la cola dos veces

- **Qué hacer:** sin enviar una nueva notificación, sacar y abrir la app dos veces (AppState `active` dispara el drenaje).
- **Debe pasar:** no se crea un segundo pendiente para el mismo evento.
- **Estado en la app:** sigue habiendo 1 fila.
- **Resultado:** probado en Xiaomi M2101K7BL, Android 13. También se inyectaron dos archivos de cola con el mismo `event_key`; el conteo no aumentó.

> Nota: repetir el comando `cmd notification post` crea un evento nuevo (otra clave y otro `postTime`), no el mismo evento. Para comprobar identidad, repite el drenaje, no el post.

### 4. Notificación no reconocida

```bash
adb shell "cmd notification post -S bigtext -t 'Banco Pichincha' fixture_aviso 'Su estado de cuenta está disponible en la app.'"
```

- **Debe pasar:** no se guarda texto; solo se incrementa el contador interno de descartes en debug.
- **Estado en la app:** no aparece ninguna fila nueva. En logcat solo `descartes=N`, nunca el contenido.
- **Resultado:** probado en Xiaomi M2101K7BL, Android 13.

### 5. Revocar el acceso

```bash
adb shell cmd notification disallow_listener com.devjorgerafael.flux_balance/expo.modules.fluxbankcapture.BankNotificationListenerService
adb shell "cmd notification post -S bigtext -t 'Banco Pichincha' fixture_revocado 'Compra por USD 3,00 en PRUEBA el 07/12'"
```

- **Debe pasar:** no llega nada a la bandeja.
- **Estado en la app:** Ajustes → Captura de notificaciones vuelve a decir “Acceso no concedido”; el resto de la app sigue usable.
- **Resultado:** probado en Xiaomi M2101K7BL, Android 13.

### 6. Reiniciar el celular

- **Qué hacer:** conceder el acceso, enviar una notificación, apagar la pantalla y reiniciar (`adb reboot`) antes de 10 minutos; abrir la app.
- **Debe pasar:** la cola privada se drena y el pendiente aparece.
- **Estado en la app:** badge del Home o bandeja con la fila.
- **Resultado:** no probado.

### 7. App cerrada y pantalla apagada

- **Qué hacer:** matar la app, apagar la pantalla, enviar la notificación de compra, esperar, encender y abrir la app.
- **Debe pasar:** el evento se creó mientras la app estaba cerrada y se drena al abrir.
- **Estado en la app:** 1 pendiente nuevo.
- **Resultado:** no probado. El teléfono volvió a la pantalla de bloqueo antes de completar el apagado de pantalla.

### 8. Notificación real

- **Qué hacer:** solo cuando se indique, abrir la app en el celular principal y esperar una notificación real.
- **Debe pasar:** dependerá del preset activo. Hoy todos están desactivados porque no hay paquetes ni textos reales confirmados.
- **Estado en la app:** si el preset sigue desactivado, no aparece nada; hay que activarlo con el package y patrón reales antes de esta prueba.
- **Resultado:** no probado.

## Comprobaciones adicionales

### App en background (sin force-stop)

- **Qué hacer:** con la app abierta, pulsar Home para dejarla en background, enviar la notificación de compra y volver a abrir la app.
- **Debe pasar:** el pendiente aparece sin reiniciar el proceso.
- **Estado en la app:** badge del Home y fila en la bandeja.
- **Resultado:** probado en Xiaomi M2101K7BL, Android 13. Se crearon pendientes `NOTIFICATION` con la app en background.

### Refresco en vivo de bandeja y contadores

- **Qué hacer:** dejar la bandeja abierta, enviar una notificación desde adb y volver la app a primer plano sin salir de la pantalla.
- **Debe pasar:** la lista y el texto “N pendientes” se actualizan solos, sin reiniciar la app.
- **Estado en la app:** badge del Home y de Ajustes → Datos se actualizan con el mismo mecanismo (`pendingRevision`).
- **Resultado:** probado en Xiaomi M2101K7BL, Android 13 con el commit `25b50c1`. La bandeja pasó de `5 pending` a `6 pending` al volver a primer plano, sin reiniciar la app; también cubierto por la prueba automática `el cambio de revisión fuerza el refresco de bandeja y contadores`.

### Force-stop desde recientes (limitación conocida)

- **Qué hacer:** forzar la detención de la app desde Ajustes del sistema o “recientes”, enviar una notificación y abrir la app.
- **Debe pasar (diseño):** el evento debería quedar en la cola privada y drenarse al abrir.
- **Resultado observado:** en Xiaomi M2101K7BL, Android 13, el listener aparecía autorizado pero MIUI rechazaba el enlace (`AutStartManagerService: Reject service`) hasta activar Ajustes → Aplicaciones → Flux Balance → Autoinicio. Con autoinicio activado, el evento se guardó en `app_notification_events/events` y se transformó en pendiente al abrir la app.
- **Estado:** probado con éxito en Xiaomi M2101K7BL, Android 13 con autoinicio activado. No se promete que funcione en todos los equipos; batería sin restricciones sigue siendo recomendable.

### Doble drenaje

- **Qué hacer:** enviar una notificación de compra, abrir la app, salir y volver a abrir sin enviar otra.
- **Debe pasar:** el segundo drenaje no crea otro pendiente para el mismo `event_key`.
- **Estado en la app:** la bandeja sigue con una sola fila. Prueba automática equivalente: `drenar dos veces el mismo evento no crea un segundo pendiente`.

### Evento expirado por TTL

- **Qué hacer:** con acceso concedido, enviar una notificación de compra y no abrir la app durante más de 10 minutos; después abrirla.
- **Debe pasar:** el archivo privado vence y se descarta sin convertirse en pendiente.
- **Estado en la app:** no aparece la fila. No se registra el texto de la notificación en logs ni en la BD; solo se cuenta el descarte en debug.
- **Resultado:** no probado (no se esperaron 10 minutos en el dispositivo). Se corrigió el bug de `cleanup()` que borraba eventos recientes.

### Aviso local opcional

- **Qué hacer:** entrar a Ajustes → Captura de notificaciones; dejar el interruptor apagado, enviar una notificación y comprobar que no aparece el aviso “Tienes movimientos por revisar”. Encenderlo y repetir.
- **Debe pasar:** con el interruptor apagado no hay notificación local; con él encendido aparece al crear pendientes.
- **Estado en la app:** el interruptor arranca apagado y se conserva.
- **Resultado:** probado en Xiaomi M2101K7BL, Android 13. Con el interruptor apagado no apareció el aviso; al activarlo, el switch quedó `checked=true` y apareció la notificación local en el canal `pending` con título “Tienes movimientos por revisar” y cuerpo en singular. `POST_NOTIFICATIONS` se concedió por adb para esta prueba.

### Pichincha sintético solo en debug

- **Qué hacer:** en el development build, enviar la notificación sintética y comprobar que se crea un pendiente. En un release interno sin `__DEV__` y con `BuildConfig.DEBUG = false`, repetir.
- **Debe pasar:** en debug se procesa; en release el preset sintético no se carga y `com.android.shell` no se acepta.
- **Estado en la app:** release no muestra pendientes nuevos por esa notificación.

### Fecha lejana al evento

- **Qué hacer:** enviar `Compra por USD 5,00 en TIENDA el 31/12` con `postTime` del 1 de enero.
- **Debe pasar:** el pendiente se crea, pero queda marcado como **Revisar**.
- **Estado en la app:** la fila muestra “Revisar” y la confirmación exige revisar fecha.

### CSV y notificación del mismo gasto

- **Qué hacer:** importar un CSV con un gasto, luego enviar la notificación equivalente sin confirmar ninguno.
- **Debe pasar:** quedan dos pendientes (uno `CSV`, uno `NOTIFICATION`) y el de notificación muestra **Posible duplicado**.
- **Estado en la app:** ninguno entra al balance hasta confirmación manual.
- Nota: el contador de ocurrencias para notificaciones solo mira registros `NOTIFICATION` en `PENDING` o `CONFIRMED`.
- **Resultado:** no probado en dispositivo; cubierto por prueba unitaria.

## Secciones por banco

Los comandos usan `com.android.shell`, por lo que solo funcionan en debug. En release no se acepta ese paquete.

### Banco Pichincha (sintético, `enabled: false`)

```bash
adb shell 'cmd notification post -S bigtext -t "Banco Pichincha" fixture_pichincha_compra "Compra por USD 12,50 en LA TONDI el 07/12 ref REF-001"'
adb shell 'cmd notification post -S bigtext -t "Banco Pichincha" fixture_pichincha_abono "Abono recibido por USD 450,00 de NOMINA EMPRESA el 06/12 ref REF-002"'
adb shell 'cmd notification post -S bigtext -t "Banco Pichincha" fixture_pichincha_envio "Transferencia enviada por USD 80,00 a JUAN PEREZ el 05/12 ref REF-003"'
```

Esperado al activar el preset en una compilación de prueba: gasto `12,50`, ingreso `450,00`, gasto `80,00`. El fixture lleva `"synthetic": true` y no debe usarse como referencia de un banco real.

### De Una

```bash
adb shell 'cmd notification post -S bigtext -t "De Una" fixture_deuna "TEXTO REAL PENDIENTE"'
```

Estado: preset desactivado, sin `packagePattern` confirmado. Hoy debe descartarse sin guardar texto. Falta texto anonimizado real de compra, transferencia recibida, transferencia enviada y aviso.

### Banco Guayaquil

```bash
adb shell 'cmd notification post -S bigtext -t "Banco Guayaquil" fixture_guayaquil "TEXTO REAL PENDIENTE"'
```

Estado: igual que De Una. Falta package real y textos anonimizados.

### Produbanco

```bash
adb shell 'cmd notification post -S bigtext -t "Produbanco" fixture_produbanco "TEXTO REAL PENDIENTE"'
```

Estado: igual que De Una. Falta package real y textos anonimizados.
