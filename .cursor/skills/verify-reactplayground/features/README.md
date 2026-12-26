# reactPlayGround verification map

## Baseline preconditions

- `launch` serves the production build at `http://127.0.0.1:4350/reactPlayGround/`; `doctor` passes.
- Fresh browser context per drive, 1280×900, logged out.

## Features

- [Login](./login.md): redirect to login, validation, login, session survives reload.
- [FoodLookUp](./food-lookup.md): search foods and add one to Selected foods.
- [ThemeSet](./theme-set.md): dark mode switch and theme buttons.
- [Logout](./logout.md): logout clears cookies and protects dashboard.
