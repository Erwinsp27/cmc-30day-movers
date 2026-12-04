// 30-Day Movers dashboard — tiny Node server, no dependencies.
// Serves the static frontend and a /api/movers JSON endpoint.
//
// LIVE mode:  CMC_API_KEY is set  -> real CoinMarketCap Pro API calls,
//              made server-side only. The key never reaches the browser.
// SAMPLE mode: no key -> bundled sample data, clearly labelled in the UI.
//
// CoinMarketCap endpoint used (verified against the official API docs,
// https://coinmarketcap.com/api/documentation/v1/):
//   GET https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest
//   Header: X-CMC_PRO_API_KEY: <key from CMC_API_KEY env var only>
//   Query:  start=1&limit=100&convert=USD
//   Response fields used: data[].cmc_rank, .name, .symbol,
//   .quote.USD.price, .quote.USD.percent_change_24h,
//   .quote.USD.percent_change_30d, .quote.USD.volume_24h,
//   .quote.USD.market_cap, .last_updated, and status (credits used).

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, 'public');
const SAMPLE_FILE = path.join(__dirname, 'data', 'sample.json');
const LIVE_CACHE_FILE = path.join(__dirname, 'data', 'live-data.json');

const ENDPOINTS_USED = [
  'GET /v1/cryptocurrency/listings/latest (pro-api.coinmarketcap.com)',
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

let liveCache = null; // { fetchedAt, coins }

function loadSample() {
  const raw = JSON.parse(fs.readFileSync(SAMPLE_FILE, 'utf8'));
  return {
    mode: 'sample',
    fetchedAt: raw.generatedAt,
    endpoints: ENDPOINTS_USED,
    note: 'Sample data bundled with the repo. Set CMC_API_KEY to switch to live data.',
    coins: raw.coins,
  };
}

async function loadLive() {
  const key = process.env.CMC_API_KEY;
  if (!key) return null;
  // 60-second in-memory cache so a page refresh does not burn API credits.
  if (liveCache && Date.now() - liveCache.at < 60_000) return liveCache.payload;

  const url =
    'https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest' +
    '?start=1&limit=100&convert=USD';
  const res = await fetch(url, {
    headers: { 'X-CMC_PRO_API_KEY': key, Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`CoinMarketCap API returned HTTP ${res.status}`);
  }
  const body = await res.json();
  const coins = (body.data || []).map((c) => {
    const q = c.quote && c.quote.USD ? c.quote.USD : {};
    return {
      cmc_rank: c.cmc_rank,
      name: c.name,
      symbol: c.symbol,
      price: q.price ?? null,
      percent_change_24h: q.percent_change_24h ?? null,
      percent_change_30d: q.percent_change_30d ?? null,
      volume_24h: q.volume_24h ?? null,
      market_cap: q.market_cap ?? null,
      last_updated: c.last_updated,
    };
  });
  const payload = {
    mode: 'live',
    fetchedAt: new Date().toISOString(),
    endpoints: ENDPOINTS_USED,
    creditsUsed: body.status ? body.status.credit_count : null,
    note: 'Live data from the CoinMarketCap API.',
    coins,
  };
  liveCache = { at: Date.now(), payload };
  // Persist a copy for inspection (mapped fields only, no key material).
  fs.writeFileSync(LIVE_CACHE_FILE, JSON.stringify(payload, null, 2));
  return payload;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/api/movers') {
      let payload;
      if (process.env.CMC_API_KEY) {
        try {
          payload = await loadLive();
        } catch (err) {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: `Live fetch failed: ${err.message}` }));
          return;
        }
      } else {
        payload = loadSample();
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(payload));
      return;
    }

    let filePath = path.join(
      PUBLIC_DIR,
      url.pathname === '/' ? 'index.html' : url.pathname
    );
    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end(`Server error: ${err.message}`);
  }
});

server.listen(PORT, () => {
  const mode = process.env.CMC_API_KEY ? 'LIVE (CoinMarketCap API)' : 'SAMPLE (bundled sample data)';
  console.log(`30-Day Movers running at http://localhost:${PORT} — mode: ${mode}`);
});
