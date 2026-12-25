/* Screens and simulated actions. Nothing here talks to a blockchain or a real wallet. */
'use strict';
(() => {
  const $ = (q, r = document) => r.querySelector(q);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = () => Store.s, DEMO = '<span class="demo" title="Fictional balances">DEMO</span>';
  const ICON = {
    home: 'M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4v-5H9v5H5a1 1 0 0 1-1-1z', star: 'M12 4l2.4 5 5.6.7-4.1 3.8 1.1 5.5-5-2.8L7 19l1.1-5.5L4 9.7 9.600 9z',
    swap: 'M7 4 3.500 7.500 7 11M3.500 7.500H17M17 13l3.500 3.500L17 20M20.500 16.500H7', list: 'M5 7h14M5 12h14M5 17h9', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.800v4.400M9 14.800v4.400',
    up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', back: 'M15 5l-7 7 7 7', x: 'M6 6l12 12M18 6 6 18', eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z',
    off: 'M4 4l16 16M9.500 5.900A9 9 0 0 1 12 5.500c6 0 9.500 6.500 9.500 6.500a17 17 0 0 1-3 3.700M6 7.500A17 17 0 0 0 2.500 12S6 18.500 12 18.500a9 9 0 0 0 4-.9', plus: 'M12 5v14M5 12h14', chev: 'M8 10l4 4 4-4', ok: 'M6 12.500l4 4 8-9', cloud: 'M12 8v5M12 16.500v.01M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17z'
  };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
  const logo = (s, cls = '') => `<img class="${cls}" src="${COIN[s].logo}" alt="" width="40" height="40">`;

  /* ---------- numbers ---------- */
  const usd = n => {
    if (n == null || !Number.isFinite(n)) return '—';
    const a = Math.abs(n), d = a === 0 || a >= 1 ? 2 : a >= 0.01 ? 4 : 8;
    return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: d });
  };
  const cash = n => (n == null ? '—' : n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }));
  const qty = n => (Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 8 });
  const plain = n => { n = Store.round(n); return n ? n.toFixed(8).replace(/\.?0+$/, '') : ''; };
  const short = n => (n == null ? '—' : n.toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 }));
  const pct = n => (n == null ? '<span class="mute">—</span>' : `<span class="${n >= 0 ? 'up' : 'down'}">${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(2)}%</span>`);
  // Accepts 1.5, 1,5 and 1,234.56, because Portuguese keyboards type a comma.
  const parse = v => {
    v = String(v).replace(/[\s$€]/g, ''); if (!v) return 0;
    const c = v.lastIndexOf(','), d = v.lastIndexOf('.');
    if (c >= 0 && d >= 0) v = c > d ? v.replace(/\./g, '').replace(',', '.') : v.replace(/,/g, '');
    else if (c >= 0) v = v.split(',').length > 2 ? v.replace(/,/g, '') : v.replace(',', '.');
    return /^\d*\.?\d*$/.test(v) && v !== '.' ? Number(v) : NaN;
  };
  const mask = s => (S().hide ? '••••' : s);
  const value = s => { const p = Market.price(s), b = Store.bal(s); return b ? (p == null ? null : p * b) : 0; };
  const held = () => COINS.filter(c => Store.bal(c.sym) > 0);
  const total = () => { const v = held().map(c => value(c.sym)); return v.length && v.every(x => x == null) ? null : v.reduce((a, b) => a + (b || 0), 0); };
  const when = (t, o = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) => new Date(t).toLocaleString('en-GB', o);
  const saveOk = () => { if (!Store.save()) toast('Could not save. Storage on this device is full or blocked.'); };

  let toastT;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

  /* ---------- sheets ---------- */
  const sheets = [];
  function sheet(title, html, demo = true) {
    const el = document.createElement('div'), from = document.activeElement;
    el.className = 'sheet';
    el.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1"><div class="sh"><h2>${esc(title)}</h2>${demo ? DEMO : ''}<button class="ib" data-act="close" aria-label="Close">${ic('x')}</button></div><div class="bd">${html}</div></div>`;
    $('#sheets').append(el); const o = { el, bd: $('.bd', el), from }; sheets.push(o); syncSheets(); $('.panel', el).focus({ preventScroll: true });
    el.addEventListener('click', e => { if (e.target === el) close(); });
    return o;
  }
  function syncSheets() {
    document.body.classList.toggle('lock', sheets.length > 0); $('#app').inert = sheets.length > 0;
    sheets.forEach((s, i) => { s.el.inert = i < sheets.length - 1; });
  }
  function close(all) {
    do {
      const s = sheets.pop(); if (!s) break;
      s.el.classList.add('out'); s.el.inert = true; setTimeout(() => s.el.remove(), 180); syncSheets();
      if (s.from && s.from.isConnected) s.from.focus({ preventScroll: true });
    } while (all && sheets.length);
  }
  function confirmBox(title, text, yes, fn) {
    const s = sheet(title, `<p class="mute">${esc(text)}</p><div class="btns"><button class="btn q" data-act="close">Cancel</button><button class="btn bad" data-yes>${esc(yes)}</button></div>`, false);
    $('[data-yes]', s.el).onclick = () => { close(); fn(); };
  }
  function pickCoin(cur, fn, onlyHeld) {
    const rows = q => COINS.filter(c => (!onlyHeld || Store.bal(c.sym) > 0) && (c.name + c.sym).toLowerCase().includes(q)).map(c =>
      `<button class="row" data-sym="${c.sym}">${logo(c.sym, 'c')}<span class="m"><b>${c.name}</b><span class="mute sm">${c.sym}</span></span><span class="r"><b>${mask(qty(Store.bal(c.sym)))}</b><span class="mute sm">${mask(cash(value(c.sym)))}</span></span>${c.sym === cur ? ic('ok') : ''}</button>`).join('') || '<div class="empty">No matching coins</div>';
    const s = sheet('Choose a coin', `<input class="in" type="search" placeholder="Search coins" aria-label="Search coins" autocomplete="off"><div class="ls">${rows('')}</div>`);
    $('input', s.el).oninput = e => { $('.ls', s.el).innerHTML = rows(e.target.value.trim().toLowerCase()); };
    $('.ls', s.el).onclick = e => { const b = e.target.closest('[data-sym]'); if (b) { close(); fn(b.dataset.sym); } };
  }
  const pickBtn = (s, id) => `<button type="button" class="pick" id="${id}" aria-label="Coin: ${COIN[s].name}">${logo(s)}<span>${s}</span>${ic('chev')}</button>`;

  /* ---------- transaction rows ---------- */
  const TYPE = { send: 'Sent', receive: 'Received', exchange: 'Exchanged' };
  const txUsd = t => (t.usd != null ? t.usd : null);
  const txIcon = t => (t.type === 'exchange' ? `<span class="two">${logo(t.sym)}${logo(t.toSym)}</span>` : logo(t.sym, 'c'));
  function txRow(t) {
    const sub = t.type === 'exchange' ? `${t.sym} to ${t.toSym}` : t.address ? (t.type === 'send' ? 'To ' : 'From ') + esc(t.address) : COIN[t.sym].name;
    const main = t.type === 'exchange' ? `+${qty(t.toAmount)} ${t.toSym}` : `${t.type === 'send' ? '−' : '+'}${qty(t.amount)} ${t.sym}`;
    const st = t.status === 'completed' ? `<span class="mute sm">${when(t.date, { hour: '2-digit', minute: '2-digit' })}</span>` : `<span class="tag ${t.status}">${t.status === 'pending' ? 'Pending' : 'Failed'}</span>`;
    return `<button class="row" data-act="tx" data-id="${esc(t.id)}">${txIcon(t)}<span class="m"><b>${TYPE[t.type]}</b><span class="mute sm">${sub}</span></span><span class="r"><b class="${t.type === 'send' ? '' : 'up'}">${mask(main)}</b>${st}</span></button>`;
  }
  function txGroups(list) {
    let last = '', out = ''; const day = t => new Date(t).toDateString();
    const label = t => (day(t) === day(Date.now()) ? 'Today' : day(t) === day(Date.now() - 864e5) ? 'Yesterday' : when(t, { day: 'numeric', month: 'long', year: 'numeric' }));
    for (const t of list) { if (day(t.date) !== last) { last = day(t.date); out += `<div class="hd"><h2 class="mute sm">${label(t.date)}</h2></div>`; } out += txRow(t); }
    return out;
  }

  /* ---------- screens ---------- */
  let route = 'portfolio', arg = null, range = '1D', aRange = '1D', filter = 'all', wTab = 'watch', query = '', chartRun = 0;
  const ex = { from: 'BTC', to: 'ETH', amt: '' };
  const RANGES = ['1D', '1W', '1M', '1Y'], SPAN = { '1D': 'past 24 hours', '1W': 'past week', '1M': 'past month', '1Y': 'past year' };
  const seg = (items, on, act) => `<div class="seg">${items.map(([k, l]) => `<button data-act="${act}" data-k="${k}" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}">${l}</button>`).join('')}</div>`;
  const acts = s => `<div class="acts"><button data-act="send" data-sym="${s || ''}">${ic('up')}Send</button><button data-act="receive" data-sym="${s || ''}">${ic('down')}Receive</button><button data-act="goex" data-sym="${s || ''}">${ic('swap')}Exchange</button></div>`;
  function priceNote() {
    if (Market.status === 'live' || Market.status === 'loading') return '';
    if (Market.status === 'none') return `<div class="note">${ic('cloud')}<span>Prices need a connection the first time. They will load when you are online.</span></div>`;
    return `<div class="note">${ic('cloud')}<span>${Market.status === 'offline' ? 'Offline. ' : 'Prices could not update. '}Showing prices from ${when(Market.ts)}.</span></div>`;
  }
  function changeLine(a, b, label) {
    const d = b - a, p = a ? d / a * 100 : 0;
    return `<span class="${d >= 0 ? 'up' : 'down'}">${mask((d >= 0 ? '+' : '−') + cash(Math.abs(d)))} (${d >= 0 ? '+' : '−'}${Math.abs(p).toFixed(2)}%)</span> <span class="mute">${label}</span>`;
  }

  const V = {
    portfolio() {
      const t = total(), list = COINS.slice().sort((a, b) => (value(b.sym) || 0) - (value(a.sym) || 0)).filter(c => !S().hideZero || Store.bal(c.sym) > 0);
      const [w, f] = cash(t).split('.');
      const mix = held().map(c => [c, value(c.sym) || 0]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
      return `<div class="home"><section><div class="hero"><div class="lab">Total balance ${DEMO}<button class="ib" data-act="hide" aria-label="${S().hide ? 'Show' : 'Hide'} balances">${ic(S().hide ? 'off' : 'eye')}</button></div>
        <div class="big" id="bal">${S().hide ? '••••••' : w + (f ? `<small>.${f}</small>` : '')}</div><div id="chg" class="sm">&nbsp;</div></div>${priceNote()}
        <div class="chart" id="chart"></div>${seg(RANGES.map(r => [r, r]), range, 'range')}${acts()}</section>
        <section><div class="hd"><h2>Assets</h2><button class="lk" data-act="zero">${S().hideZero ? 'Show all coins' : 'Hide empty'}</button></div>
        ${mix.length > 1 ? `<div class="mix" role="img" aria-label="Portfolio split: ${mix.map(([c, v]) => c.sym + ' ' + Math.round(v / t * 100) + '%').join(', ')}">${mix.map(([c, v]) => `<i style="flex:${v / t};background:${c.color}"></i>`).join('')}</div>` : ''}
        ${list.map(c => { const m = Market.info(c.sym); return `<button class="row" data-act="asset" data-sym="${c.sym}">${logo(c.sym, 'c')}<span class="m"><b>${c.name}</b><span class="sm mute">${usd(Market.price(c.sym))} ${pct(m && m.d1)}</span></span><span class="r"><b>${mask(cash(value(c.sym)))}</b><span class="mute sm">${mask(qty(Store.bal(c.sym)) + ' ' + c.sym)}</span></span></button>`; }).join('') || '<div class="empty"><b>No balances yet</b>Set some in Settings.<button class="btn" data-act="go" data-k="balances">Edit balances</button></div>'}</section></div>`;
    },
    asset() {
      const c = COIN[arg], m = Market.info(arg) || {}, b = Store.bal(arg), txs = Store.sorted().filter(t => t.sym === arg || t.toSym === arg).slice(0, 5);
      const st = [['Market cap', m.cap ? '$' + short(m.cap) : '—'], ['24h volume', m.vol ? '$' + short(m.vol) : '—'], ['24h high', usd(m.hi)], ['24h low', usd(m.lo)], ['7-day change', pct(m.d7)], ['Market rank', m.rank ? '#' + m.rank : '—'], ['Circulating', m.supply ? short(m.supply) + ' ' + arg : '—'], ['All-time high', usd(m.ath)], ['Network', c.network], ['Launched', c.since]];
      return `<div class="home"><section><div class="ahead">${logo(arg)}<div><div class="mute">${c.name} price</div><div class="sm" id="chg">&nbsp;</div></div></div><div class="big" id="bal">${usd(m.price)}</div>${priceNote()}
        <div class="chart" id="chart"></div>${seg(RANGES.map(r => [r, r]), aRange, 'arange')}</section><section>
        <div class="hold"><div><div class="mute sm" style="display:flex;gap:8px;align-items:center;margin-bottom:4px">Your balance ${DEMO}</div><b>${mask(qty(b) + ' ' + arg)}</b><span class="mute">${mask(cash(value(arg)))}</span></div><button class="lk" data-act="editbal" data-sym="${arg}">Edit</button></div>${acts(arg)}
        <div class="hd"><h2>Market</h2></div><div class="stats">${st.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
        <div class="hd"><h2>${arg} activity</h2></div>${txs.map(txRow).join('') || `<div class="empty">No ${arg} transactions yet</div>`}</section></div>`;
    },
    watchlist() {
      return `<div class="narrow">${seg([['watch', 'Watchlist'], ['all', 'All coins']], wTab, 'wtab')}<input class="in" id="q" type="search" placeholder="Search coins" aria-label="Search coins" autocomplete="off" value="${esc(query)}">${priceNote()}<div id="wl">${watchRows()}</div></div>`;
    },
    exchange() {
      return `<div class="narrow"><div class="xbox"><div class="t"><span>You pay</span><button data-act="exmax" class="lk" style="min-height:24px">Max ${mask(qty(Store.bal(ex.from)))}</button></div><div class="l">${pickBtn(ex.from, 'xf')}<input id="xa" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Amount to exchange" value="${esc(ex.amt)}"></div><div class="sub"><span></span><span id="xv"></span></div></div>
        <button class="flip" data-act="flip" aria-label="Swap direction">${ic('swap')}</button>
        <div class="xbox"><div class="t"><span>You get</span><span>${DEMO}</span></div><div class="l">${pickBtn(ex.to, 'xt')}<output id="xo">0</output></div><div class="sub"><span></span><span id="xw"></span></div></div>
        <div class="kv" id="xk"></div><div class="err" id="xe" role="alert"></div><button class="btn" data-act="exreview" id="xr">Review exchange</button>${priceNote()}</div>`;
    },
    activity() {
      const l = Store.sorted().filter(t => filter === 'all' || t.type === filter);
      return `<div class="narrow">${seg([['all', 'All'], ['send', 'Sent'], ['receive', 'Received'], ['exchange', 'Exchanged']], filter, 'filter')}${txGroups(l) || `<div class="empty"><b>Nothing here yet</b>Send, receive or exchange a coin, or add an entry yourself.<button class="btn" data-act="addtx">Add transaction</button></div>`}</div>`;
    },
    settings() {
      return `<div class="narrow"><button class="row" data-act="go" data-k="balances"><span class="m"><b>Edit balances</b><span class="mute sm">Set the fictional amount of each coin</span></span></button>
        <button class="row" data-act="addtx"><span class="m"><b>Add a transaction</b><span class="mute sm">Edit or delete one by tapping it in Activity</span></span></button>
        <label class="chk"><span>Hide balances</span><input type="checkbox" role="switch" data-set="hide" ${S().hide ? 'checked' : ''}></label><label class="chk"><span>Hide coins with no balance</span><input type="checkbox" role="switch" data-set="hideZero" ${S().hideZero ? 'checked' : ''}></label>
        <div class="hd"><h2>Prices</h2><button class="lk" data-act="refresh">Refresh now</button></div><p class="mute sm">${Market.ts ? 'Last updated ' + when(Market.ts) : 'Not loaded yet'}. Market data from CoinGecko.</p>
        <div class="hd"><h2>Demo data</h2></div><button class="btn q" data-act="sample">Restore sample data</button><div style="height:10px"></div><button class="btn bad" data-act="wipe">Clear everything to zero</button>
        <p class="mute sm" style="margin-top:20px">${esc(BRAND.name)} is a fictional wallet for roleplay. It holds no real funds, never asks for keys or recovery phrases, and never sends anything to a blockchain. Your changes are saved only on this device.</p><p class="sm down" id="mf"></p></div>`;
    },
    balances() {
      return `<div class="narrow"><p class="mute sm">Changes save as you type. Real market prices set the dollar value.</p>${COINS.map(c => `<label class="brow">${logo(c.sym)}<span class="m"><b>${c.name}</b><br><span class="mute sm" data-v="${c.sym}">${cash(value(c.sym))}</span></span><input class="in" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="${c.name} balance" data-bal="${c.sym}" value="${plain(Store.bal(c.sym))}"></label>`).join('')}</div>`;
    }
  };
  function watchRows() {
    const q = query.trim().toLowerCase(), l = COINS.filter(c => (wTab === 'all' || S().watch.includes(c.sym)) && (c.name + ' ' + c.sym).toLowerCase().includes(q));
    if (!l.length) return q ? '<div class="empty">No matching coins</div>' : '<div class="empty"><b>Your watchlist is empty</b>Star a coin to follow its price here.<button class="btn" data-act="wtab" data-k="all">Browse coins</button></div>';
    return l.map(c => { const m = Market.info(c.sym) || {}, on = S().watch.includes(c.sym); return `<div class="row"><button class="ib ${on ? 'on' : ''}" data-act="star" data-sym="${c.sym}" aria-pressed="${on}" aria-label="Watch ${c.name}">${ic('star')}</button><button data-act="asset" data-sym="${c.sym}" style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;min-height:46px">${logo(c.sym, 'c')}<span class="m"><b>${c.name}</b><span class="mute sm">${c.sym}</span></span>${Chart.spark(m.spark, (m.d7 || 0) >= 0)}<span class="r"><b>${usd(m.price)}</b><span class="sm">${pct(m.d1)}</span></span></button></div>`; }).join('');
  }

  const TITLES = { portfolio: null, watchlist: 'Watchlist', exchange: 'Exchange', activity: 'Activity', settings: 'Settings', balances: 'Edit balances' };
  const TABS = [['portfolio', 'home', 'Portfolio'], ['watchlist', 'star', 'Watchlist'], ['exchange', 'swap', 'Exchange'], ['activity', 'list', 'Activity']];
  function chrome() {
    const sub = ['asset', 'settings', 'balances'].includes(route), on = route === 'asset' || route === 'balances' || route === 'settings' ? '' : route;
    $('#nav').innerHTML = `<div class="bl"><img src="${esc(BRAND.logo)}" alt="">${esc(BRAND.name)}</div>` + TABS.map(([k, i, l]) => `<button data-act="go" data-k="${k}" class="${k === on ? 'on' : ''}" ${k === on ? 'aria-current="page"' : ''}>${ic(i)}${l}</button>`).join('');
    const right = route === 'asset' ? `<button class="ib ${S().watch.includes(arg) ? 'on' : ''}" data-act="star" data-sym="${arg}" aria-pressed="${S().watch.includes(arg)}" aria-label="Watch ${COIN[arg].name}">${ic('star')}</button>` : route === 'activity' ? `<button class="ib" data-act="addtx" aria-label="Add transaction">${ic('plus')}</button>` : '';
    $('#top').innerHTML = (sub ? `<button class="ib" data-act="back" aria-label="Back" style="margin-left:-10px">${ic('back')}</button>` : `<img class="logo hb" src="${esc(BRAND.logo)}" alt="">`) + `<h1>${route === 'asset' ? COIN[arg].name : esc(TITLES[route] || BRAND.name)}</h1>${DEMO}<span class="sp"></span>${right}${route === 'settings' || route === 'balances' ? '' : `<button class="ib" data-act="go" data-k="settings" aria-label="Settings" style="margin-right:-8px">${ic('gear')}</button>`}`;
    document.documentElement.style.setProperty('--glow', route === 'asset' ? COIN[arg].color : 'var(--primary)');
  }
  function render() {
    chrome(); $('#view').innerHTML = V[route]();
    if (route === 'portfolio' || route === 'asset') drawChart();
    if (route === 'exchange') exUpdate();
    if (route === 'settings') checkManifest();
  }
  const scrolls = {};
  function go() {
    const [r, a] = location.hash.replace(/^#\/?/, '').split('/');
    const next = V[r] ? r : 'portfolio';
    scrolls[route + (arg || '')] = window.scrollY;
    const same = route === next && arg === (a || null);
    route = next; arg = next === 'asset' ? (COIN[a] ? a : 'BTC') : null;
    if (sheets.length) close(true);
    render(); const v = $('#view'); v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter');
    if (!same) window.scrollTo(0, scrolls[route + (arg || '')] && route !== 'asset' ? scrolls[route + (arg || '')] : 0);
  }
  const nav = h => { location.hash = '#/' + h; };

  /* ---------- charts ---------- */
  async function folioSeries(r) { // current holdings valued at past prices
    const cs = held(); if (!cs.length) return null;
    const all = await Promise.all(cs.map(c => Market.series(c.sym, r)));
    const base = all.reduce((a, b) => (b.length < a.length ? b : a)), n = base.length;
    return base.map((p, i) => [p[0], all.reduce((s, x, k) => s + x[x.length - n + i][1] * Store.bal(cs[k].sym), 0)]);
  }
  async function drawChart() {
    const run = ++chartRun, el = $('#chart'), folio = route === 'portfolio', r = folio ? range : aRange;
    if (Market.status === 'loading' || r === '1M' || r === '1Y') el.innerHTML = '<div class="msg">Loading chart</div>';
    let s;
    try { s = folio ? await folioSeries(r) : await Market.series(arg, r); }
    catch (e) {
      if (run === chartRun && Market.status !== 'loading') el.innerHTML = `<div class="msg">${navigator.onLine ? 'This chart is not available right now. Try again in a minute.' : 'This chart has not been saved for offline use yet.'}</div>`;
      return;
    }
    if (run !== chartRun) return;
    if (!s) { el.innerHTML = '<div class="msg">Add a balance to see your chart</div>'; $('#chg').innerHTML = '&nbsp;'; return; }
    const first = s[0][1], last = s[s.length - 1][1], bal = $('#bal').innerHTML;
    const line = (v, l) => { $('#chg').innerHTML = folio ? changeLine(first, v, l) : `${pct(first ? (v - first) / first * 100 : 0)} <span class="mute">${l}</span>`; };
    line(last, SPAN[r]);
    Chart.mount(el, s, folio ? 'color-mix(in srgb, var(--primary) 70%, white)' : COIN[arg].color, p => {
      if (!p) { $('#bal').innerHTML = bal; line(last, SPAN[r]); return; }
      $('#bal').textContent = folio ? mask(cash(p[1])) : usd(p[1]);
      line(p[1], r === '1D' || r === '1W' ? when(p[0]) : when(p[0], { day: 'numeric', month: 'short', year: 'numeric' }));
    });
  }

  /* ---------- send ---------- */
  function openSend(sym) {
    sym = sym || (held()[0] || COINS[0]).sym;
    const f = { sym, to: '', amt: '', note: '', speed: 'normal', usd: false };
    const s = sheet('Send', '');
    const calc = () => {
      const p = Market.price(f.sym), raw = parse(f.amt), a = Store.round(f.usd ? (p ? raw / p : NaN) : raw), fee = Store.round(COIN[f.sym].fee * SPEEDS[f.speed].mult);
      return { p, a, fee, tot: Store.round(a + fee), bal: Store.bal(f.sym) };
    };
    const problem = c => (Number.isNaN(c.a) ? 'Enter a valid amount.' : !(c.a > 0) ? 'Enter an amount to send.' : c.tot > c.bal ? `Not enough ${f.sym}. You need ${qty(c.tot)} including the fee.` : !f.to.trim() ? 'Enter who this is going to.' : '');
    const upd = () => {
      const c = calc(), ok = c.a > 0;
      $('#se', s.el).textContent = Number.isNaN(c.a) || (ok && c.tot > c.bal) ? problem(c) : '';
      $('#sv', s.el).textContent = !ok ? '' : f.usd ? `≈ ${qty(c.a)} ${f.sym}` : `≈ ${cash(c.p == null ? null : c.a * c.p)}`;
      $('#sf', s.el).textContent = `${qty(c.fee)} ${f.sym}`;
    };
    const form = () => {
      s.bd.innerHTML = `${pickBtn(f.sym, 'sc')}<label class="f"><span>To</span><input class="in" id="st" placeholder="Character name or made-up address" autocomplete="off" autocapitalize="off" maxlength="120" value="${esc(f.to)}"></label>
        <div class="f"><span>Amount</span><div class="amt"><input id="sa" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Amount" value="${esc(f.amt)}"><button id="su" aria-label="Switch between ${f.sym} and dollars">${f.usd ? 'USD' : f.sym}</button><button id="sm">Max</button></div><div class="sub"><span>Available ${mask(qty(Store.bal(f.sym)) + ' ' + f.sym)}</span><span id="sv"></span></div></div>
        <div class="f"><span>Speed</span>${`<div class="seg">${Object.entries(SPEEDS).map(([k, v]) => `<button data-sp="${k}" class="${f.speed === k ? 'on' : ''}" aria-pressed="${f.speed === k}">${v.label}</button>`).join('')}</div>`}<div class="sub"><span>Simulated network fee</span><span id="sf"></span></div></div>
        <label class="f"><span>Note (optional)</span><input class="in" id="sn" autocomplete="off" maxlength="200" value="${esc(f.note)}"></label><div class="err" id="se" role="alert"></div><button class="btn" id="sr">Review</button>`;
      const q = id => $('#' + id, s.el);
      q('sc').onclick = () => pickCoin(f.sym, v => { f.sym = v; f.amt = ''; form(); });
      q('st').oninput = e => { f.to = e.target.value; }; q('sn').oninput = e => { f.note = e.target.value; }; q('sa').oninput = e => { f.amt = e.target.value; upd(); };
      q('su').onclick = () => { const c = calc(); if (!c.p) return toast('Dollar amounts need a price first.'); f.usd = !f.usd; f.amt = c.a > 0 ? (f.usd ? (c.a * c.p).toFixed(2) : plain(c.a)) : ''; form(); };
      q('sm').onclick = () => { const c = calc(); f.usd = false; f.amt = plain(Math.max(0, c.bal - c.fee)); form(); };
      s.el.querySelectorAll('[data-sp]').forEach(b => { b.onclick = () => { f.speed = b.dataset.sp; form(); }; });
      q('sr').onclick = () => { const p = problem(calc()); if (p) q('se').textContent = p; else review(); };
      upd();
    };
    const review = () => {
      const c = calc(), v = c.p == null ? null : c.a * c.p;
      s.bd.innerHTML = `<div class="mid">${logo(f.sym)}<div class="v">${qty(c.a)} ${f.sym}</div><div class="mute">${cash(v)}</div></div><div class="kv"><div><span>To</span><b>${esc(f.to)}</b></div><div><span>Network</span><b>${COIN[f.sym].network} (simulated)</b></div><div><span>Fee</span><b>${qty(c.fee)} ${f.sym}</b></div><div><span>Arrives</span><b>${SPEEDS[f.speed].eta} in story time</b></div><div><span>Total</span><b>${qty(c.tot)} ${f.sym}</b></div></div><div class="btns"><button class="btn q" id="bk">Back</button><button class="btn" id="go">Send</button></div>`;
      $('#bk', s.el).onclick = form;
      $('#go', s.el).onclick = () => {
        const t = Store.putTx({ type: 'send', sym: f.sym, amount: c.a, fee: c.fee, usd: v, address: f.to.trim(), note: f.note.trim(), date: Date.now(), status: 'pending', settleAt: Date.now() + 8000 });
        Store.apply(t); saveOk(); render(); done(s, 'Sent', `${qty(c.a)} ${f.sym} to ${f.to.trim()}`, t);
      };
    };
    form();
  }
  function done(s, title, text, t) {
    s.bd.innerHTML = `<div class="mid"><div class="okay">${ic('ok')}</div><div class="v">${title}</div><p class="mute">${esc(text)}</p><p class="sm mute" style="margin-top:6px">Simulated. No real crypto moved.</p></div><div class="btns"><button class="btn q" id="vw">View details</button><button class="btn" data-act="close">Done</button></div>`;
    $('#vw', s.el).onclick = () => { close(); txDetail(t.id); };
    $('.panel', s.el).scrollTop = 0;
  }

  /* ---------- receive ---------- */
  function demoAddr(sym) { // clearly not a real address, so nobody can send real coins to it
    let h = 7, out = ''; for (const ch of S().seed + sym) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    for (let i = 0; i < 16; i++) { h = (h * 1103515245 + 12345) >>> 0; out += 'abcdefghjkmnpqrstuvwxyz23456789'[(h >>> 16) % 31]; }
    return `demo-${sym.toLowerCase()}-${out.match(/.{4}/g).join('-')}`;
  }
  function openReceive(sym) {
    sym = sym || (held()[0] || COINS[0]).sym;
    const s = sheet('Receive', '');
    const draw = () => {
      const a = demoAddr(sym), q = qrcode(0, 'M'); q.addData('Demo wallet, not a real address: ' + a); q.make();
      s.bd.innerHTML = `${pickBtn(sym, 'rc')}<div style="height:12px"></div><div class="qr">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div><div class="addr">${a}</div><button class="btn q" id="cp">Copy demo address</button>
        <div class="hd"><h2>Simulate a deposit</h2></div><div class="amt"><input id="ra" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Amount to receive"><span class="mute" style="padding-right:10px;font-weight:700">${sym}</span></div>
        <label class="f"><span>From (optional)</span><input class="in" id="rf" autocomplete="off" maxlength="120" placeholder="Character name"></label><div class="err" id="re" role="alert"></div><button class="btn" id="rg">Receive</button>`;
      $('#rc', s.el).onclick = () => pickCoin(sym, v => { sym = v; draw(); });
      $('#cp', s.el).onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(a) : Promise.reject()).then(() => toast('Demo address copied'), () => toast('Copying is blocked here. Press and hold the address instead.'));
      $('#rg', s.el).onclick = () => {
        const v = Store.round(parse($('#ra', s.el).value)); if (!(v > 0)) { $('#re', s.el).textContent = 'Enter an amount to receive.'; return; }
        const p = Market.price(sym), t = Store.putTx({ type: 'receive', sym, amount: v, usd: p == null ? null : p * v, address: $('#rf', s.el).value.trim(), date: Date.now(), status: 'completed' });
        Store.apply(t); saveOk(); render(); done(s, 'Received', `${qty(v)} ${sym} added to your balance`, t);
      };
    };
    draw();
  }

  /* ---------- exchange ---------- */
  function quote() {
    const a = Store.round(parse(ex.amt)), pf = Market.price(ex.from), pt = Market.price(ex.to), ok = pf && pt;
    return { a, pf, pt, rate: ok ? pf / pt : null, out: ok && a > 0 ? Store.round(a * pf / pt * (1 - SPREAD)) : 0, bal: Store.bal(ex.from) };
  }
  function exUpdate() {
    const q = quote(); if (!$('#xo')) return;
    $('#xo').textContent = q.out ? qty(q.out) : '0'; $('#xv').textContent = q.a > 0 && q.pf ? cash(q.a * q.pf) : ''; $('#xw').textContent = q.out ? cash(q.out * q.pt) : '';
    $('#xk').innerHTML = q.rate ? `<div><span>Rate</span><b>1 ${ex.from} = ${q.rate.toLocaleString('en-US', { maximumSignificantDigits: 6 })} ${ex.to}</b></div><div><span>Simulated fee</span><b>${SPREAD * 100}%</b></div>` : '';
    $('#xe').textContent = Number.isNaN(q.a) ? 'Enter a valid amount.' : q.a > q.bal ? `Not enough ${ex.from}. You have ${qty(q.bal)}.` : '';
    $('#xr').disabled = !(q.out > 0 && q.a <= q.bal);
  }
  function exReview() {
    const q = quote(); if (!(q.out > 0 && q.a <= q.bal)) return;
    const { from, to } = ex, s = sheet('Review exchange', `<div class="mid"><span class="two">${logo(from)}${logo(to)}</span><div class="v">${qty(q.out)} ${to}</div><div class="mute">for ${qty(q.a)} ${from}</div></div><div class="kv"><div><span>Rate</span><b>1 ${from} = ${q.rate.toLocaleString('en-US', { maximumSignificantDigits: 6 })} ${to}</b></div><div><span>Simulated fee</span><b>${SPREAD * 100}% (${cash(q.a * q.pf * SPREAD)})</b></div><div><span>Value</span><b>${cash(q.out * q.pt)}</b></div></div><div class="btns"><button class="btn q" data-act="close">Cancel</button><button class="btn" id="go">Exchange</button></div>`);
    $('#go', s.el).onclick = () => {
      const t = Store.putTx({ type: 'exchange', sym: from, amount: q.a, toSym: to, toAmount: q.out, usd: q.a * q.pf, date: Date.now(), status: 'pending', settleAt: Date.now() + 6000 });
      Store.apply(t); ex.amt = ''; saveOk(); render(); done(s, 'Exchanged', `${qty(q.a)} ${from} for ${qty(q.out)} ${to}`, t);
    };
  }

  /* ---------- transaction details and editor ---------- */
  function txDetail(id) {
    const t = S().tx.find(x => x.id === id); if (!t) return;
    const x = t.type === 'exchange', st = { completed: 'Completed', pending: 'Pending', failed: 'Failed' }[t.status];
    const kv = [['Status', `<span class="tag ${t.status}">${st}</span>`], ['Date', when(t.date, { dateStyle: 'medium', timeStyle: 'short' })], x ? ['Paid', `${qty(t.amount)} ${t.sym}`] : [t.type === 'send' ? 'To' : 'From', esc(t.address) || '—'], ['Value then', txUsd(t) == null ? '—' : cash(t.usd)], t.fee ? ['Fee', `${qty(t.fee)} ${t.sym}`] : null, ['Network', COIN[t.sym].network + ' (simulated)'], t.note ? ['Note', esc(t.note)] : null, ['Demo ID', esc('demo-' + t.id)]].filter(Boolean);
    const s = sheet(TYPE[t.type], `<div class="mid">${x ? txIcon(t) : logo(t.sym)}<div class="v">${mask(x ? `+${qty(t.toAmount)} ${t.toSym}` : `${t.type === 'send' ? '−' : '+'}${qty(t.amount)} ${t.sym}`)}</div></div><div class="kv">${kv.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div><div class="btns"><button class="btn bad" id="dl">Delete</button><button class="btn q" id="ed">Edit</button></div>`);
    $('#ed', s.el).onclick = () => { close(); txForm(t); };
    $('#dl', s.el).onclick = () => confirmBox('Delete transaction?', 'It will be removed from your history. Your balances stay as they are.', 'Delete', () => { Store.delTx(id); saveOk(); close(); render(); toast('Transaction deleted'); });
  }
  function txForm(t) {
    const isNew = !t, f = t ? { ...t } : { type: 'receive', sym: 'BTC', toSym: 'ETH', date: Date.now(), status: 'completed' };
    f.toSym = f.toSym || (f.sym === 'ETH' ? 'BTC' : 'ETH');
    const local = d => new Date(d - new Date(d).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    const opts = (o, v) => o.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join(''), co = COINS.map(c => [c.sym, `${c.name} (${c.sym})`]);
    const s = sheet(isNew ? 'Add transaction' : 'Edit transaction', '');
    const val = n => $(`[name=${n}]`, s.el);
    const grab = () => { for (const n of ['type', 'sym', 'toSym', 'amount', 'toAmount', 'usd', 'fee', 'address', 'note', 'status', 'when']) if (val(n)) f[n] = val(n).value; if (val('adj')) f.adj = val('adj').checked; };
    const inp = (n, l, v, p = '0') => `<label class="f"><span>${l}</span><input class="in" name="${n}" inputmode="decimal" autocomplete="off" placeholder="${p}" value="${esc(typeof v === 'number' ? plain(v) : v || '')}"></label>`;
    const draw = () => {
      const x = f.type === 'exchange';
      s.bd.innerHTML = `<div class="g2"><label class="f"><span>Type</span><select class="in" name="type">${opts([['receive', 'Received'], ['send', 'Sent'], ['exchange', 'Exchanged']], f.type)}</select></label><label class="f"><span>Status</span><select class="in" name="status">${opts([['completed', 'Completed'], ['pending', 'Pending'], ['failed', 'Failed']], f.status)}</select></label></div>
        <div class="g2"><label class="f"><span>${x ? 'Paid with' : 'Coin'}</span><select class="in" name="sym">${opts(co, f.sym)}</select></label>${inp('amount', 'Amount', f.amount)}</div>
        ${x ? `<div class="g2"><label class="f"><span>Got</span><select class="in" name="toSym">${opts(co, f.toSym)}</select></label>${inp('toAmount', 'Amount', f.toAmount)}</div>` : `<label class="f"><span>${f.type === 'send' ? 'To' : 'From'}</span><input class="in" name="address" maxlength="120" autocomplete="off" value="${esc(f.address)}"></label>`}
        <label class="f"><span>Date and time</span><input class="in" type="datetime-local" name="when" value="${esc(f.when || local(f.date))}"></label><div class="g2">${inp('usd', 'Value in USD', f.usd, 'Automatic')}${inp('fee', 'Fee in coin', f.fee)}</div>
        <label class="f"><span>Note</span><input class="in" name="note" maxlength="200" autocomplete="off" value="${esc(f.note)}"></label>${isNew ? `<label class="chk"><span>Also update my balance</span><input type="checkbox" role="switch" name="adj" ${f.adj ? 'checked' : ''}></label>` : '<p class="mute sm">Editing history does not change your balances.</p>'}<div class="err" role="alert"></div><button class="btn" id="sv">${isNew ? 'Add transaction' : 'Save changes'}</button>`;
      val('type').onchange = () => { grab(); draw(); };
      $('#sv', s.el).onclick = save;
    };
    const save = () => {
      grab(); const err = m => { $('.err', s.el).textContent = m; }, n = k => parse(f[k] == null ? '' : f[k]);
      const amount = n('amount'), toAmount = n('toAmount'), fee = n('fee'), v = n('usd'), date = new Date(f.when).getTime(), x = f.type === 'exchange';
      if (!(amount > 0)) return err('Enter an amount above zero.');
      if (x && f.sym === f.toSym) return err('Choose two different coins.');
      if (x && !(toAmount > 0)) return err('Enter how much was received.');
      if (Number.isNaN(fee) || Number.isNaN(v)) return err('Use numbers only for value and fee.');
      if (!Number.isFinite(date)) return err('Choose a date and time.');
      const p = Market.price(f.sym), rec = { id: f.id || Store.uid(), type: f.type, sym: f.sym, amount, toSym: f.toSym, toAmount, fee, usd: v > 0 ? v : p ? p * amount : null, address: x ? '' : f.address, note: f.note, status: f.status, date };
      if (isNew && f.adj && f.status !== 'failed' && f.type !== 'receive' && amount + fee > Store.bal(f.sym)) return err(`Not enough ${f.sym} to take this from your balance.`);
      const done = Store.putTx(rec); if (isNew && f.adj) Store.apply(done);
      saveOk(); close(); render(); toast(isNew ? 'Transaction added' : 'Changes saved');
    };
    draw();
  }
  function editBal(sym) {
    const s = sheet(`${COIN[sym].name} balance`, `<div class="amt"><input id="eb" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="Balance" value="${plain(Store.bal(sym))}"><span class="mute" style="padding-right:10px;font-weight:700">${sym}</span></div><div class="err" role="alert"></div><button class="btn" id="es">Save balance</button>`);
    $('#es', s.el).onclick = () => { const v = parse($('#eb', s.el).value); if (Number.isNaN(v)) { $('.err', s.el).textContent = 'Enter a valid amount.'; return; } Store.setBal(sym, v); saveOk(); close(); render(); toast('Balance saved'); };
  }
  async function checkManifest() { // catches a name changed in only one of the two branding files
    try { const m = await (await fetch('branding/manifest.webmanifest')).json(); if ($('#mf') && (m.name !== BRAND.name || m.short_name !== BRAND.name)) $('#mf').textContent = `Branding check: branding.js says "${BRAND.name}" but manifest.webmanifest says "${m.name}" / "${m.short_name}". Make them match.`; } catch (e) { /* offline */ }
  }

  /* ---------- events ---------- */
  const A = {
    go: d => nav(d.k), asset: d => nav('asset/' + d.sym), back: () => { if (route === 'balances') nav('settings'); else if (went > 0) history.back(); else nav('portfolio'); },
    close: () => close(), hide: () => { S().hide = !S().hide; saveOk(); render(); }, zero: () => { S().hideZero = !S().hideZero; saveOk(); render(); },
    range: d => { range = d.k; render(); }, arange: d => { aRange = d.k; render(); }, filter: d => { filter = d.k; render(); }, wtab: d => { wTab = d.k; render(); },
    star: d => { const w = S().watch, i = w.indexOf(d.sym); if (i < 0) w.push(d.sym); else w.splice(i, 1); saveOk(); toast(i < 0 ? `${COIN[d.sym].name} added to watchlist` : `${COIN[d.sym].name} removed from watchlist`); if (route === 'watchlist') $('#wl').innerHTML = watchRows(); else chrome(); },
    send: d => openSend(d.sym), receive: d => openReceive(d.sym), tx: d => txDetail(d.id), addtx: () => txForm(), editbal: d => editBal(d.sym),
    goex: d => { if (d.sym) { if (ex.to === d.sym) ex.to = ex.from === d.sym ? (d.sym === 'BTC' ? 'ETH' : 'BTC') : ex.from; ex.from = d.sym; ex.amt = ''; } nav('exchange'); },
    flip: () => { [ex.from, ex.to] = [ex.to, ex.from]; ex.amt = ''; render(); }, exmax: () => { ex.amt = plain(Store.bal(ex.from)); $('#xa').value = ex.amt; exUpdate(); }, exreview: exReview,
    refresh: async () => { await Market.refresh(); render(); toast(Market.status === 'live' ? 'Prices updated' : 'Could not update prices. Try again in a minute.'); },
    sample: () => confirmBox('Restore sample data?', 'This replaces your balances, history and watchlist with the starting example.', 'Restore', () => { if (!Store.reset('sample')) saveOk(); render(); toast('Sample data restored'); }),
    wipe: () => confirmBox('Clear everything?', 'This sets every balance to zero and deletes your history and watchlist.', 'Clear', () => { if (!Store.reset('empty')) saveOk(); render(); toast('Demo data cleared'); })
  };
  let went = -1;
  document.addEventListener('click', e => {
    const p = e.target.closest('#xf,#xt');
    if (p) { const k = p.id === 'xf' ? 'from' : 'to', o = k === 'from' ? 'to' : 'from'; pickCoin(ex[k], v => { if (v === ex[o]) ex[o] = ex[k]; ex[k] = v; if (k === 'from') ex.amt = ''; render(); }); return; }
    const b = e.target.closest('[data-act]'); if (b && A[b.dataset.act]) A[b.dataset.act](b.dataset);
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'q') { query = t.value; $('#wl').innerHTML = watchRows(); }
    if (t.id === 'xa') { ex.amt = t.value; exUpdate(); }
    if (t.dataset.bal) { const v = parse(t.value), bad = Number.isNaN(v); t.setAttribute('aria-invalid', bad); t.style.borderColor = bad ? 'var(--down)' : ''; if (!bad) { Store.setBal(t.dataset.bal, v); saveOk(); $(`[data-v=${t.dataset.bal}]`).textContent = cash(value(t.dataset.bal)); } }
    if (t.dataset.set) { S()[t.dataset.set] = t.checked; saveOk(); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheets.length) close(); });
  document.addEventListener('focusin', e => document.body.classList.toggle('typing', matchMedia('(pointer:coarse)').matches && e.target.matches('input:not([type=checkbox])')));
  document.addEventListener('focusout', () => document.body.classList.remove('typing'));
  if (window.visualViewport) { // keep sheets above the on-screen keyboard
    const kb = () => document.documentElement.style.setProperty('--kb', (visualViewport.scale > 1.01 ? 0 : Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop)) + 'px');
    visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb);
  }
  window.addEventListener('hashchange', () => { went++; go(); });

  function soft() { // refresh the screen without disturbing typing or chart scrubbing
    if (route === 'balances' || $('#chart.scrub')) return;
    if (route === 'exchange') return exUpdate();
    if (route === 'watchlist') { if (document.activeElement === $('#q')) $('#wl').innerHTML = watchRows(); else render(); return; }
    render();
  }
  async function tick() { if (document.visibilityState === 'visible') { await Market.refresh(); soft(); } }
  setInterval(tick, 60000);
  document.addEventListener('visibilitychange', () => { if (Date.now() - Market.ts > 45000) tick(); });
  window.addEventListener('online', tick);
  window.addEventListener('offline', () => { Market.status = Market.ts ? 'offline' : 'none'; soft(); });
  setInterval(() => { if (Store.settle()) soft(); }, 1500);
  // Keep two open windows in step.
  window.addEventListener('storage', e => { if (e.key === 'demo-wallet.state.v1' && e.newValue) { try { Store.s = JSON.parse(e.newValue); soft(); } catch (x) { /* ignore */ } } });

  Store.settle(); go(); went = 0; tick();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
})();
