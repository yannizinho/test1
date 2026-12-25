/* Fictional holdings and history. Saved on this device only, apart from market data. */
'use strict';
const Store = (() => {
  const KEY = 'demo-wallet.state.v1'; // independent of the app name, so rebranding keeps your data
  const HOUR = 36e5;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const round = n => Math.round((Number(n) || 0) * 1e8) / 1e8;

  function sample() {
    const t = Date.now();
    return {
      holdings: { BTC: 0.185, ETH: 2.4, SOL: 18.5, XRP: 1250, DOGE: 4200, USDC: 640 },
      watch: ['BTC', 'ETH', 'SOL', 'LINK'],
      tx: [
        { id: uid(), type: 'receive', sym: 'SOL', amount: 6.5, date: t - 5 * HOUR, status: 'completed', address: 'Mira', note: 'Guild payout' },
        { id: uid(), type: 'exchange', sym: 'USDC', amount: 300, toSym: 'ETH', toAmount: 0.1, date: t - 29 * HOUR, status: 'completed' },
        { id: uid(), type: 'send', sym: 'DOGE', amount: 350, fee: 0.2, date: t - 76 * HOUR, status: 'completed', address: 'Corner Tavern', note: 'Dinner tab' },
        { id: uid(), type: 'receive', sym: 'BTC', amount: 0.05, date: t - 210 * HOUR, status: 'completed', address: 'Vault heist share' }
      ],
      hide: false, hideZero: false, seed: uid()
    };
  }
  const empty = () => ({ holdings: {}, watch: [], tx: [], hide: false, hideZero: false, seed: uid() });

  function cleanTx(x) {
    if (!x || !COIN[x.sym] || !['send', 'receive', 'exchange'].includes(x.type)) return null;
    const pos = v => (Number.isFinite(+v) && +v > 0 ? round(v) : 0);
    const out = {
      id: String(x.id || uid()), type: x.type, sym: x.sym, amount: pos(x.amount),
      date: Number.isFinite(+x.date) ? +x.date : Date.now(),
      status: ['completed', 'pending', 'failed'].includes(x.status) ? x.status : 'completed',
      address: String(x.address || '').slice(0, 120), note: String(x.note || '').slice(0, 200), fee: pos(x.fee)
    };
    if (Number.isFinite(+x.usd) && +x.usd > 0) out.usd = +x.usd;
    if (+x.settleAt) out.settleAt = +x.settleAt;
    if (x.type === 'exchange') {
      if (!COIN[x.toSym]) return null;
      out.toSym = x.toSym; out.toAmount = pos(x.toAmount);
    }
    return out;
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (!s || typeof s !== 'object') return sample();
      const holdings = {};
      for (const c of COINS) { const v = +(s.holdings || {})[c.sym]; if (v > 0 && Number.isFinite(v)) holdings[c.sym] = v; }
      return {
        holdings, watch: (s.watch || []).filter(k => COIN[k]), tx: (s.tx || []).map(cleanTx).filter(Boolean),
        hide: !!s.hide, hideZero: !!s.hideZero, seed: String(s.seed || uid())
      };
    } catch (e) { return sample(); }
  }

  const api = {
    s: load(), uid, round, saveFailed: false,
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(api.s)); api.saveFailed = false; }
      catch (e) { api.saveFailed = true; }
      return !api.saveFailed;
    },
    bal: sym => api.s.holdings[sym] || 0,
    setBal(sym, v) { v = round(v); if (v > 0) api.s.holdings[sym] = v; else delete api.s.holdings[sym]; },
    addBal(sym, d) { api.setBal(sym, api.bal(sym) + d); },
    // Applies a transaction to balances. sign -1 undoes it.
    apply(t, sign = 1) {
      if (t.status === 'failed') return;
      if (t.type === 'receive') api.addBal(t.sym, sign * t.amount);
      else api.addBal(t.sym, -sign * (t.amount + (t.fee || 0)));
      if (t.type === 'exchange') api.addBal(t.toSym, sign * t.toAmount);
    },
    putTx(t) {
      t = cleanTx(t); if (!t) return null;
      const i = api.s.tx.findIndex(x => x.id === t.id);
      if (i < 0) api.s.tx.push(t); else api.s.tx[i] = t;
      return t;
    },
    delTx(id) { api.s.tx = api.s.tx.filter(t => t.id !== id); },
    sorted: () => api.s.tx.slice().sort((a, b) => b.date - a.date),
    settle() { // simulated confirmations
      let changed = false; const now = Date.now();
      for (const t of api.s.tx) if (t.status === 'pending' && t.settleAt && t.settleAt <= now) { t.status = 'completed'; delete t.settleAt; changed = true; }
      if (changed) api.save();
      return changed;
    },
    reset(kind) { api.s = kind === 'empty' ? empty() : sample(); return api.save(); }
  };
  if (!localStorage.getItem(KEY)) api.save();
  return api;
})();
