# Pruebas manuales de captura de notificaciones

Estas pruebas se hacen en el celular secundario o en un AVD con un development build. No se instalan apps de bancos. La funcionalidad depende de `BuildConfig.DEBUG`/`__DEV__` para aceptar notificaciones de `com.android.shell`; en release esa ruta no existe.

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
adb shell 'cmd notification post -S bigtext -t "Banco Pichincha" fixture_pichincha "Compra por USD 12,50 en LA TONDI el 07/12 ref REF-001"'
```

- **Debe pasar:** 1 pendiente nuevo, 0 movimientos, saldo intacto.
- **Estado en la app:** Ajustes → Datos → Movimientos pendientes muestra una fila con descripción `la tondi`, monto `12,50`, tipo gasto y fecha `07/12/2026`.

### 3. Drenar la cola dos veces

- **Qué hacer:** sin enviar una nueva notificación, sacar y abrir la app dos veces (AppState `active` dispara el drenaje).
- **Debe pasar:** no se crea un segundo pendiente para el mismo evento.
- **Estado en la app:** sigue habiendo 1 fila.

> Nota: repetir el comando `cmd notification post` crea un evento nuevo (otra clave y otro `postTime`), no el mismo evento. Para comprobar identidad, repite el drenaje, no el post.

### 4. Notificación no reconocida

```bash
adb shell 'cmd notification post -S bigtext -t "Banco Pichincha" fixture_aviso "Su estado de cuenta está disponible en la app."'
```

- **Debe pasar:** no se guarda texto; solo se incrementa el contador interno de descartes en debug.
- **Estado en la app:** no aparece ninguna fila nueva. En logcat solo `descartes=N`, nunca el contenido.

### 5. Revocar el acceso

```bash
adb shell cmd notification disallow_listener com.devjorgerafael.flux_balance/expo.modules.fluxbankcapture.BankNotificationListenerService
adb shell 'cmd notification post -S bigtext -t "Banco Pichincha" fixture_revocado "Compra por USD 3,00 en PRUEBA el 07/12"'
```

- **Debe pasar:** no llega nada a la bandeja.
- **Estado en la app:** Ajustes → Captura de notificaciones vuelve a decir “Acceso no concedido”; el resto de la app sigue usable.

### 6. Reiniciar el celular

- **Qué hacer:** conceder el acceso, enviar una notificación, apagar la pantalla y reiniciar (`adb reboot`) antes de 10 minutos; abrir la app.
- **Debe pasar:** la cola privada se drena y el pendiente aparece.
- **Estado en la app:** badge del Home o bandeja con la fila.

### 7. App cerrada y pantalla apagada

- **Qué hacer:** matar la app, apagar la pantalla, enviar la notificación de compra, esperar, encender y abrir la app.
- **Debe pasar:** el evento se creó mientras la app estaba cerrada y se drena al abrir.
- **Estado en la app:** 1 pendiente nuevo.

### 8. Notificación real

- **Qué hacer:** solo cuando se indique, abrir la app en el celular principal y esperar una notificación real.
- **Debe pasar:** dependerá del preset activo. Hoy todos están desactivados porque no hay paquetes ni textos reales confirmados.
- **Estado en la app:** si el preset sigue desactivado, no aparece nada; hay que activarlo con el package y patrón reales antes de esta prueba.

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
