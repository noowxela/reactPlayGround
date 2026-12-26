# FoodLookUp

FoodLookUp searches foods and lets the user add results to a 「Selected foods」 table with totals.

## Sub-features

- `food-search` lists matching foods for a query.
- `food-select` adds a clicked result to Selected foods and updates totals.
- `food-remove` removes a selected food (not driven yet).

## How to get to it (user POV)

- Log in, then sidebar → FoodLoopUp.

## Driving it with verify.mjs

Preconditions: logged in (the drive logs in first); food API stubbed.

- **Search.** Run `node .cursor/skills/verify-reactplayground/scripts/verify.mjs drive food-lookup`. It opens FoodLoopUp and types `apple` in `Search foods...`. Results include `Apple` and `Applesauce`.
- **Select.** It clicks the `Apple` row; the Selected foods table contains `Apple`.
- **Proof.** `/tmp/verify-reactPlayGround-evidence/food-lookup/`.

## Gotchas

- Without the stub or a real `/api/food` backend, searches return nothing.
