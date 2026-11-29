# Gicowd Home

Static home portal for Gicowd, with a lightweight Chess section.

## Included

- Home page with links to Gicowd Tools, Chess and Buy me a coffee.
- `/chess/` — Chess hub.
- `/chess/puzzle/` — 365 casual mate-in-one puzzles.
- `/chess/tv/` — official Lichess TV iframe (the only Lichess integration).
- Local chess legality/checkmate engine; no Lichess API, Chess.com API, accounts or runtime API calls.
- Browser-local puzzle progress and streak tracking.
- Original synthetic puzzle dataset dedicated under CC0 1.0 Universal.

## Publish with GitHub Pages

1. Open **Settings → Pages** in this repository.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch `main` and folder `/ (root)`, then Save.
4. GitHub will publish this project at `https://misterkvadrat.github.io/gicowd-home/`.

The custom domain `gicowd.cyou` is intentionally not configured here. It has existing VPS/mail infrastructure. Do not add a CNAME or change DNS as part of this deployment. The project URL above can be tested independently first.

## Routes

- `/gicowd-home/` — Gicowd home (GitHub Pages project URL)
- `/gicowd-home/chess/` — Chess hub
- `/gicowd-home/chess/puzzle/` — Daily Puzzle
- `/gicowd-home/chess/tv/` — Lichess TV embed

When the root domain is intentionally moved to GitHub Pages later, the same relative routes work as `/`, `/chess/`, `/chess/puzzle/` and `/chess/tv/`.

## Puzzle data

`chess/data/puzzles-365.json` contains 365 original synthetic endgame positions. Each is mate in one with exactly one legal mating move in the generated position. The positions are deliberately approachable and are not extracted from real games.

## Lichess TV

The TV page embeds the official Lichess TV frame. It supports Top Rated, Bullet, Blitz, Rapid and Classical channels. The iframe loads directly from `lichess.org`; Gicowd does not call the Lichess API. If the embed is unavailable, the page provides a direct link to Lichess.

## Local testing

```bash
python -m http.server 8000
```

Open `http://localhost:8000/`, `http://localhost:8000/chess/`, `http://localhost:8000/chess/puzzle/` and `http://localhost:8000/chess/tv/`.
