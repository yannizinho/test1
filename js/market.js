/* Live market data from CoinGecko's public API, cached for offline use.
   Never touches the fictional holdings in store.js. */
'use strict';
const Market = (() => {
  const API = 'https://api.coingecko.com/api/v3', KEY = 'demo-wallet.market.v1', HKEY = 'demo-wallet.history.';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full: prices stay in memory */ } };
  const saved = read(KEY) || {};
  const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const mem = {}, inflight = {};
  let queue = Promise.resolve(), blockedUntil = 0, running = null;

  async function get(path) {
    if (Date.now() < blockedUntil) throw new Error('rate');
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 12000);
    try {
      const r = await fetch(API + path, { signal: ctl.signal });
      if (r.status === 429) { blockedUntil = Date.now() + 60000; throw new Error('rate'); }
      if (!r.ok) throw new Error('http ' + r.status);
      return await r.json();
    } finally { clearTimeout(timer); }
  }

  const M = {
    ts: saved.ts || 0, coins: saved.coins || {}, status: saved.ts ? 'saved' : 'loading',
    price: s => (M.coins[s] ? M.coins[s].price : null),
    info: s => M.coins[s] || null,
    refresh() {
      if (running) return running;
      running = (async () => {
        try {
          const rows = await get('/coins/markets?vs_currency=usd&sparkline=true&price_change_percentage=24h,7d&per_page=100&ids=' + COINS.map(c => c.id).join(','));
          const byId = Object.fromEntries(COINS.map(c => [c.id, c.sym]));
          let n = 0;
          for (const r of rows) {
            const sym = byId[r.id]; if (!sym || !(r.current_price > 0)) continue; n++;
            M.coins[sym] = {
              price: r.current_price, d1: num(r.price_change_percentage_24h), d7: num(r.price_change_percentage_7d_in_currency),
              cap: num(r.market_cap), vol: num(r.total_volume), hi: num(r.high_24h), lo: num(r.low_24h), rank: num(r.market_cap_rank),
              supply: num(r.circulating_supply), ath: num(r.ath),
              spark: ((r.sparkline_in_7d || {}).price || []).filter(v => v > 0).map(v => +v.toPrecision(6))
            };
          }
          if (!n) throw new Error('empty');
          M.ts = Date.now(); M.status = 'live'; write(KEY, { ts: M.ts, coins: M.coins });
        } catch (e) { M.status = M.ts ? (navigator.onLine ? 'saved' : 'offline') : 'none'; }
        running = null;
      })();
      return running;
    },
    // Daily prices for one year. Requests run one at a time to stay inside the free limit.
    year(sym) {
      const c = mem[sym] || (mem[sym] = read(HKEY + sym));
      if (c && Date.now() - c.ts < 12 * 36e5) return Promise.resolve(c);
      if (inflight[sym]) return inflight[sym];
      const job = queue.then(() => get('/coins/' + COIN[sym].id + '/market_chart?vs_currency=usd&days=365&interval=daily'));
      queue = job.then(() => new Promise(r => setTimeout(r, 350)), () => {});
      return (inflight[sym] = job.then(j => {
        const v = { ts: Date.now(), p: (j.prices || []).filter(p => p[1] > 0).map(p => [p[0], +p[1].toPrecision(6)]) };
        if (v.p.length < 2) throw new Error('empty');
        mem[sym] = v; write(HKEY + sym, v); return v;
      }).catch(e => { if (c) return c; throw e; }).finally(() => { delete inflight[sym]; }));
    },
    // Series of [time, price] for a range, ending at the latest price.
    async series(sym, range) {
      const m = M.coins[sym]; if (!m) throw new Error('none');
      const end = [M.ts, m.price];
      if (range === '1D' || range === '1W') {
        const sp = range === '1D' ? m.spark.slice(-24) : m.spark;
        if (sp.length < 2) throw new Error('none');
        return sp.map((v, i) => [M.ts - (sp.length - i) * 36e5, v]).concat([end]);
      }
      const y = await M.year(sym);
      return y.p.slice(range === '1M' ? -30 : 0).filter(p => p[0] < M.ts).concat([end]);
    }
  };
  return M;
})();
