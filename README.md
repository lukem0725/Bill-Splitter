# Bill Splitter

A simple Next.js app for splitting a bill item by item. No login, runs locally, with light and dark themes (Auto follows your system setting).

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000.

## How it works

- **People** – add or rename everyone at the table.
- **Items** – enter each item and price, then tap who shared it (defaults to everyone).
- **Tax & tip** – percentages applied to the subtotal, split in proportion to what each person ordered.
- **Who owes what** – per-person totals. All math is in whole cents, so the shares always add up exactly to the total.

Your bill is saved in the browser's local storage, so a refresh won't lose it. "Start over" clears it.
