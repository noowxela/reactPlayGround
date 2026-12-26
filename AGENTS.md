# Agent notes

This is a Vite + React SPA. Do not treat it as Create React App (`react-scripts` was removed).

## GitHub Pages

Deployment is **manual**. There is no GitHub Actions workflow and a push to `main` does not publish the site.

- Live URL: https://noowxela.github.io/reactPlayGround
- Publish only when the user asks: `npm run deploy`
- That script builds to `dist/` and pushes it to the `gh-pages` branch
- Do not add auto-deploy CI unless the user asks for it

## Rules

| Rule | Enforced by |
| --- | --- |
| Lint has no errors, Vitest passes, and the production build succeeds. | `.github/workflows/ci.yml` steps `Lint`, `Test`, `Build` |
| The build writes `dist/404.html` so GitHub Pages deep links load the SPA. | `.github/workflows/ci.yml` step `Pages SPA fallback exists` (produced by `githubPagesSpaFallback` in `vite.config.js`) |
| The production base stays `/reactPlayGround/`. | `vite.config.js` (`base` when building or previewing) |
| UI changes are proven by driving the built app with evidence. | `.cursor/skills/verify-reactplayground/SKILL.md` |
| Publishing to GitHub Pages is manual (`npm run deploy`) and only when asked. | judgment call, documented above |
