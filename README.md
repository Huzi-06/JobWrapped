# JobWrapped

**Your applications. Your heartbreaks. Your employment arc.**

JobWrapped is a mobile-first, browser-only job hunt recap. **Phases 1–3 are implemented:** a visual story player, pure TypeScript analytics, and local EML/MBOX import. The one-click demo uses fictional application timelines. Imported recruitment messages are classified and matched into applications that you can correct before generating a Wrapped. Gmail access is not available yet.

## Run locally

```bash
npm install --legacy-peer-deps
npm run dev
```

Open the local URL printed by Vite. Choose **Try a Demo**, or **Reveal My Wrapped → Import Emails**. The peer resolution flag works around an npm 10 resolver crash seen during setup.

## Import your emails

Choose one or more `.eml` files, an `.mbox` file, or both. Google Takeout can export Gmail as MBOX: select **Mail** in Takeout, download the archive, extract it on your computer, then choose the `.mbox` file in JobWrapped. Many desktop email clients can save individual messages as EML. Select a date range and humor mode before importing.

The app reads files in a Web Worker using chunks for MBOX, classifies likely recruitment messages, and matches events into applications. Review the detected company, role, event type, and uncertain matches. You can split or merge applications, remove events, exclude an application or company, confirm an accepted offer, and omit selected statistic chapters from your story. Email-based detection can miss applications, and an email timestamp may differ from the date you actually submitted an application. See [statistics definitions](docs/statistics.md).

Limits: 250 MB total per import, 5 MB per EML, 2 MB per MBOX message, and 50,000 messages. Oversized messages are skipped and reported. Larger archives should be divided into smaller exports. No raw email bodies are saved after processing.

## Checks

```bash
npm run typecheck
npm test
npm run build
npx playwright test
```

Playwright uses local Google Chrome. Change `executablePath` in `playwright.config.ts` if Chrome is installed elsewhere.

## Architecture

- `src/types.ts`: structured application, event, statistics, and story contracts.
- `src/data/demoApplications.ts`: deterministic fictional application timelines.
- `src/engine/analytics.ts`: timezone-aware statistics from structured applications.
- `src/engine/personalization.ts`: deterministic relationship status, personality, aura, love language, toxic trait, and achievements.
- `src/engine/story.ts`: data-dependent story chapter selection and slide palettes.
- `src/data/captions.ts`: humor-mode copy.
- `src/data/demo.ts`: builds the demo session from the engines.
- `src/engine/email/`: MIME preprocessing, deterministic classification, extraction, and application matching.
- `src/workers/import.worker.ts`: incremental local import, deduplication, progress, and safeguards.
- `src/components/review/Review.tsx`: correction screen.
- `src/engine/session.ts`: turns reviewed applications into a Wrapped session.
- `src/App.tsx`: landing, setup, processing, story player, slide art, and sharing UI.
- `src/styles.css` and `src/import.css`: design system and responsive compositions.

See [statistics definitions](docs/statistics.md) for calculation rules and limitations. Analytics and personalization are independent of React and covered by unit tests. The demo intentionally uses the previous calendar year, so its year label updates automatically.

## Design system

Electric lime `#D6FA45`, hot pink `#FF91C8`, lavender `#C4A0FF`, tangerine `#FF784F`, electric blue `#4169FF`, yellow `#FFDF37`, ink `#141414`, and off-white `#F8F7F2`. Typography uses system sans and Impact/Arial Black fallbacks; artwork uses local CSS and SVG geometry.

## Roadmap

1. **Phase 1, implemented:** visual prototype, fictional demo, 22 possible story designs, controls, and PNG export.
2. **Phase 2, implemented:** structured demo data, analytics, personalities, achievements, humor variants, and data-dependent stories.
3. **Phase 3, implemented:** local EML/MBOX import, classification, application matching, and corrections.
4. **Phase 4:** optional Gmail read-only integration after OAuth configuration and applicable verification.
5. **Phase 5:** further accessibility, security, performance, and browser polish.

## Deploy

Cloudflare Pages can build with `npm run build` and serve `dist`. No environment variables are needed for the current app. Do not add OAuth secrets to Vite variables. Gmail access is not implemented or verified.

## Privacy

The demo requires no account or permissions. All import processing and calculations run in the browser. This app does not connect to an email account or upload imported files. Structured application events remain in memory until you exit the story or close the tab. Export uses `html-to-image` locally; the share dialog can hide company names and statistics before generating a PNG. Read the [privacy policy](public/privacy.html) for details.
