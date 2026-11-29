# Gicowd Home

Static home portal for Gicowd, including the first playable module: Chess Daily Puzzle.

## Included

- Home page with links to Gicowd Tools and Chess.
- `/chess/puzzle/`: 365 daily mate-in-one puzzles.
- Local chess legality/checkmate engine; no Lichess, Chess.com, or runtime API calls.
- Browser-local progress and streak tracking.
- Original synthetic puzzle dataset dedicated under CC0 1.0 Universal.

## Publish with GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch `main` and folder `/ (root)`, then Save.
4. GitHub will publish this project at `https://misterkvadrat.github.io/gicowd-home/`.

The custom domain `gicowd.cyou` is intentionally not configured here. It currently has a separate VPS/mail setup; do not add a CNAME or change DNS as part of this deployment.

## Routes

- `/gicowd-home/` — Gicowd home (GitHub Pages project URL)
- `/gicowd-home/chess/` — Chess redirect
- `/gicowd-home/chess/puzzle/` — Daily Puzzle

When the root domain is intentionally moved to GitHub Pages later, the same relative routes work as `/`, `/chess/`, and `/chess/puzzle/`.

## Puzzle data

`chess/data/puzzles-365.json` contains 365 original synthetic endgame positions. Each is mate in one with exactly one legal mating move in the generated position. The positions are deliberately approachable and are not extracted from real games.

## Local testing

```bash
python -m http.server 8000
```

Open `http://localhost:8000/` and `http://localhost:8000/chess/puzzle/`.
