# JobWrapped

**Your applications. Your heartbreaks. Your employment arc.**

JobWrapped is a mobile-first, browser-only job hunt recap. **Phases 1 and 2 are implemented:** a visual story player and a pure TypeScript analytics and personalization engine. The one-click demo uses fictional structured application timelines. The figures, rankings, captions, relationship status, personality, aura, achievements, and slide selection come from those timelines. Email import, Gmail access, and results review are later phases and are not available yet.

## Run locally

```bash
npm install --legacy-peer-deps
npm run dev
```

Open the local URL printed by Vite, then select **Try a Demo**. The peer resolution flag works around an npm 10 resolver crash seen during setup.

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
- `src/App.tsx`: landing, setup, story player, slide art, and sharing UI.
- `src/styles.css`: design system and responsive compositions.

See [statistics definitions](docs/statistics.md) for calculation rules and limitations. Analytics and personalization are independent of React and covered by unit tests. The demo intentionally uses the previous calendar year, so its year label updates automatically.

## Design system

Electric lime `#D6FA45`, hot pink `#FF91C8`, lavender `#C4A0FF`, tangerine `#FF784F`, electric blue `#4169FF`, yellow `#FFDF37`, ink `#141414`, and off-white `#F8F7F2`. Typography uses system sans and Impact/Arial Black fallbacks; artwork uses local CSS and SVG geometry.

## Roadmap

1. **Phase 1, implemented:** visual prototype, fictional demo, 22 possible story designs, controls, and PNG export.
2. **Phase 2, implemented:** structured demo data, analytics, personalities, achievements, humor variants, and data-dependent stories.
3. **Phase 3:** local EML/MBOX import, classification, application matching, and corrections.
4. **Phase 4:** optional Gmail read-only integration after OAuth configuration and applicable verification.
5. **Phase 5:** further accessibility, security, performance, and browser polish.

## Deploy

Cloudflare Pages can build with `npm run build` and serve `dist`. No environment variables are needed for the current demo. Do not add OAuth secrets to Vite variables. Gmail access is not implemented or verified.

## Privacy

The demo requires no account, permissions, or personal information. All calculations run in the browser. The current app makes no email requests. Export uses `html-to-image` locally, and the share dialog can hide company names and statistics before generating a PNG. Later email features must process data locally and document their exact behavior before release.
