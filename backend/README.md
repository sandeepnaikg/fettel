# Backend API

## Run locally

1. Create a backend `.env` with `APP_PORT=5000`, your `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` and `DB_PASSWORD`, and a strong `JWT_ACCESS_SECRET`.
2. Install dependencies with `npm ci`.
3. Run migrations with `npm run db:migrate`.
4. Start the API with `npm run dev`.

The local API base is `http://localhost:5000/v1`.

- Health: `GET /health`
- Register: `POST /auth/register`
- Login: `POST /auth/login`

## Tara

Set `EXPO_PUBLIC_API_URL` in the Expo app to the deployed HTTPS API base, including `/v1`. Users open Tara directly in the app.

For local development on a Mac with Apple Intelligence enabled, run `npm run dev:tara` from this directory. Expo development builds discover it on port 5050 using the Metro host. This runs a real Apple Intelligence model without cloud keys or a MySQL database. It listens on loopback by default. To test from one phone on the same Wi-Fi, start it with `npm run dev:tara -- --device-ip PHONE_WIFI_IP`. The preview accepts requests only from the Mac and the specified device. It retains the age check and does not send the date of birth to the Mac.

| Provider | Backend API key | Optional model override |
| --- | --- | --- |
| ChatGPT | `OPENAI_API_KEY` | `TARA_OPENAI_MODEL` |
| Claude | `ANTHROPIC_API_KEY` | `TARA_ANTHROPIC_MODEL` |
| Gemini | `GEMINI_API_KEY` | `TARA_GEMINI_MODEL` |
| Grok | `XAI_API_KEY` | `TARA_XAI_MODEL` |

Keep provider keys in the backend environment. `GET /v1/tara/providers` reports the available providers, dictation, and study-pack capabilities. OpenAI powers the hosted pilot's chat, dictation, and study packs. The local Mac session handles chat and dictation with Apple frameworks. Chat history is stored on the device and replies are read with device voices.

### Hosted internal preview

The hosting configuration targets a separate adult-only internal pilot. The [Gemini Developer API terms](https://ai.google.dev/gemini-api/terms) restrict use in apps directed at or likely to be used by people under 18. The hosted pilot enables OpenAI only and rejects online Tara requests from accounts under 18. Distribute this pilot to adult testers. The student revision workflow can still use locally made cards and planning.

1. Deploy `backend/Dockerfile` with private MySQL and managed public HTTPS for the API. For the [Railway infrastructure configuration](../.railway/railway.ts), link a dedicated preview project to this repository, install the authoring SDK with `npm install --prefix .railway --no-package-lock`, and review `railway config plan` in that project before applying it. The config uses this repository's `backend` directory and keeps MySQL private. Set the shared `JWT_ACCESS_SECRET` and `OPENAI_API_KEY` in the hosting environment, with `NODE_ENV=production` and `TARA_ADULT_PREVIEW=1` if deploying manually. Use a unique JWT signing secret for staging. The container listens on `PORT` supplied by the host, or `APP_PORT` when explicitly set.
2. Run `npm run db:migrate` before the server starts. Railway runs it in a pre-deploy container with access to private MySQL. Route public HTTPS to the API container, with health checks on `/v1/health`. The backend can use Poppler inside the Docker image to read the text of PDFs.
3. From the repository root, run `node backend/scripts/verify-tara-preview.mjs https://YOUR-HOST/v1`. Set the same URL as the public `EXPO_PUBLIC_API_URL` in the [EAS preview environment](https://docs.expo.dev/eas/environment-variables/usage/). EAS injects the URL into the installable app bundle. Keep model keys and database credentials out of EAS public variables.
4. On an installed preview, turn off Wi-Fi and sign in using an adult test account. Send Tara a synthetic study question and dictate a short test sentence. Generate cards from a small synthetic timetable PDF and a study recording, then verify the displayed source and saved deck. Also check that an under-18 test account cannot submit an online Tara request.

Run `npm run test:tara-preview` in the backend to exercise local HTTP routes with mock provider responses. Run the installed-device check against the deployed service before distributing the build.
