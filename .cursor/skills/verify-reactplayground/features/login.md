# Login

Logged-out visitors are redirected to `/login`. Submitting empty fields shows validation errors. Any Email and Password logs in as admin and opens `/dashboard`.

## Sub-features

- `login-redirect` sends `/` to `/login` when logged out.
- `login-validation` shows 「Please input your email!」 on empty submit.
- `login-success` opens `/dashboard` with the admin sidebar.
- `login-persist` keeps the session after reload (cookie).

## How to get to it (user POV)

- Open the site root.

## Driving it with verify.mjs

Preconditions: server healthy, logged out.

- **Redirect.** Run `node .cursor/skills/verify-reactplayground/scripts/verify.mjs drive login`. `/` lands on `/login` with heading `Log into your Dashboard account`.
- **Validation.** It clicks `Login` empty; `Please input your email!` appears (`login-validation/`).
- **Login.** It fills Email and Password and clicks `Login`; URL becomes `/dashboard`, sidebar link `FoodLoopUp` is visible, cookie `user` exists.
- **Reload.** It reloads; still on `/dashboard`.
- **Proof.** `/tmp/verify-reactPlayGround-evidence/login/`.

## Gotchas

- The Password field's accessible name is not `Password`; use `getByPlaceholder('Password')`.
