# Logout

Logout in the sidebar clears the session cookies and returns to `/login`. Protected pages then redirect to `/login`.

## Sub-features

- `logout-click` returns to `/login` and clears cookies.
- `logout-protect` redirects `/dashboard` to `/login` after logout.

## How to get to it (user POV)

- Sidebar → Logout.

## Driving it with verify.mjs

Preconditions: logged in.

- **Logout.** Run `node .cursor/skills/verify-reactplayground/scripts/verify.mjs drive logout`. It clicks `Logout`; URL becomes `/login` and no `user` cookie remains.
- **Protect.** It opens `/dashboard` directly; URL ends at `/login`.
- **Proof.** `/tmp/verify-reactPlayGround-evidence/logout/`.

## Gotchas

- Direct `/dashboard` loads need the SPA fallback (`404.html`); a plain static server returns 404.
