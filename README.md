# 30-Day Movers — crypto screener on the CoinMarketCap API

**Build with CMC: API Hackathon, Round 2 · Track: Data and Visualisation**

A 30-day crypto movers dashboard: top gainers and losers by 30-day percent
change, with price, 24h % change, 24h volume, and market cap — plus search and
sortable columns, in a clean mobile-friendly feed-style UI.

## Endpoints used (explicit)

Verified against the official CoinMarketCap API documentation
(https://coinmarketcap.com/api/documentation/v1/):

| Endpoint | Used for |
|---|---|
| `GET https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest` | Ranked coin list: price, `percent_change_24h`, `percent_change_30d`, `volume_24h`, `market_cap` (all under `quote.USD`), plus `cmc_rank`, `name`, `symbol`, `last_updated` |

Request details: header `X-CMC_PRO_API_KEY`, query `start=1&limit=100&convert=USD`.
The key is read **only** from the `CMC_API_KEY` environment variable, server-side
only. It is never hardcoded, logged, printed, or sent to the browser.

## How to run

No dependencies — Node.js 18+ only. No `npm install` needed.

```bash
# Sample mode (bundled illustrative data, clearly labelled in the UI):
npm start
# → http://localhost:3000

# Live mode (real CoinMarketCap data):
CMC_API_KEY=your-key-here npm start
```

Optional: run one real API call and save a redacted evidence excerpt
(key masked — only status metadata and one coin's mapped fields):

```bash
CMC_API_KEY=your-key-here npm run fetch
# → evidence/evidence-excerpt.json
```

## Sample vs live mode

- **No key** → the UI serves `data/sample.json` and shows a banner:
  “Sample data — illustrative figures… Add a CoinMarketCap API key for live data.”
- **Key present** → the server calls the CoinMarketCap API server-side, caches
  for 60 seconds, and the UI shows “Live data” plus the fetch timestamp and
  the endpoint names used.

## Project layout

```
server.js            # dependency-free Node server + /api/movers endpoint
public/              # static frontend (index.html, styles.css, app.js)
data/sample.json     # bundled sample data (labelled, illustrative figures)
scripts/fetch-live.js# one-off live evidence fetch (key via env var only)
evidence/            # redacted evidence excerpt (created by npm run fetch)
```

## Submission checklist (remaining steps — Erwin's, not done here)

- [ ] Create a free CoinMarketCap API account and get an API key (own account).
- [ ] Register for the hackathon on DoraHacks with the same email as the CMC account.
- [ ] Run in live mode with the key, verify the dashboard shows live data, and
      capture a screen recording of it running.
- [ ] Submit the public GitHub repo + demo link on DoraHacks (one track:
      Data and Visualisation), naming the endpoint used explicitly.
- [ ] Post on X with the DoraHacks submission link, demo, and hashtag
      `#BuildwithCMC`, then paste the post URL into the submission form.
- [ ] Never commit an API key to the public repo (see `.gitignore`).

Submissions close **9 December 2026, 23:59 UTC**. Judging 10–25 December;
results 30 December. Prizes cannot be exchanged for cash (API access / swag).

## Notes

- Market data is shown for information only — not financial advice.
- This project is not affiliated with CoinMarketCap.
- License: MIT.
