# Privacy policy: DRAFT changes for v2 (not live)

- Status: **draft for owner review.** The live page `src/pages/privacy-policy.html` is **unchanged**.
- Needed only if the owner turns on (a) the aggregate usage counter (`docs/v2/SHARED_KIT.md` §4) and/or
  (b) CrazyGames cloud save (§5). The daily-streak kit itself stores data only on the device and is already
  covered by the existing "Information stored on your device" section; one sentence below makes that explicit.
- Wording is a proposal, not legal advice. If the site serves EEA/UK users with the counter on, the owner should
  confirm whether the counter needs consent under ePrivacy rules (it stores helper values in localStorage —
  first-seen day, last-seen day, today's sampling draw — to compute the "returning" bucket; it sets no cookie and
  sends no identifier). A cautious option is to run it only after the existing Google consent message reports
  consent, or to drop the local helper values and count only `session_start`/`result_seen` without buckets.

## Proposed text

**Replace** the first section with:

> ### Information stored on your device
> Game progress, settings, daily-challenge and streak status, your chosen nickname and a random player ID are
> saved in your browser's local storage. This data stays on your device; you can delete it at any time by clearing
> your browser's site data or using "Reset progress" in a game's settings.

**Add** after "Leaderboards" (only when the usage counter is switched on):

> ### Anonymous usage counts
> To learn whether our games are fun enough to come back to, some games on this website send a tiny anonymous
> count to our server for a random sample of visits: which game, and which of these happened — the game was opened
> (first time or again), the player started playing, a result screen was shown, the daily challenge was finished,
> or the player came back after 1, 2–6, 7, 8–29 or 30+ days. To work out "came back", the game remembers on your
> device the day you first and last opened it; those dates are not sent. Each count only increases a daily total
> on our server. We do not send or store a player ID, nickname, cookie, IP address, device details or the page you
> came from, and we cannot tell players apart. Our host Cloudflare processes technical request data (such as IP
> address) to deliver the request, as for any page view. If your browser sends a "Do Not Track" or "Global Privacy
> Control" signal, no counts are sent. Game versions on other portals (for example CrazyGames or game jams) never
> send these counts.

**Add** to the CrazyGames section of the portal listing / or a short note in the game package's legal page (only
when cloud save is switched on; not part of the website policy because it does not apply to the website):

> ### Cloud save on CrazyGames
> On CrazyGames, your game progress (the same data the game keeps in local storage) is also saved with
> CrazyGames' data service so you can continue on another device when you are logged in. This is handled by
> CrazyGames under their privacy policy; CozyPlay does not receive this data.

**Change** "Last updated" to the publish date.

## In-game notice (proposal, needs a change in `_shared/leaderboard.js`, which is owner-only)
The leaderboard privacy note already says "The CozyPlay server receives your IP address when the leaderboard
loads." With the counter on, the website games would also call the server at start-up. Proposed note:
"Your nickname and scores are saved on the public CozyPlay leaderboard. On this website the game also sends
anonymous usage counts; the CozyPlay server receives your IP address when the game loads but does not store it.
Privacy Policy · Terms". Not changed in this work.
