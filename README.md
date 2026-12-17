# Flux Balance

Versión actual: **v3.2.7**.

Offline-first personal finance app built with Expo, React Native, and local SQLite.

## Screenshots

### Phone

| | | | |
| --- | --- | --- | --- |
| <a href="assets/images/screenshots/phone/home.png"><img src="assets/images/screenshots/phone/home.png" width="180" alt="Home"></a> | <a href="assets/images/screenshots/phone/accounts.png"><img src="assets/images/screenshots/phone/accounts.png" width="180" alt="Accounts"></a> | <a href="assets/images/screenshots/phone/stats.png"><img src="assets/images/screenshots/phone/stats.png" width="180" alt="Stats by category"></a> | <a href="assets/images/screenshots/phone/stats-trend.png"><img src="assets/images/screenshots/phone/stats-trend.png" width="180" alt="Daily trend"></a> |
| <a href="assets/images/screenshots/phone/register-income.png"><img src="assets/images/screenshots/phone/register-income.png" width="180" alt="Register income"></a> | <a href="assets/images/screenshots/phone/register-expense.png"><img src="assets/images/screenshots/phone/register-expense.png" width="180" alt="Register expense"></a> | <a href="assets/images/screenshots/phone/home-dark.png"><img src="assets/images/screenshots/phone/home-dark.png" width="180" alt="Home in dark mode"></a> | <a href="assets/images/screenshots/phone/stats-dark.png"><img src="assets/images/screenshots/phone/stats-dark.png" width="180" alt="Stats in dark mode"></a> |

### 10" tablet

| | | | |
| --- | --- | --- | --- |
| <a href="assets/images/screenshots/tablet-10/home.png"><img src="assets/images/screenshots/tablet-10/home.png" width="180" alt="Home on tablet"></a> | <a href="assets/images/screenshots/tablet-10/accounts.png"><img src="assets/images/screenshots/tablet-10/accounts.png" width="180" alt="Accounts on tablet"></a> | <a href="assets/images/screenshots/tablet-10/stats.png"><img src="assets/images/screenshots/tablet-10/stats.png" width="180" alt="Stats by category on tablet"></a> | <a href="assets/images/screenshots/tablet-10/stats-trend.png"><img src="assets/images/screenshots/tablet-10/stats-trend.png" width="180" alt="Daily trend on tablet"></a> |
| <a href="assets/images/screenshots/tablet-10/stats-balance.png"><img src="assets/images/screenshots/tablet-10/stats-balance.png" width="180" alt="Balance evolution on tablet"></a> | <a href="assets/images/screenshots/tablet-10/register-income.png"><img src="assets/images/screenshots/tablet-10/register-income.png" width="180" alt="Register income on tablet"></a> | <a href="assets/images/screenshots/tablet-10/register-expense.png"><img src="assets/images/screenshots/tablet-10/register-expense.png" width="180" alt="Register expense on tablet"></a> | <a href="assets/images/screenshots/tablet-10/settings.png"><img src="assets/images/screenshots/tablet-10/settings.png" width="180" alt="Settings on tablet"></a> |

Click any screenshot to see it at full size.

## Requirements

- Node.js 22.13 or newer.
- pnpm 12 or newer. The project uses `pnpm-lock.yaml`; do not use npm or yarn.
- Android Studio, a development build, or Expo Go for manual testing.

## Get started

1. Install dependencies

   ```bash
   pnpm install
   ```

2. Start the app

   ```bash
   pnpm start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Useful commands

- `pnpm start`: Start the Expo dev server.
- `pnpm run android`: Start on Android.
- `pnpm run ios`: Start on iOS.
- `pnpm run web`: Start on Web.
- `pnpm expo install <package>`: Install SDK-compatible packages.
- `pnpm run lint`: Lint code with Expo lint.
- `pnpm exec tsc --noEmit`: Run the TypeScript check.
- `pnpm test`: Run the `node:test` suite.
- `pnpm run licenses:generate`: Regenerate the third-party license catalog.
- `pnpm run icons:generate`: Regenerate the app icon set.
- `pnpm run aab:local`: Generate a local release AAB.
- `pnpm run apk:local`: Generate a local release APK.

## Reminder notifications

Reminders are stored in local SQLite and scheduled with `expo-notifications`. There is no backend and no background JavaScript: upcoming occurrences are replenished on launch and whenever the app returns to the foreground.

- Android 13+ requests notification permission when the first reminder is saved. If permission is denied, the reminder is still saved without alerts.
- Scheduling is `bestEffort`; battery optimizations may delay notifications.
- iOS keeps at most 60 scheduled occurrences, so the app fills the nearest ones.
- When a reminder is active, a dismissible tip suggests checking the phone's battery-saver restrictions if alerts arrive late.
- `expo-notifications` contains native code. Validate reminders with a development build or a release APK, not only with Expo Go.

Manual smoke test on a release APK:

1. Create a reminder and grant notification permission.
2. Check the alert with the app in the foreground, in the background, and closed.
3. Tap the alert and confirm the transaction form opens prefilled.
4. Revoke notification permission and confirm pending alerts are cancelled.
5. Test a `ONCE` reminder and a monthly reminder that starts on the 31st.

Generate a local Android release APK with `pnpm run apk:local`.

## Tests

The project uses Node's built-in test runner, not Jest. Test files are colocated with the code they cover and end in `.test.mjs`. Add every new test file to the `test` script in `package.json`.

On Windows PowerShell, use `pnpm.cmd` if script execution is restricted.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Licencia y apoyo

Flux Balance se distribuye bajo la [licencia MIT](LICENSE).

La app es gratuita y de código abierto. Si te resulta útil, puedes apoyar su desarrollo de forma voluntaria; no desbloquea funciones. El enlace de apoyo se configura en `src/constants/about.ts`.

- [Repositorio](https://github.com/DevJorgeRafael/flux-balance)
- [Apoyar el proyecto](https://ko-fi.com/devjorgerafael)

## Política de privacidad

La política bilingüe está en [`docs/privacy/index.html`](docs/privacy/index.html).

Para publicarla con GitHub Pages:

1. Integra esta rama en `dev` y, cuando los cambios estén en `main`, activa GitHub Pages.
2. En GitHub, abre **Settings > Pages**.
3. En **Build and deployment**, selecciona **Deploy from a branch**.
4. Elige la rama `main` y la carpeta `/docs`; guarda los cambios.
5. Espera a que GitHub Pages publique el sitio.

La URL final será:

<https://devjorgerafael.github.io/flux-balance/privacy/>

Esa URL ya está configurada en `PRIVACY_URL` en `src/constants/about.ts`, así que el enlace se muestra dentro de la app.
