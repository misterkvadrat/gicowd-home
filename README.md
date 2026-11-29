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
4. In the Pages custom-domain field, enter `gicowd.cyou` and save.
5. At the domain DNS provider, point the apex domain to GitHub Pages using the A records listed in GitHub's current documentation. Keep any existing MX and mail-related TXT records.
6. Wait for DNS verification and then enable **Enforce HTTPS** in Pages.

The repository includes a `CNAME` file for `gicowd.cyou`. DNS is managed separately at the domain provider; no VPS or mail-server settings are changed by this repository.

GitHub Pages project URL (useful for testing before DNS propagates): `https://misterkvadrat.github.io/gicowd-home/`.

## Routes

- `/` — Gicowd home
- `/chess/` — Chess hub
- `/chess/puzzle/` — Daily Puzzle
- `/chess/tv/` — Lichess TV embed

## Puzzle data

`chess/data/puzzles-365.json` contains 365 original synthetic endgame positions. Each is mate in one with exactly one legal mating move in the generated position. The positions are deliberately approachable and are not extracted from real games.

## Lichess TV

The TV page embeds the official Lichess TV frame. It supports Top Rated, Bullet, Blitz, Rapid and Classical channels. The iframe loads directly from `lichess.org`; Gicowd does not call the Lichess API. If the embed is unavailable, the page provides a direct link to Lichess.

## Local testing

```bash
python -m http.server 8000
```

Open `http://localhost:8000/`, `http://localhost:8000/chess/`, `http://localhost:8000/chess/puzzle/` and `http://localhost:8000/chess/tv/`.
