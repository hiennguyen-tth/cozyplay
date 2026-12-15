// Local-only leaderboard for the GameDistribution build (same API as src/games/_shared/leaderboard.js).
// GD forbids collecting players' personal data and any outgoing network traffic of our own, so this build has NO
// online leaderboard: no network code, no nickname, no device id. Scores are kept in this browser's localStorage only
// and the "leaderboard" panel shows the player's own best per board ("Your best scores").
//   LB.name()        -> 'You' (constant label for the local rows; there is no nickname entry in this build, so the
//                       games' "set a nickname to join the global board" prompts never show)
//   LB.setName()     -> 'You' (no-op)
//   LB.privacyNote() -> '' (nothing is sent anywhere, so there is nothing to disclose next to an input)
//   LB.submit()      -> keeps the local best, resolves {ok:false, rank:null, best} (no rank: nothing is online)
//   LB.top()         -> {ok:false, rows:[local best], local:true}
//   LB.openPanel()   -> "Your best scores" overlay (one row per board, no periods, no input)
//   LB.dailySeed()   -> same UTC-date seed as the website build (the daily puzzles are generated locally)
const KEY = 'cozyplay.lb';
const ME = 'You';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
  set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* ignore */ } },
};
const bestOf = (game, board) => (store.get().best || {})[game + '/' + board];

export const LB = {
  privacyNote() { return ''; },
  name() { return ME; },
  setName() { return ME; },
  dailySeed() { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); },
  async submit(game, board, score) {
    score = Math.round(Number(score) || 0);
    const s = store.get();
    s.best = s.best || {};
    const k = game + '/' + board;
    const best = Math.max(s.best[k] ?? -Infinity, score);
    s.best[k] = best; store.set(s);
    return { ok: false, rank: null, best };
  },
  async top(game, board) {
    const best = bestOf(game, board);
    return { ok: false, rows: best != null ? [{ name: ME, score: best, me: true }] : [], local: true };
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
#cozy-lb ol{list-style:none;margin:0;padding:8px 16px 12px;overflow:auto}
#cozy-lb li{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;margin:4px 0;background:#fff;box-shadow:0 1px 0 #eee}
#cozy-lb .n{flex:1;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cozy-lb .s{font-weight:900;color:#7c3aed}
#cozy-lb .s.none{color:#9a90b0;font-weight:700}
#cozy-lb .m{margin:0;padding:0 18px 16px;color:#776c93;text-align:center;font-size:13px}
@keyframes lbf{from{opacity:0}}@keyframes lbp{from{transform:scale(.85);opacity:0}}
@media (prefers-reduced-motion:reduce){#cozy-lb,#cozy-lb .p{animation:none}}
@media (pointer:coarse){#cozy-lb .x{width:42px;height:42px}}
@media (max-height:440px){#cozy-lb .p{max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px);width:min(94vw,520px)}#cozy-lb h2{padding:10px 16px 2px;font-size:19px}#cozy-lb ol{padding:4px 14px 6px}#cozy-lb li{padding:6px 10px;margin:3px 0}}
</style><div class="p" role="dialog" aria-modal="true" aria-label="Your best scores">
<h2>🏆 Your best scores <button class="x" aria-label="Close">✕</button></h2>
<ol></ol><p class="m">Best scores are saved on this device only.</p></div>`;
    document.body.appendChild(el);
    const ol = el.querySelector('ol');
    ol.innerHTML = boards.map(() => '<li><span class="n"></span><span class="s"></span></li>').join('');
    [...ol.children].forEach((li, i) => {
      const b = boards[i], v = bestOf(game, b.id);
      li.querySelector('.n').textContent = b.label || b.id;
      const s = li.querySelector('.s');
      if (v == null) { s.textContent = 'not played yet'; s.classList.add('none'); }
      else s.textContent = b.format ? b.format(v) : Number(v).toLocaleString();
    });
    const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    const close = () => { document.removeEventListener('keydown', onKey, true); el.remove(); opts.onClose && opts.onClose(); };
    document.addEventListener('keydown', onKey, true);
    el._close = close;
    el.querySelector('.x').onclick = close;
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
  },
};
window.CozyLB = LB;
