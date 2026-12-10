// CozyPlay "Next goal" result-panel component (v2 roadmap item #2). Guide: docs/v2/SHARED_KIT.md
//
//   import { nextGoal } from '../_shared/nextgoal.js';
//   const ng = nextGoal({
//     goal: { label: 'Next upgrade', name: 'Wide Nozzle Lv 2', cur: 40, max: 120, unit: 'coins', icon: '🪙',
//             doneText: 'Ready — open Upgrades' },   // or null for no progress bar
//     daily: DL,                                      // a createDaily() instance, or null
//     compact: false,                                 // tighter spacing for short screens
//   });
//   resultSheet.appendChild(ng.el);   ...   ng.update({ goal: {...} });   ng.destroy();
//
// Themeable with CSS variables on any ancestor (defaults in brackets):
//   --cz-ng-bg (#fff) --cz-ng-fg (#2b2340) --cz-ng-muted (#5c5275) --cz-ng-accent (#8b5cf6) --cz-ng-accent2 (#ec4899)
//   --cz-ng-track (#ece6f7) --cz-ng-chip (#f4f0fb) --cz-ng-done (#0f6e4f) --cz-ng-num (= fg) --cz-ng-radius (16px)
//   --cz-ng-font (inherit). Accent colours are only used for the bar fill, never for text.
// All selectors use :where() (zero specificity) so a game's own CSS always wins.
// Accessibility: role=group with a heading, a real progressbar with aria-valuetext, plain-text chips
// (no live region: the countdown ticks silently), honours prefers-reduced-motion, wraps on narrow screens.

const CSS = `
:where(.cz-ng){--_bg:var(--cz-ng-bg,#fff);--_fg:var(--cz-ng-fg,#2b2340);--_mu:var(--cz-ng-muted,#5c5275);--_a:var(--cz-ng-accent,#8b5cf6);--_a2:var(--cz-ng-accent2,#ec4899);--_tr:var(--cz-ng-track,#ece6f7);--_ch:var(--cz-ng-chip,#f4f0fb);--_ok:var(--cz-ng-done,#0f6e4f);--_r:var(--cz-ng-radius,16px)}
:where(.cz-ng){box-sizing:border-box;margin:8px 0;padding:10px 12px;border-radius:var(--_r);background:var(--_bg);color:var(--_fg);font-family:var(--cz-ng-font,inherit);text-align:left;line-height:1.3;box-shadow:0 1px 0 rgba(0,0,0,.06),inset 0 0 0 1px rgba(0,0,0,.05)}
:where(.cz-ng) *{box-sizing:border-box}
:where(.cz-ng-h){margin:0 0 6px;font-size:12px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;color:var(--_mu)}
:where(.cz-ng-row){display:flex;align-items:center;gap:8px;min-width:0}
:where(.cz-ng-ic){flex:none;font-size:18px;line-height:1}
:where(.cz-ng-name){flex:1;min-width:0;font-weight:800;font-size:15px;overflow:hidden;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2}
:where(.cz-ng-num){flex:none;font-weight:900;font-size:14px;color:var(--cz-ng-num,var(--_fg));font-variant-numeric:tabular-nums}
:where(.cz-ng-bar){position:relative;height:12px;margin:6px 0 4px;border-radius:99px;background:var(--_tr);overflow:hidden}
:where(.cz-ng-bar)>i{position:absolute;inset:0 auto 0 0;width:0;border-radius:inherit;background:linear-gradient(90deg,var(--_a),var(--_a2));transition:width .9s cubic-bezier(.2,.9,.3,1)}
:where(.cz-ng-sub){margin:0;font-size:13px;font-weight:700;color:var(--_mu)}
:where(.cz-ng-sub.ok){color:var(--_ok)}
:where(.cz-ng-chips){list-style:none;display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0;padding:0}
:where(.cz-ng-chip){flex:1 1 150px;display:flex;align-items:center;gap:6px;min-width:0;padding:6px 9px;border-radius:calc(var(--_r) - 4px);background:var(--_ch);font-size:13px;font-weight:800}
:where(.cz-ng-chip) b{font-weight:900}
:where(.cz-ng-chip) small{display:block;font-size:11.5px;font-weight:700;color:var(--_mu)}
:where(.cz-ng-chip.ok){color:var(--_ok)}
:where(.cz-ng-chip)>span:last-child{min-width:0}
:where(.cz-ng-chips[hidden]){display:none}
:where(.cz-ng.compact){padding:7px 10px;margin:6px 0}
:where(.cz-ng.compact) :where(.cz-ng-h){margin-bottom:3px}
:where(.cz-ng.compact) :where(.cz-ng-bar){height:9px;margin:4px 0 2px}
:where(.cz-ng.compact) :where(.cz-ng-chip){padding:4px 8px;font-size:12.5px}
:where(.cz-ng.compact) :where(.cz-ng-chips){margin-top:6px}
@media (prefers-reduced-motion:reduce){:where(.cz-ng-bar)>i{transition:none}}
@media (forced-colors:active){:where(.cz-ng-bar){border:1px solid CanvasText}:where(.cz-ng-bar)>i{background:Highlight}}
`;

let uid = 0;
function injectCss(doc) {
  if (doc.getElementById('cz-ng-css')) return;
  const st = doc.createElement('style');
  st.id = 'cz-ng-css';
  st.textContent = CSS;
  (doc.head || doc.documentElement).appendChild(st);
}

const fmtN = (v) => Number(v).toLocaleString('en-US');

export function goalParts(goal) {
  if (!goal) return null;
  const max = Math.max(1, Number(goal.max) || 1), cur = Math.min(max, Math.max(0, Number(goal.cur) || 0));
  const unit = goal.unit ? ' ' + goal.unit : '';
  const done = cur >= max;
  return {
    pct: Math.round((cur / max) * 100), cur, max, done,
    num: `${fmtN(cur)} / ${fmtN(max)}`,
    sub: done ? (goal.doneText || 'Unlocked!') : (goal.leftText || `${fmtN(max - cur)}${unit} to go`),
    valuetext: `${fmtN(cur)} of ${fmtN(max)}${unit}`,
  };
}

export function streakChip(v) {
  if (!v) return null;
  if (v.n <= 0) return { main: 'Play today to start a streak', sub: '' };
  let sub = '';
  if (v.playedToday) sub = v.toMilestone ? `${v.toMilestone} more day${v.toMilestone === 1 ? '' : 's'} to the ${v.nextMilestone}-day reward` : 'Come back tomorrow to keep it';
  else sub = 'Play today to keep it';
  if (v.freezes) sub += ` · ❄️ ${v.freezes} freeze${v.freezes > 1 ? 's' : ''} saved`;
  return { main: `🔥 ${v.n}-day streak`, sub };
}

export function nextGoal(opts = {}) {
  const doc = opts.document || document;
  injectCss(doc);
  const id = 'cz-ng-' + (++uid);
  const el = doc.createElement('section');
  el.className = 'cz-ng' + (opts.compact ? ' compact' : '');
  el.setAttribute('role', 'group');
  el.setAttribute('aria-labelledby', id);
  let o = { ...opts }, timer = 0;

  function goalHtml() {
    const g = goalParts(o.goal);
    if (!g) return '';
    const nm = esc(o.goal.name || o.goal.label || 'Next goal');
    return `<div class="cz-ng-goal"><div class="cz-ng-row">${o.goal.icon ? `<span class="cz-ng-ic" aria-hidden="true">${esc(o.goal.icon)}</span>` : ''}<span class="cz-ng-name">${o.goal.label && o.goal.name ? `<span class="cz-ng-lbl">${esc(o.goal.label)}: </span>` : ''}${nm}</span><span class="cz-ng-num">${g.num}</span></div>
<div class="cz-ng-bar" role="progressbar" aria-label="Progress to ${nm}" aria-valuemin="0" aria-valuemax="${g.max}" aria-valuenow="${g.cur}" aria-valuetext="${esc(g.valuetext)}"><i style="width:${g.pct}%"></i></div>
<p class="cz-ng-sub${g.done ? ' ok' : ''}">${esc(g.sub)}</p></div>`;
  }
  function chipsHtml() {
    const v = o.daily ? o.daily.view() : null;
    if (!v) return '';
    const dl = v.dailyDone
      ? { cls: 'ok', main: '📅 Daily done ✓', sub: `Next challenge in ${v.countdown}` }
      : { cls: '', main: "📅 Today's challenge", sub: `Not played yet · ${v.countdown} left` };
    const sk = streakChip(v);
    return `<li class="cz-ng-chip cz-ng-daily ${dl.cls}"><span><b>${dl.main}</b><small>${esc(dl.sub)}</small></span></li><li class="cz-ng-chip cz-ng-streak"><span><b>${esc(sk.main)}</b>${sk.sub ? `<small>${esc(sk.sub)}</small>` : ''}</span></li>`;
  }
  let goalBox, chips;
  function render() {
    el.innerHTML = `<h3 class="cz-ng-h" id="${id}">${esc(o.title || 'Next goal')}</h3><div class="cz-ng-gw"></div><ul class="cz-ng-chips"></ul>`;
    goalBox = el.querySelector('.cz-ng-gw'); chips = el.querySelector('.cz-ng-chips');
    goalBox.innerHTML = goalHtml();
    renderChips();
  }
  function renderChips() { const h = chipsHtml(); chips.innerHTML = h; chips.hidden = !h; }
  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

  render();
  // animate the bar from its previous value (goal.from) on first paint
  const bar = el.querySelector('.cz-ng-bar>i');
  const from = o.goal && o.goal.from != null ? goalParts({ ...o.goal, cur: o.goal.from }).pct : null;
  if (bar && from != null) {
    const to = bar.style.width; bar.style.width = from + '%';
    // the caller appends el right after this returns: move to the target on the next frames
    // (timeout fallback for background tabs, where requestAnimationFrame does not run)
    let moved = false; const go = () => { if (!moved) { moved = true; bar.style.width = to; } };
    requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 400);
  }
  // the countdown ticks silently; only the chips are re-rendered (the bar and its animation are left alone)
  let seen = false;
  if (o.daily) timer = setInterval(() => { if (el.isConnected) seen = true; else { if (seen) api.destroy(); return; } renderChips(); }, o.tickMs || 30000);

  const api = {
    el,
    update(next = {}) { o = { ...o, ...next }; render(); },
    destroy() { clearInterval(timer); timer = 0; },
  };
  return api;
}
