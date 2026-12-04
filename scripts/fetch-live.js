// One-off evidence fetch: performs ONE real CoinMarketCap API call and
// saves a redacted excerpt as evidence. The API key is read ONLY from the
// CMC_API_KEY environment variable and is NEVER written to any file,
// printed, or logged. Run:  CMC_API_KEY=... npm run fetch
//
// Endpoint (verified against the official API docs,
// https://coinmarketcap.com/api/documentation/v1/):
//   GET https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest
//   Header: X-CMC_PRO_API_KEY
//   Query:  start=1&limit=5&convert=USD

const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const key = process.env.CMC_API_KEY;
  if (!key) {
    console.error('CMC_API_KEY is not set. Refusing to call the API without a key.');
    process.exit(1);
  }
  const url =
    'https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest' +
    '?start=1&limit=5&convert=USD';
  const res = await fetch(url, {
    headers: { 'X-CMC_PRO_API_KEY': key, Accept: 'application/json' },
  });
  const body = await res.json();
  if (!res.ok) {
    console.error(`API error: HTTP ${res.status} — ${body.status?.error_message || 'unknown'}`);
    process.exit(1);
  }
  // Redacted excerpt: status metadata + first coin's mapped fields only.
  // No key material, no request headers, no full payload.
  const excerpt = {
    endpoint: 'GET /v1/cryptocurrency/listings/latest',
    params: { start: 1, limit: 5, convert: 'USD' },
    httpStatus: res.status,
    status: body.status,
    sampleCoin: body.data && body.data[0]
      ? {
          name: body.data[0].name,
          symbol: body.data[0].symbol,
          cmc_rank: body.data[0].cmc_rank,
          price_usd: body.data[0].quote.USD.price,
          percent_change_30d: body.data[0].quote.USD.percent_change_30d,
        }
      : null,
    fetchedAt: new Date().toISOString(),
  };
  const outPath = path.join(__dirname, '..', 'evidence', 'evidence-excerpt.json');
  fs.writeFileSync(outPath, JSON.stringify(excerpt, null, 2));
  console.log(`Saved redacted evidence excerpt to ${outPath}`);
  console.log(`Coins returned: ${(body.data || []).length}; credits used: ${body.status?.credit_count}`);
}

main().catch((err) => {
  console.error(`Fetch failed: ${err.message}`);
  process.exit(1);
});
