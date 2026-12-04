// 30-Day Movers frontend: fetches /api/movers, renders a sortable,
// searchable gainers/losers table. No API key ever touches this code —
// live data is fetched server-side by server.js.
(async () => {
  const banner = document.getElementById('banner');
  const meta = document.getElementById('meta');
  const rowsEl = document.getElementById('rows');
  const emptyEl = document.getElementById('empty');
  const searchEl = document.getElementById('search');
  const endpointsEl = document.getElementById('endpoints');

  let coins = [];
  let view = 'all';
  let sortKey = 'percent_change_30d';
  let sortDir = -1; // 30d movers first: biggest change first

  const fmtMoney = (n) => {
    if (n === null || n === undefined) return '—';
    if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (n >= 1) return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 2 });
    return '$' + n.toPrecision(3);
  };
  const fmtPct = (n) => (n === null || n === undefined ? '—' : (n > 0 ? '+' : '') + n.toFixed(2) + '%');
  const pctClass = (n) => (n === null ? '' : n >= 0 ? 'up' : 'down');

  function visibleCoins() {
    const q = searchEl.value.trim().toLowerCase();
    let list = coins.filter((c) => {
      if (view === 'gainers' && !(c.percent_change_30d > 0)) return false;
      if (view === 'losers' && !(c.percent_change_30d < 0)) return false;
      if (q && !(c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q))) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === 'string') return sortDir * av.localeCompare(bv);
      return sortDir * ((av ?? -Infinity) - (bv ?? -Infinity));
    });
    return list;
  }

  function render() {
    const list = visibleCoins();
    emptyEl.hidden = list.length > 0;
    rowsEl.innerHTML = list.map((c) => `
      <tr>
        <td>${c.cmc_rank}</td>
        <td><span class="coin-name">${c.name}</span><span class="coin-sym">${c.symbol}</span></td>
        <td class="num">${fmtMoney(c.price)}</td>
        <td class="num ${pctClass(c.percent_change_24h)}">${fmtPct(c.percent_change_24h)}</td>
        <td class="num ${pctClass(c.percent_change_30d)}">${fmtPct(c.percent_change_30d)}</td>
        <td class="num">${fmtMoney(c.volume_24h)}</td>
        <td class="num">${fmtMoney(c.market_cap)}</td>
      </tr>`).join('');
    document.querySelectorAll('th[data-sort]').forEach((th) => {
      th.textContent = th.textContent.replace(/ [▲▼]$/, '');
      if (th.dataset.sort === sortKey) th.textContent += sortDir === 1 ? ' ▲' : ' ▼';
    });
  }

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      view = tab.dataset.view;
      sortKey = 'percent_change_30d';
      sortDir = view === 'losers' ? 1 : -1;
      render();
    });
  });
  searchEl.addEventListener('input', render);
  document.querySelectorAll('th[data-sort]').forEach((th) => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (sortKey === key) sortDir *= -1;
      else { sortKey = key; sortDir = key === 'name' ? 1 : -1; }
      render();
    });
  });

  try {
    const res = await fetch('/api/movers');
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    coins = data.coins || [];
    if (data.mode === 'live') {
      banner.className = 'banner live';
      banner.textContent = 'Live data from the CoinMarketCap API.';
    } else {
      banner.className = 'banner';
      banner.textContent = 'Sample data — illustrative figures bundled with the repo. Add a CoinMarketCap API key (CMC_API_KEY) for live data.';
    }
    const when = data.fetchedAt ? new Date(data.fetchedAt).toLocaleString('en-GB') : 'unknown';
    meta.textContent = `${coins.length} coins · Data as of ${when} · Ranked by market cap in the source response.`;
    endpointsEl.textContent = 'Endpoints used: ' + (data.endpoints || []).join('; ') +
      '. One call returns price, 24h/30d percent change, 24h volume and market cap per coin.';
    render();
  } catch (err) {
    banner.textContent = 'Could not load market data: ' + err.message;
    meta.textContent = '';
  }
})();
