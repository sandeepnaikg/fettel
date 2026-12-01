# Sage Mode Frontend

## Run the app

```bash
npm install
npx expo start
```

## Android Expo Go

Use the [Android Expo Go client for SDK 58](https://expo.dev/go?device=true&platform=android&sdkVersion=58). If the app stops at a startup error mentioning `EventEmitter`, force-stop Expo Go and reopen it using the QR code from `npx expo start --clear`. This restarts the native runtime and clears Metro's transform cache without clearing your study data.

Expo Go 58.0.6 includes [Expo’s Android native-module fix](https://github.com/expo/expo/issues/54020). Test scheduled mission alarms in a development build that includes the native notification modules.

## Share the GCSE challenge

The welcome screen and Today both open `/revision-challenge`. A guest can complete the Cell Structure challenge and save the three cards locally.

Publish the Expo web export on your web host. Set `EXPO_PUBLIC_WEB_URL` in the Expo environment to the public HTTPS base address of that app, then build or export the app again. On web, the share button can use the current origin. Confirm the shared URL opens the challenge directly in a private browser window. It carries only the path to the published activity.

For a small pilot, ask testers to open the shared link, finish the challenge, save the cards, and return for a due review. Expo development logs show challenge starts, completions and graded reviews. The event data stays on each device. Record anonymous counts for the pilot without collecting card text or answers.

## Generate onboarding art

The mobile image generator writes assets to `assets/generated/` using prompts tuned for Sage Mode.

```bash
npm run generate:images
```

Use `--force` to overwrite existing files:

```bash
node ./scripts/generate-mobile-images.mjs --force
```

The script reads `GOOGLE_AI_API_KEY` from `.env`.
