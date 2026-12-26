# ThemeSet

ThemeSet previews Ant Design components with a Dark Mode switch and theme preset buttons (Current theme, Theme 1–8).

## Sub-features

- `theme-dark` toggles dark mode.
- `theme-preset` applies Theme 1–8.
- `theme-anchors` jumps to Color, Message, Notification, Button, Step, Typography, Timeline.

## How to get to it (user POV)

- Log in, then sidebar → ThemeSet.

## Driving it with verify.mjs

Preconditions: logged in.

- **Dark mode.** Run `node .cursor/skills/verify-reactplayground/scripts/verify.mjs drive theme-set`. It clicks switch `Dark Mode Light Mode`; `aria-checked` flips (false → true).
- **Preset.** It clicks `Theme 3`.
- **Proof.** `/tmp/verify-reactPlayGround-evidence/theme-set/`.

## Gotchas

- The page nests two `main.ant-layout-content`; use `.first()`.
