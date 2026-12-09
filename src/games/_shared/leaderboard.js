// CozyPlay global leaderboards (Cloudflare Pages Functions + D1 at /api/*).
// Works offline: if the API is unreachable, scores are kept locally and the UI shows
// "Local best" so the game never breaks.
//
// API (promises never reject):
//   LB.name()                         -> string  current nickname ('' if not set)
//   LB.setName(str)                   -> string  sanitised (2–16 chars, letters/digits/space/_-)
//   LB.submit(game, board, score)     -> Promise<{ok, rank|null, best}>  higher = better
//                                         (for "lower is better" boards pass a negative or use board name ending in ':asc')
//   LB.top(game, board, period='week', n=20) -> Promise<{ok, rows:[{name, score, me}], local:bool}>
//   LB.privacyNote(style?)            -> HTML string: the privacy note + Privacy/Terms links for nickname inputs
//   LB.openPanel(game, boards, opts)  -> shows a ready-made leaderboard overlay (tabs: Today/Week/All time)
//      boards: [{id:'score', label:'High score', format:(v)=>string}]
//
// Daily challenge helper: LB.dailySeed() -> integer seed shared by all players for today's UTC date.

const API = '/api';
const KEY = 'cozyplay.lb';
// Privacy note shown under every nickname input (shared panel and the games' own prompts).
const PV_TEXT = 'Your nickname and scores are saved on the public CozyPlay leaderboard. The CozyPlay server receives your IP address when the leaderboard loads. <a href="https://cozyplay-games.pages.dev/privacy-policy/" target="_blank" rel="noopener">Privacy Policy</a> · <a href="https://cozyplay-games.pages.dev/terms/" target="_blank" rel="noopener">Terms</a>';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* ignore */ } },
};
const clean = (s) => String(s || '').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 16);

function deviceId() {
  const s = store.get();
  if (!s.id) { s.id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)) ; store.set(s); }
  return s.id;
}

async function call(path, opts) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(API + path, { ...opts, signal: ctl.signal, headers: { 'content-type': 'application/json' } });
    if (!r.ok) throw new Error('http ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

export const LB = {
  // small muted privacy note for a game's own nickname input: `${LB.privacyNote()}` right under the input row
  privacyNote(style = '') { return `<p class="cz-pv" style="margin:6px 0 0;font-size:11px;line-height:1.4;opacity:.75;font-weight:600;text-align:center;white-space:normal;overflow-wrap:anywhere;${style}">${PV_TEXT.replace(/<a /g, '<a style="color:inherit;text-decoration:underline" ')}</p>`; },
  name() { return store.get().name || ''; },
  setName(n) { const s = store.get(); s.name = clean(n); store.set(s); return s.name; },
  dailySeed() { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); },
  async submit(game, board, score) {
    score = Math.round(Number(score) || 0);
    const s = store.get();
    s.best = s.best || {};
    const k = game + '/' + board;
    const best = Math.max(s.best[k] ?? -Infinity, score);
    s.best[k] = best; store.set(s);
    const name = LB.name();
    if (!name) return { ok: false, rank: null, best };
    try {
      const r = await call('/score', { method: 'POST', body: JSON.stringify({ game, board, score, name, id: deviceId() }) });
      return { ok: true, rank: r.rank ?? null, best };
    } catch (e) { return { ok: false, rank: null, best }; }
  },
  async top(game, board, period = 'week', n = 20) {
    try {
      const r = await call(`/top?game=${encodeURIComponent(game)}&board=${encodeURIComponent(board)}&period=${period}&n=${n}&id=${encodeURIComponent(deviceId())}`);
      return { ok: true, rows: r.rows || [], local: false };
    } catch (e) {
      const best = (store.get().best || {})[game + '/' + board];
      return { ok: false, rows: best != null ? [{ name: LB.name() || 'You', score: best, me: true }] : [], local: true };
    }
  },
  openPanel(game, boards, opts = {}) {
    const prev = document.getElementById('cozy-lb'); if (prev) { prev._close ? prev._close() : prev.remove(); }
    const el = document.createElement('div');
    el.id = 'cozy-lb';
    el.innerHTML = `<style>
#cozy-lb{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(20,16,40,.55);backdrop-filter:blur(6px);font-family:"Nunito",ui-rounded,system-ui,sans-serif;animation:lbf .25s ease}
#cozy-lb .p{width:min(92vw,420px);max-height:86vh;display:flex;flex-direction:column;background:#fffaf2;color:#2b2340;border-radius:24px;box-shadow:0 20px 60px rgba(0,0,0,.35);overflow:hidden;animation:lbp .35s cubic-bezier(.2,1.4,.4,1)}
#cozy-lb h2{margin:0;padding:18px 20px 6px;font-size:22px;display:flex;justify-content:space-between;align-items:center}
#cozy-lb .x{position:static;flex:none;margin:0;box-shadow:none;border:0;background:#eee6ff;border-radius:50%;width:34px;height:34px;font-size:18px;font-weight:400;cursor:pointer;color:#2b2340;display:grid;place-items:center}
#cozy-lb .tabs,#cozy-lb .bds{display:flex;gap:6px;padding:6px 16px;margin:0;flex-wrap:wrap}
#cozy-lb .tabs button,#cozy-lb .bds button{border:0;border-radius:999px;padding:7px 12px;background:#efe7ff;color:#4b3a7a;font-weight:800;cursor:pointer}
#cozy-lb .tabs button[aria-pressed=true],#cozy-lb .bds button[aria-pressed=true]{background:linear-gradient(135deg,#8b5cf6,#ec4899);color:#fff}
#cozy-lb ol{list-style:none;margin:0;padding:8px 16px 12px;overflow:auto}
#cozy-lb li{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:14px;margin:4px 0;background:#fff;box-shadow:0 1px 0 #eee}
#cozy-lb li.me{background:#fff2c7}
#cozy-lb .r{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:900;background:#f1edf9}
#cozy-lb li:nth-child(1) .r{background:#ffd54a}#cozy-lb li:nth-child(2) .r{background:#d9dde6}#cozy-lb li:nth-child(3) .r{background:#f0b27a}
#cozy-lb .n{flex:1;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cozy-lb .s{font-weight:900;color:#7c3aed}
#cozy-lb .f{padding:10px 16px 6px;display:flex;gap:8px}#cozy-lb .pv{margin:0;padding:0 16px 14px;font-size:11px;line-height:1.4;opacity:.75}#cozy-lb .pv a{color:inherit;text-decoration:underline}
#cozy-lb input{flex:1;min-width:0;border:2px solid #e3d9ff;border-radius:12px;padding:9px 12px;font:inherit}
#cozy-lb .save{border:0;border-radius:12px;padding:9px 14px;font-weight:900;color:#fff;background:#22c55e;cursor:pointer}
#cozy-lb .m{padding:14px 18px;color:#776c93;text-align:center}
@keyframes lbf{from{opacity:0}}@keyframes lbp{from{transform:scale(.85);opacity:0}}
@media (prefers-reduced-motion:reduce){#cozy-lb,#cozy-lb .p{animation:none}}
@media (pointer:coarse){#cozy-lb .tabs button,#cozy-lb .bds button{min-height:40px;padding:8px 13px}#cozy-lb .x{width:42px;height:42px}#cozy-lb input,#cozy-lb .save{min-height:44px}}
@media (max-height:440px){#cozy-lb .p{max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);width:min(94vw,520px)}#cozy-lb h2{padding:10px 16px 2px;font-size:19px}#cozy-lb .tabs,#cozy-lb .bds{padding:3px 14px}#cozy-lb ol{padding:4px 14px 6px}#cozy-lb li{padding:6px 10px;margin:3px 0}#cozy-lb .m{padding:6px 14px}#cozy-lb .f{padding:6px 14px 10px}}
</style><div class="p" role="dialog" aria-modal="true" aria-label="Leaderboard">
<h2>🏆 Leaderboard <button class="x" aria-label="Close">✕</button></h2>
<div class="bds"></div><div class="tabs"><button data-p="day">Today</button><button data-p="week">This week</button><button data-p="all">All time</button></div>
<ol></ol><p class="m" hidden></p>
<div class="f"><input maxlength="16" placeholder="Your nickname" aria-label="Nickname"><button class="save">Save</button></div><p class="pv">${PV_TEXT}</p></div>`;
    document.body.appendChild(el);
    let period = opts.period || 'week', board = boards[0];
    const ol = el.querySelector('ol'), msg = el.querySelector('.m');
    const bds = el.querySelector('.bds');
    if (boards.length > 1) boards.forEach((b) => { const bt = document.createElement('button'); bt.textContent = b.label; bt.onclick = () => { board = b; render(); }; bt._b = b; bds.appendChild(bt); });
    const inp = el.querySelector('input'); inp.value = LB.name();
    const fmt = (v) => (board.format ? board.format(v) : Number(v).toLocaleString());
    async function render() {
      el.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === period));
      bds.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b._b === board));
      ol.innerHTML = '<li><span class="n">Loading…</span></li>';
      const r = await LB.top(game, board.id, period);
      ol.innerHTML = r.rows.map((x, i) => `<li class="${x.me ? 'me' : ''}"><span class="r">${i + 1}</span><span class="n"></span><span class="s">${fmt(x.score)}</span></li>`).join('');
      [...ol.querySelectorAll('.n')].forEach((n, i) => { n.textContent = r.rows[i].name; });
      msg.hidden = !(r.local || !r.rows.length);
      msg.textContent = r.local ? 'Offline — showing your local best.' : 'No scores yet — be the first!';
    }
    el.querySelectorAll('.tabs button').forEach((b) => { b.onclick = () => { period = b.dataset.p; render(); }; });
    el.querySelector('.save').onclick = () => { inp.value = LB.setName(inp.value); opts.onName && opts.onName(inp.value); render(); };
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    const close = () => { document.removeEventListener('keydown', onKey, true); el.remove(); opts.onClose && opts.onClose(); };
    document.addEventListener('keydown', onKey, true);
    el._close = close;
    el.querySelector('.x').onclick = close;
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    render();
  },
};
window.CozyLB = LB;
