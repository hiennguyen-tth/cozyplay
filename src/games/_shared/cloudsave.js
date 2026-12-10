// CrazyGames SDK Data-module cloud save adapter (v2 roadmap item #9, design in docs/v2/SHARED_KIT.md §5).
// OFF BY DEFAULT and NOT wired into any build yet. Games need no code changes: the adapter mirrors every
// localStorage key that starts with "cozyplay." to SDK.data, and restores newer cloud values BEFORE the game
// module loads. Intended use (CrazyGames package index.html, instead of <script type="module" src="game.js">):
//
//   <script type="module">
//     import { CloudSave } from './_shared/cloudsave.js';
//     await CloudSave.init({ enabled: true });   // waits for SDK init (preloads cloud data), max ~3 s
//     import('./game.js');
//   </script>
//
// Rules: cloud value wins only if its stamp is newer than the local stamp (stamps live in "cozyplay.__cs");
// ties / missing stamps keep local. Writes are debounced (1.5 s; the SDK debounces again). Values over 900 KB
// in total are not pushed (SDK limit is 1 MB, error "dataLimitExcedeed"). Any SDK error -> silently local only.
// Requires ticking "Progress Save" in the CrazyGames submission, otherwise SDK.data throws "dataModuleDisabled".

const PREFIX = 'cozyplay.';
const STAMPS = 'cozyplay.__cs';
const LIMIT = 900 * 1024;

export function createCloudSave({ sdk, storage, now = () => Date.now(), debounceMs = 1500, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const st = storage;
  const data = () => (sdk && sdk.data) || null;
  // Storage objects turn property assignment into setItem() calls, so methods are patched on the prototype
  // (only calls on THIS storage instance are mirrored; sessionStorage etc. pass straight through).
  const proto = Object.getPrototypeOf(st);
  const origSet = proto.setItem, origRemove = proto.removeItem;
  const rawSet = (k, v) => origSet.call(st, k, v), rawRemove = (k) => origRemove.call(st, k);
  const stamps = () => { try { return JSON.parse(st.getItem(STAMPS)) || {}; } catch (e) { return {}; } };
  const dirty = new Set();
  let timer = 0, on = false;

  function keysLocal() { const out = []; for (let i = 0; i < st.length; i++) { const k = st.key(i); if (k && k.startsWith(PREFIX) && k !== STAMPS) out.push(k); } return out; }

  function pull() {
    const d = data(); if (!d) return { restored: [] };
    let cloudStamps = {};
    try { cloudStamps = JSON.parse(d.getItem(STAMPS)) || {}; } catch (e) { cloudStamps = {}; }
    const local = stamps(), restored = [];
    for (const k of Object.keys(cloudStamps)) {
      if (!k.startsWith(PREFIX)) continue;
      if ((cloudStamps[k] || 0) > (local[k] || 0)) {
        let v = null; try { v = d.getItem(k); } catch (e) { continue; }
        if (v === null) continue;
        rawSet(k, v); local[k] = cloudStamps[k]; restored.push(k);
      }
    }
    rawSet(STAMPS, JSON.stringify(local));
    return { restored };
  }

  function flush() {
    timer = 0;
    const d = data(); if (!d || !dirty.size) return;
    const local = stamps();
    let total = 0; for (const k of keysLocal()) total += (st.getItem(k) || '').length;
    if (total > LIMIT) { dirty.clear(); return; }
    try {
      for (const k of dirty) { const v = st.getItem(k); if (v === null) d.removeItem(k); else d.setItem(k, v); }
      d.setItem(STAMPS, JSON.stringify(local));
    } catch (e) { /* dataModuleDisabled / dataLimitExcedeed / offline: stay local */ }
    dirty.clear();
  }

  function mark(k) {
    if (!on || !k.startsWith(PREFIX) || k === STAMPS) return;
    const s = stamps(); s[k] = now(); rawSet(STAMPS, JSON.stringify(s));
    dirty.add(k);
    if (timer) clearTimer(timer);
    timer = setTimer(flush, debounceMs);
  }

  // Patch the Storage instance so every game's own save() is mirrored without code changes.
  function hook() {
    proto.setItem = function (k, v) { origSet.call(this, k, v); if (this === st) mark(String(k)); };
    proto.removeItem = function (k) { origRemove.call(this, k); if (this === st) mark(String(k)); };
  }
  function unhook() { proto.setItem = origSet; proto.removeItem = origRemove; on = false; }

  return {
    async init() {
      if (!data()) return { on: false, restored: [] };
      const r = pull(); on = true; hook();
      return { on: true, restored: r.restored };
    },
    flush,
    unhook,
  };
}

export const CloudSave = {
  async init({ enabled = false, timeoutMs = 3000 } = {}) {
    if (!enabled || typeof window === 'undefined') return { on: false, restored: [] };
    const sdk = window.CrazyGames && window.CrazyGames.SDK;
    if (!sdk) return { on: false, restored: [] };
    try { await Promise.race([sdk.init(), new Promise((r) => setTimeout(r, timeoutMs))]); } catch (e) { return { on: false, restored: [] }; }
    let storage; try { storage = window.localStorage; } catch (e) { return { on: false, restored: [] }; }
    const cs = createCloudSave({ sdk, storage });
    addEventListener('pagehide', () => cs.flush());
    return cs.init();
  },
};
