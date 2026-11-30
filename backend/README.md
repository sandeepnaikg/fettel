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

Keep the provider keys in the backend environment. `GET /tara/providers` reports which models are configured. Replies and voice transcription require an authenticated app account aged 16 or older, with lower request limits for under-18s. Run the user birth-date migration before starting the updated backend. Gemini enables PDF, photo and recording study packs. Dictation can use Gemini or OpenAI. Chat history is stored locally per account, and the app reads replies aloud using device voices.
