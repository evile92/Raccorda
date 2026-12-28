# Raccorda — Editorial Cinematic Taste Evaluator

Analyze your **Letterboxd**, **IMDb**, or **Google Takeout** export locally in the browser to generate an objective **Cinematic Taste Profile**, then check any movie via TMDB and Gemini to see whether it fits your taste—complete with a compatibility score, concrete matches, dealbreakers, and history comparisons.

## Key Features
- **100% Local Parsing:** `.zip`, `.csv`, and `.json` exports are unpacked and parsed in the browser using `jszip` and `papaparse`. Raw export files never leave your device.
- **Multi-Source Auto-Detection:** Supports Letterboxd (`.zip`/`.csv`), IMDb (`.csv`, 1–10 auto-normalized to 0.5–5.0, movies prioritized over TV series), and Google Takeout (`.json` media history & binary Thumbs Up/Down).
- **Security Guards:** Enforces a strict 5 MB total file limit, whitelists expected Letterboxd CSV files, and applies a 20 MB streaming uncompressed size limit against zip bombs.
- **Anti-Sycophancy Movie Evaluation:** Actively checks for tonal clashes, pacing issues, and dealbreakers tied to your lowest-rated films.
- **Bilingual (EN / AR) & Zero-Flash Theme:** Instant LTR/RTL toggle with strict BiDi isolation, Western Arabic numerals (`0-9`), and automatic system dark/light theme detection without initial flash.

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your API keys:
   ```bash
   cp .env.example .env.local
   ```
   - `TMDB_API_KEY`: TMDB v3 API key or v4 Read Access Token (from https://www.themoviedb.org/settings/api)
   - `GEMINI_API_KEY`: Google Gemini API key (from https://aistudio.google.com/apikey)
   - `GEMINI_MODEL` (optional): Defaults to `gemini-3.1-flash-lite`
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Deploy to Cloudflare Workers via GitHub

1. Push this repository to GitHub (make sure `.env.local` is never committed — it is already in `.gitignore`).
2. In the **Cloudflare Dashboard**, go to **Workers & Pages → Create → Import a repository** and connect your GitHub repo.
3. Configure the build settings:
   - **Build command:** `npm run cf:build`
   - **Deploy command:** `npx wrangler deploy`
4. Add your **Environment Variables / Secrets** under **Settings → Variables and Secrets**:
   - `TMDB_API_KEY` *(Secret)*
   - `GEMINI_API_KEY` *(Secret)*
   - `GEMINI_MODEL` *(optional Text, e.g. `gemini-3.1-flash-lite`)*
5. Click **Save and Deploy**. Every future push to your main branch will automatically build and deploy to Cloudflare Workers.

### Local Cloudflare Build & Preview
```bash
npm run cf:build
npm run cf:preview
```
