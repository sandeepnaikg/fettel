# Sage Mode Frontend

## Run the app

```bash
npm install
npx expo start
```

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
