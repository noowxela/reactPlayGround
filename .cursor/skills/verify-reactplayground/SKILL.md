---
name: verify-reactplayground
description: "Build the reactPlayGround Vite + React + Ant Design SPA, serve it under /reactPlayGround/ on an isolated port, and drive login, FoodLookUp, ThemeSet and logout in a browser. Use after changing reactPlayGround pages, routing or auth, or before opening a PR."
---

# Verify reactPlayGround

reactPlayGround is a Vite + React SPA with Ant Design and react-router, deployed by hand to GitHub Pages at `/reactPlayGround/` (production `base`). Logged-out users are sent to `/login`. The login form needs an Email and a Password but does not check them: any values log in as admin and store `user`/`token` cookies. Admin sees the sidebar Dashboard, FoodLoopUp (`/foodLoopUp`), ThemeSet (`/themeSet`) and Logout. FoodLookUp searches `api/food?q=` (relative), which only works behind the dev proxy to `localhost:3001`; the static build has no food API.

Run from the repo root:

```bash
node .cursor/skills/verify-reactplayground/scripts/verify.mjs launch
node .cursor/skills/verify-reactplayground/scripts/verify.mjs doctor
node .cursor/skills/verify-reactplayground/scripts/verify.mjs drive login
node .cursor/skills/verify-reactplayground/scripts/verify.mjs drive food-lookup
node .cursor/skills/verify-reactplayground/scripts/verify.mjs drive theme-set
node .cursor/skills/verify-reactplayground/scripts/verify.mjs drive logout
node .cursor/skills/verify-reactplayground/scripts/verify.mjs cleanup
```

Playwright: set `PLAYWRIGHT=/abs/path/to/playwright/index.mjs` or run `npm i --no-save playwright`. Do not use the dev server on port 3000 for verification.

## Launch

`launch` runs `npm ci` if needed, `npm run build` (outputs `dist/` plus `dist/404.html` for the Pages SPA fallback), copies `dist/` to `/tmp/verify-reactPlayGround-run/site/reactPlayGround/`, and serves that folder with `scripts/static-server.mjs` on `127.0.0.1:4350` (`VERIFY_PORT`). Unknown paths under `/reactPlayGround/` fall back to `404.html`, like GitHub Pages. Ready means `GET /reactPlayGround/` is 200. Pid and port go to `/tmp/verify-reactPlayGround-run/run.json`. It refuses to start if the port is taken by something else.

## Doctor

`doctor` checks `run.json`, the pid, the port, `GET /reactPlayGround/` = 200, and that `dist/404.html` exists.

## Drive

`drive <feature>` uses a fresh 1280×900 context. The food API is stubbed in the browser (`api/food?q=` returns Apple, Applesauce, Banana filtered by query). Features: `login`, `food-lookup`, `theme-set`, `logout`. Login fields: textbox `Email`, placeholder `Password`, button `Login`.

## Evidence

`/tmp/verify-reactPlayGround-evidence/<feature>/` gets `page.png`, `aria.txt`, `meta.json`. `login` also writes `login-validation/`. Proof goes through the real UI and checks cookies after login and logout.

## Cleanup

`cleanup` stops only the recorded server process group and deletes `/tmp/verify-reactPlayGround-run/`. Evidence stays.

## Helpers

- `scripts/verify.mjs`: launch, doctor, drive, cleanup.
- `scripts/static-server.mjs`: static server with `/reactPlayGround/` SPA fallback.

## Known limits

- Food search results come from a stub; the real `/api/food` backend is not exercised. With the stub, the selected-foods Total shows `NaN` for Carbs because the stubbed rows leave that cell empty; check with the real API before calling it a bug.
