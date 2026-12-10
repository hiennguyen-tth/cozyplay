# CozyPlay: research on ad-supported web apps and tools (with and without a local AI)

*Research only. Nothing has been built. Prepared 9 Dec 2026 for the owner to approve or reject.*

**How to read this:** every number has a source link. Some numbers are my own arithmetic from sourced figures, and those are marked **(estimate)**. Some data could not be found or was blocked, and section 7 lists those gaps. Traffic figures from Ahrefs, Semrush and Similarweb are third-party estimates, not measured analytics. Figures from vendor blogs (ad networks, tunnel vendors) may be promotional, and they are flagged where used.

---

## 0. Summary

1. **Free tools can get big search traffic, but the head terms are taken.** Calculator.net gets about [31.8M search visits a month, 45.5% of them from the US](https://ahrefstop.com/websites/calculator.net). In Oct 2024 iLovePDF had [over 150M visits](https://yourstory.com/2026/02/ilovepdf-beats-amazon-india-traffic). Ahrefs lists head terms like "qr code generator" (776K searches a month, keyword difficulty 90) next to low-difficulty niche terms like "deck material calculator" (KD 9) and "yaml to json" (KD 1) ([Ahrefs](https://ahrefs.com/blog/the-free-tools-seo-strategy/)). A new site can win the niche terms, not the head terms.
2. **Tools hold up better against AI answers than articles do.** Ahrefs measured a [58% lower click-through rate for the top result when Google shows an AI Overview](https://ahrefs.com/blog/ai-overviews-reduce-clicks-update). On free tools, Ahrefs argues that [an AI Overview can describe a conversion, but it cannot give the user a working converter](https://ahrefs.com/blog/the-free-tools-seo-strategy/). Articles alone are getting weaker; working tools are still worth building.
3. **Where the visitor lives decides the ad income.** One ad-vendor blog (with no stated method) puts Southeast Asian traffic, Vietnam included, at [0.08–0.2x the US eCPM](https://weforads.com/blog/ad-revenue-benchmarks-2026/). Raptive will not accept sites below 100K pageviews a month unless [at least 50% of their traffic comes from the US, UK, Canada, Australia or New Zealand](https://ppc.land/is-your-site-finally-ready-the-new-math-behind-premium-ad-network-approvals/). Vietnamese-language tools can bring many visits but little money per visit. English tools aimed at those five countries earn several times more per visit.
4. **The two AdSense flags match the game sites exactly.** Google bans ads on screens ["without publisher-content or with low-value content"](https://support.google.com/publisherpolicies/answer/11112688). The same policy names apps where the user's focus is away from the content, such as a flashlight app, and ["automatically generated content without manual review or curation"](https://support.google.com/publisherpolicies/answer/11112688). A game canvas or a tool's output screen with little text around it fits the first description. Section 2.1 has the fixes.
5. **A local AI can be run safely, but only behind a gateway.** In Nov 2026 Rapid7 found [7,675 Ollama servers open to the internet, and 54.8% showed signs that strangers were already using them](https://labs.cloudsecurityalliance.org/research/csa-research-note-exposed-ollama-third-party-occupation-2026/). Recommended setup: the model server listens only on localhost. `cloudflared` opens a tunnel from the home PC outward. Cloudflare Access only lets requests through that carry a service token. A Worker in front handles user checks, rate limits, quotas and caching. Workers AI (10,000 free Neurons a day) or a "no AI" mode covers the times the PC is off.
6. **Top 3 concepts** (section 5.3): (1) **a tabletop and board-game toolkit in English**: a 3D dice roller plus generators, built on the existing three.js skills; (2) **Vietnamese money and paperwork calculators** for salary, tax and interest, with no AI; (3) **a Vietnamese English-writing coach using the local AI**. None of the three is a sure win. Each section says why.

---

## 1. The market: what free web tools get traffic

### 1.1 English: evidence by category

| Category | Evidence (source) | What it means |
|---|---|---|
| **Calculators** | Calculator.net: ~31.8M search visits/mo; top keywords include "loan calculator" (616K/mo), "grade calculator" (448K), **"dice roller" (392K)** and "time calculator" (335K). It ranks #1 for most of them ([Ahrefs Top](https://ahrefstop.com/websites/calculator.net)). Omni Calculator: ~2.3M US organic visits/mo; its "test grade calculator" page alone gets ~61K/mo ([Ahrefs](https://ahrefs.com/blog/the-free-tools-seo-strategy/)) | Very large demand, and people come back. Head terms are owned by sites with Domain Rating 80+ (calculator.net DR 84). |
| **File converters and PDF tools** | iLovePDF: >150M visits in Oct 2024, 47M of them from India ([YourStory](https://yourstory.com/2026/02/ilovepdf-beats-amazon-india-traffic)). FreeConvert's video compressor page: ~260K/mo; "heic to jpg" 207K–222K searches/mo at KD 31 ([Ahrefs](https://ahrefs.com/blog/the-free-tools-seo-strategy/)). In Vietnam, smallpdf (3.9M) and ilovepdf (2.6M) are in the top 100 sites ([Ahrefs Top VN](https://ahrefstop.com/websites/vietnam)) | Huge, global and saturated. Much of the traffic comes from low-RPM countries. Heavy files also cost compute unless all processing happens in the browser. |
| **Generators** | Coolors: ~590K/mo; "font generator" 751K/mo; "band name generator" 11K/mo at KD 7 ([Ahrefs](https://ahrefs.com/blog/the-free-tools-seo-strategy/)) | Good long-tail niches. An AI helps here, but a curated list must also be on the page. |
| **Templates and printables** | Template.net ~700K/mo; "wedding seating chart template" 1,900/mo at KD 7 ([Ahrefs](https://ahrefs.com/blog/the-free-tools-seo-strategy/)) | Low difficulty, and the people searching are planning something (better ad intent). |
| **Developer converters** | "yaml to json" 2,900/mo at KD 1 ([Ahrefs](https://ahrefs.com/blog/the-free-tools-seo-strategy/)). One small developer-tool site self-reported a ~$14 page RPM on ~3.25K pageviews ([Indie Hackers](https://www.indiehackers.com/post/i-built-a-free-no-login-tools-site-and-it-quietly-made-90-with-adsense-this-month-842b010af3)) | Easy to rank for single terms, but there are thousands of copycat sites. One self-reported RPM is not a benchmark. Developer audiences often use ad blockers (common belief, not verified here). |
| **AI apps** | ChatGPT has ~2.7x the web traffic of #2 Gemini. Image generators are losing ground to features bundled into bigger apps (Midjourney fell from the top 10 to #46). The top 100 includes Quillbot, Remove.bg, Photoroom and translation apps ([a16z, Mar 2026](https://a16z.com/100-gen-ai-apps-6/)) | A generic "AI writer" or chatbot loses to free ChatGPT and Gemini. An AI that does one narrow job inside a useful tool can still win. |

**What does not work any more:** pages that only explain something. They lose clicks to AI Overviews (−58% CTR at position 1 when an Overview is shown; [Ahrefs](https://ahrefs.com/blog/ai-overviews-reduce-clicks-update)).

**Low-competition method (Ahrefs):** search `[thing] calculator`, `[format] to [format]`, `[thing] generator` and `[document] template`, and keep keywords with KD ≤ 30. Then check the first page of Google. **If it is full of thin, single-purpose tool pages, a better tool can win. If it is full of long articles, people do not want a tool for that search** ([Ahrefs](https://ahrefs.com/blog/the-free-tools-seo-strategy/)).

### 1.2 Vietnamese: evidence

- In Ahrefs' Vietnam top-100 by organic search, **education sites stand out**: vietjack.com 9.8M, loigiaihay.com 4.2M, ioe.vn 4.5M, trangnguyen.edu.vn 2.5M, vnedu.vn 2.3M, vio.edu.vn 2.2M. **Legal reference sites** are also large: thuvienphapluat.vn 5M, luatvietnam.vn 2M. So are **lottery results** (xsmn.mobi 99.9M), along with smallpdf, ilovepdf and Canva ([Ahrefs Top VN, Dec 2026](https://ahrefstop.com/websites/vietnam)).
- **Dictionaries, calculators and translators: none are in Vietnam's top 100.** The lunar-calendar app lichviet.app shows only ~237K and is falling ([same source](https://ahrefstop.com/websites/vietnam)). The demand is probably spread across many small sites; I could not confirm this.
- **Language learning is active in Vietnam.** Similarweb's trending dictionary and encyclopedia list for Vietnam includes Chinese and Japanese learning sites (tiengtrungnihao.com, tiengnhatdongian.com) and pronunciation tools ([Similarweb](https://www.similarweb.com/top-websites/vietnam/reference-materials/dictionaries-and-encyclopedias/trending)).
- **Salary calculators already have strong competitors.** thuvienphapluat.vn ([tool](https://thuvienphapluat.vn/lao-dong-tien-luong/tinh-luong-gross-net.html)) and VietnamWorks ([tool](https://www.vietnamworks.com/tinh-luong-gross-net)) both host gross↔net salary calculators, on very high-authority domains.
- **Gap:** I could not find a public source for monthly search volumes of Vietnamese keywords. Before building, check them for free in **Google Keyword Planner** (needs a Google Ads account; no ad spend required).
- **Rules to avoid:** lottery traffic is huge, but it is gambling-related (AdSense restricts it), so stay away. Homework answers and exam help run into AdSense's ["enabling dishonest behavior"](https://support.google.com/adsense/answer/10502938?hl=en) rule, which bans "paper-writing or exam-taking services". Teach the user; do not do the work for them.

---

## 2. Making money from ads

### 2.1 AdSense rules that matter for tool sites and AI output, with lessons from the two flagged sites

| Policy | Official wording | What it means for CozyPlay |
|---|---|---|
| Inventory value | No Google ads on screens "without publisher-content or with low-value content", "under construction", or "used for alerts, navigation or other behavioral purposes". Examples: Thank You, Exit and Error pages; apps where the user looks away from the screen (a flashlight app); "automatically generated content without manual review or curation" ([Google](https://support.google.com/publisherpolicies/answer/11112688)) | A **full-screen game canvas, timer, dice roller or AI output screen with little text around it is a "screen without publisher content."** Put no ad units on play, result, loading or error screens. Put ads on pages that have real text. |
| Replicated content | Bans "mirroring, framing, scraping or rewriting … without adding value", "automatically generated content without manual review or curation", and sites built to embed other people's media ([Google](https://support.google.com/publisherpolicies/answer/11190248?hl=en)) | Mass-produced AI pages, or pages built from scraped data, are a direct violation. Any AI-written page must be reviewed and edited by a person. |
| Insufficient content | Sites that are mostly images or video, or "only a template with very little content", may not be approved. Google advises "original and relevant content" and asking yourself what makes your pages unique ([Google AdSense blog](https://blog.google/products/adsense/how-to-address-insufficient-content/?m=0)) | Games and tools are mostly canvas and template. Text has to be added on purpose. |
| Enabling dishonest behavior | Bans "sale or distribution of term papers, paper-writing or exam-taking services" and fake documents ([Google](https://support.google.com/adsense/answer/10502938?hl=en)) | **Do not build an "AI essay writer", a homework-answer bot or a fake-document generator.** Coaching and feedback tools are fine. |
| Site eligibility | Since 20 Mar 2023, only domains, subdomains of platforms on the Public Suffix List, or partner-managed sites can be added ([Google](https://support.google.com/adsense/answer/12170421)). Reviews take "a few days" up to "2–4 weeks" ([Google](https://support.google.com/adsense/answer/9061852)) | One developer reports `*.vercel.app` sites being refused ([dev.to](https://dev.to/morinaga/why-google-adsense-will-not-approve-a-vercelapp-site-110b); anecdotal). Whether `pages.dev`, `vercel.app` and `fly.dev` are on the Public Suffix List could not be checked here (the list download was blocked). **Recommendation: put each new property on its own custom domain.** It costs about USD 10 a year, protects the brand, and Raptive and others expect it. |

**Lessons for the flagged sites ("Low value content" and "ads on screens without publisher content"):**
1. **Every page with ads needs real text that a person would want to read.** Write it yourself: how to use the tool, how the calculation works with a worked example, edge cases, an FAQ, and sources. Keep the tool itself in the page's HTML, not inside an iframe ([Ahrefs](https://ahrefs.com/blog/the-free-tools-seo-strategy/)).
2. **Turn ads off on screens that are only interactive:** full-screen play, results overlays, "thinking…" or loading states, 404 pages, legal pages, and anything shown while the AI is down. Auto ads should exclude these pages, or use manual ad units placed only in the text sections.
3. **Build the content first, then ask for review.** A dev-tools site with 65+ tools and FAQs was still refused for low value content. The owner blamed site age and low traffic ([dev.to](https://dev.to/bdubs/i-applied-for-adsense-and-got-rejected-for-low-value-content-hog)); that is their guess, not Google's stated reason. In practice: launch without ads, get it indexed in Search Console, gather some organic traffic, then request review.
4. **About, Contact and Privacy pages, clear navigation, and no "coming soon" pages** (the "under construction" rule).
5. **For AI-generated text:** a person reviews it before it is published as a page. Live AI output shown to one user is a tool result, not publisher content, so do not surround it with ads.

### 2.2 Realistic revenue per thousand pageviews (RPM)

| Source | Figure | Reliability |
|---|---|---|
| [MonetizeMore](https://www.monetizemore.com/blog/website-ad-revenue) | US / English-speaking RPM **$4.59–$6.15**. Finance sites "usually the highest in the range $30–$50". Tier-3 countries (India, Pakistan, Bangladesh) "significantly lower", with no figure given | Ad-tech vendor |
| [WeForAds](https://weforads.com/blog/ad-revenue-benchmarks-2026/) | US page RPM: finance $15–40, tech/SaaS $10–25, health $8–18, gaming/entertainment $5–12, news $5–10. Multipliers versus US: **India 0.05–0.15x, Southeast Asia (Vietnam, Philippines, Indonesia) 0.08–0.2x**, UK/Australia/Germany 0.7–0.9x | Vendor, method not stated, assumes header bidding. Treat as rough. |
| [Indie Hackers](https://www.indiehackers.com/post/i-built-a-free-no-login-tools-site-and-it-quietly-made-90-with-adsense-this-month-842b010af3) | Small developer-tools site: ~$14 page RPM, ~$87 on ~3.25K pageviews in about 18 days | One self-report |
| [Indie Hackers](https://www.indiehackers.com/post/adsense-is-earning-far-less-than-i-expected-how-do-you-decide-whether-a-small-tool-site-deserves-more-of-your-time-283156a7ed) | Mouse-polling-rate tester: AdSense "much lower than I expected", because users finish one task and leave | Anecdote, but it shows the typical problem with tool sites |

**(estimate)** With plain AdSense: an English tool site with mostly US/UK/Canada/Australia traffic might earn **about $3–10 per 1,000 pageviews**. A Vietnamese-language site might earn **about $0.3–1.5**. That is the US range multiplied by the Southeast Asia factor above, so the spread is wide. **At 100K pageviews a month, that is about $300–1,000 for English and about $30–150 for Vietnamese.** Treat these as orders of magnitude, not forecasts.

### 2.3 Other ways to earn

| Option | Entry requirements | Notes |
|---|---|---|
| **Ezoic** | [No minimum pageviews for new sign-ups](https://ppc.land/is-your-site-finally-ready-the-new-math-behind-premium-ad-network-approvals/) (it used to be 10K) | An option if AdSense keeps rejecting. It slows pages and adds layout work. |
| **Journey by Mediavine** | [≥5,000 sessions/mo from the US, UK, Canada, Australia, Germany, France or the Netherlands; domain ≥4 months old; original content](https://www.mediavine.com/?p=19304) (one secondary source says 10,000; the official page says 5,000) | Only realistic for English sites aimed at those countries. |
| **Mediavine** | [≥$5,000 a year in ad revenue](https://www.mediavine.com/?p=19304) | Later. |
| **Raptive** | [25K pageviews/mo; ≥50% of traffic from US/UK/Canada/New Zealand/Australia (40% at 100K+); domain ≥6 months old](https://ppc.land/is-your-site-finally-ready-the-new-math-behind-premium-ad-network-approvals/) | Later. |
| **Affiliate** | — | Suits niche tools well: for example, a dice roller linking to dice and board games, or a calculator linking to bank and insurance products in Vietnam. Disclose affiliation. |
| **Freemium** | — | iLovePDF uses [free tools plus a modest subscription](https://yourstory.com/2026/02/ilovepdf-beats-amazon-india-traffic). The local AI suits a model of "N free AI requests a day, more for logged-in or paying users." |

---

## 3. How tools get users

| Channel | Evidence | Verdict for a new site |
|---|---|---|
| **SEO with long-tail tool pages** | Ahrefs' method in section 1.1. Google's spam policies (from March 2024) target **scaled content abuse**, meaning many pages produced mainly to rank, with or without AI ([Google Search Central](https://developers.google.com/search/blog/2024/03/core-update-spam-policies); I could not fetch the page body, so this is from the title and general coverage) | **The main channel, but slow** (months). Programmatic pages are acceptable only when each one has its own data or calculation. For example, "cups to grams for *flour*" uses that ingredient's real density; "N cities × the same sentence" does not. One programmatic AI directory self-reported a peak of ~200K clicks a month that fell to ~50K, and the author called it "hard to … monetize long term" ([Indie Hackers](https://www.indiehackers.com/post/how-i-used-ai-seo-to-hit-200k-monthly-clicks-from-google-side-project-breakdown-342edb179d)). |
| **Product Hunt** | A solo founder ranked #8 for the day and got ~50 users in 24 hours. The surge was gone within a week, and visitors were "serial testers" ([Indie Hackers](https://www.indiehackers.com/post/what-i-learned-getting-my-first-50-users-from-product-hunt-and-why-the-next-500-feel-impossible-73eac1a6b8)) | A one-off spike plus a backlink. Not a lasting source of visitors. |
| **Reddit** | Sitewide: no outright ban on self-promotion. The ~90/10 guideline applies (90% genuine participation, 10% promotion). Build account history for 2–4 weeks first. Friendlier subreddits: r/SideProject, r/IMadeThis. Restrictive: r/SEO, r/Entrepreneur ([RedShip, vendor](https://redship.io/blog/reddit-self-promotion-rules-2026)) | **Best for niche hobby tools**: post the dice toolkit in tabletop subreddits *where the rules allow it*. |
| **AI directories (There's An AI For That, etc.)** | The listing page was blocked when I tried to fetch it, so no data | Cheap backlinks. Traffic from them is unproven. |
| **Chrome Web Store** | A solo developer with 17 extensions reached ~350 users in total. Reddit posts and translating listings into 8 languages helped; "publish and hope" and paid ads did not ([dev.to](https://dev.to/ktg0215/i-built-17-chrome-extensions-as-a-solo-developer-heres-what-i-learned-22h0)) | Useful as a second way into a tool that already exists. Not an ad channel: extensions cannot show AdSense. |
| **PWA / app stores** | — | A PWA (manifest plus service worker) is cheap and makes return visits easier ("add to home screen"). AdSense units inside a PWA still follow the screen-content rules. Native app stores would mean AdMob and different rules; not recommended now. |
| **Vietnamese channels** | — | Facebook groups (teachers, parents, accountants, IELTS learners) and Zalo are where Vietnamese users actually share tools (based on general knowledge of the market, not a sourced figure). |

---

## 4. Can the local AI serve the public?

### 4.1 Threat picture (why "just open the Ollama port" is dangerous)
- Cisco Talos found [>1,100 exposed Ollama servers within 10 minutes using Shodan. Attackers can use the model for free, extract parameters, jailbreak it, or load poisoned models](https://www.theregister.com/2025/09/02/exposed_ollama_servers_insecure_research/).
- Rapid7 (Nov 2026) found 7,675 exposed servers. **54.8% showed signs of strangers using them**, such as "I was here" marker models and models pulled from unofficial sources. Some had file-path probes aimed at password files and cloud credentials. Ollama's local API has **no authentication by default**. Run **≥0.17.1** (CVE-2026-7482). Set `OLLAMA_NO_CLOUD=1`. Bind to localhost ([CSA research note](https://labs.cloudsecurityalliance.org/research/csa-research-note-exposed-ollama-third-party-occupation-2026/)).

### 4.2 Ways to expose it

| Option | Facts | Fit |
|---|---|---|
| **Cloudflare Tunnel + Access** | `cloudflared` makes only outbound connections, so no router ports are opened. Zero Trust is free for up to 50 users ([guide](https://somethinghitme.com/2026/01/04/cloudflare-tunnels-and-access-controls/)). **Service tokens** let a Worker authenticate by sending `CF-Access-Client-Id` and `CF-Access-Client-Secret` headers under a "Service Auth" policy. Strict mode returns 401/403 instead of a login page ([Cloudflare docs](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/)). Proxy read timeout is **125 s** (error 524) ([Cloudflare](https://developers.cloudflare.com/fundamentals/reference/connection-limits/index.md)) | **Recommended.** The owner already uses Cloudflare. Stream responses token by token and cap response length so requests stay well under 125 s. |
| **Tailscale Funnel** | Only ports 443, 8443 and 10000. Bandwidth limits that cannot be changed. Must use a `*.ts.net` name. Beta ([Tailscale](https://tailscale.com/kb/1223/tailscale-funnel)) | Fine for a demo. No custom domain and no Worker-style gate in front. |
| **ngrok free** | 1 GB/month data out, 20,000 HTTP requests a month, a warning page in browsers unless a special header is sent, no custom domain ([ngrok](https://ngrok.com/docs/pricing-limits/free-plan-limits)) | Too limited for public traffic. |
| **Port-forward + reverse proxy (Caddy/Nginx)** | — | Exposes the home IP. Vietnamese home connections often sit behind carrier NAT (common, not verified here). Not recommended. |

### 4.3 Recommended architecture

```
Browser (static site on Cloudflare Pages)
   │  POST /api/ai  (with Turnstile token, plus a session ID kept in localStorage)
   ▼
Pages Function / Worker  "AI gateway"
   • checks the Turnstile token (stops bots)
   • rate-limit binding: e.g. 5 requests/min per session (10 s or 60 s windows)
   • daily quota per session/IP-hash stored in D1 or KV; overall cap per day
   • fixed system prompt per tool; user input length cap (e.g. 2,000 characters);
     max_tokens cap; only fixed task templates, never a free-form proxy
   • answer cache in KV, keyed on a hash of (tool, normalized input)
   • health check: reads KV "local_ai_up" (written by a heartbeat cron)
   ├── local AI up?  → fetch https://ai.<domain> with Access service-token headers
   │                     ▼
   │            Cloudflare Access (Service Auth, strict)  →  Tunnel  →  home PC
   │                     cloudflared → llama-server / vLLM / Ollama on 127.0.0.1 only
   ├── local AI down? → Workers AI fallback (10k free Neurons/day; then paid)
   └── both down / quota hit → "AI is resting" with a no-AI version of the tool
```

- **Rate-limit binding facts:** windows can only be 10 s or 60 s. Counts are kept per Cloudflare location and are approximate. Cloudflare advises keying on user, session or API key rather than IP address. For one exact global limit, it points to Durable Objects ([Cloudflare](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)).
- **Workers AI fallback cost:** free 10,000 Neurons a day, then $0.011 per 1,000 Neurons. `llama-3.1-8b-instruct-fp8-fast` costs $0.045 input / $0.384 output per million tokens; `qwen3-30b-a3b-fp8` costs $0.051 / $0.335 ([Cloudflare](https://developers.cloudflare.com/workers-ai/platform/pricing/)). **(estimate)** 10,000 answers of ~300 tokens is ~3M output tokens, or about **$1–2.50**. The fallback is cheap enough that the local PC is a cost saver, not a requirement.
- **Prompt injection and abuse:** treat user text as untrusted. Do not give the model tools, URLs or secrets. Keep each tool's prompt narrow (for example, "correct this sentence and explain in Vietnamese"). Use a short blocklist and moderation step on the output. Log hashes rather than raw text. Never stream unreviewed AI output into indexable pages.
- **When the PC sleeps:** design so that **AI is an extra, never required**. Every AI tool also has a deterministic version (rules, lookup tables, curated lists), so the page is still useful and AdSense-safe. Set PC power to "never sleep" during chosen hours and publish those hours in the UI. **(estimate)** A 350 W system running 12 h a day is about 126 kWh a month. Vietnamese household electricity prices are tiered, so check the EVN bill. This could not be priced reliably here.

### 4.4 Capacity

| Data | Source |
|---|---|
| llama.cpp, Llama-2-7B Q4_0, generating one stream: **RTX 3060 12GB ~76 tok/s, RTX 3090 ~160, RTX 4090 ~189, RTX 5090 ~300** | [llama.cpp CUDA benchmark thread](https://github.com/ggml-org/llama.cpp/discussions/15013) |
| A100-40GB, Llama-3.1-8B fp16: **vLLM peak 793 tok/s total vs Ollama 41 tok/s at default settings** (Ollama allows 4 parallel requests by default). P99 latency at peak: vLLM 80 ms, Ollama 673 ms. Red Hat's conclusion: Ollama suits single users; vLLM suits concurrent load | [Red Hat](https://developers.redhat.com/articles/2025/08/08/ollama-vs-vllm-deep-dive-performance-benchmarking) |

**(estimate)** A typical tool answer is ~250–400 output tokens. On one RTX 3090/4090 class GPU with an 8B model at 4-bit, one request takes about 2–4 s. With llama.cpp parallel slots or vLLM batching, total throughput might reach a few hundred tokens a second, which is **about 0.5–2 answers per second, or roughly 2,000–7,000 answers an hour**. A 14B model roughly halves that. This depends on the actual GPU, which I do not know. **Benchmark the owner's machine before launch.** Use **llama-server (llama.cpp) or vLLM rather than Ollama** for public traffic, or at least raise `OLLAMA_NUM_PARALLEL`. With a cache and daily quotas, this is enough for a site with tens of thousands of daily visitors where only a few percent use the AI.

### 4.5 Legal and policy

- **Model licenses (as read 25 Nov 2026, [Beri](https://www.beri.net/article/open-weight-model-licenses-llama-gemma-4-apache-2-0-qwen-gpt-oss-mau-acceptable-use-checklist)):**
  - Apache 2.0, simplest for commercial use: **Qwen3**, **Gemma 4**, **gpt-oss**, **Mistral Small 3.1**.
  - Llama 4: must show "Built with Llama", follow Meta's acceptable use policy, and get a separate license above 700M monthly active users.
  - Gemma 3 and earlier: Gemma Terms with restrictions that carry over to products.
  - Qwen2.5-72B: its own license.
  - Mistral's Non-Production License: no commercial use.
  - **Choose Qwen3 or Gemma 4 (Apache 2.0).** Qwen also has relatively strong Vietnamese (my general knowledge, not benchmarked here). Check the license in each model's own repository.
- **Vietnam, Personal Data Protection Law (Law No. 91/2025/QH15), in force 1 Jan 2026:**
  - Consent-based.
  - Fines up to VND 3 billion. For cross-border transfer violations, up to 5% of the previous year's revenue.
  - Household and micro businesses are exempt from some duties, but **not if they process sensitive data or data about large numbers of people** ([Tilleke & Gibbins](https://www.tilleke.com/insights/vietnams-new-personal-data-protection-law-a-closer-look/13/)).
  - In practice: no accounts at first, do not store prompts (or store them hashed or short-lived), keep a privacy policy, and get consent for ad cookies.
- **Vietnam, AI Law (Law No. 134/2025/QH15), in force 1 Mar 2026:**
  - Users must be clearly told when they are dealing with an AI system.
  - AI-generated audio, images and video need machine-readable labels.
  - Risk tiers apply. A writing coach or name generator would most likely be low risk (my reading).
  - Grace periods until 1 Mar 2027 in general, and 1 Sep 2027 for education, health and finance ([Duane Morris](https://blogs.duanemorris.com/vietnam/2026/03/03/vietnam-the-first-law-on-artificial-intelligence-what-you-must-know/)).
  - In practice: put an "AI-generated" label on every AI answer, and do not build anything that imitates real people.
- This is not legal advice. For anything at scale, ask a Vietnamese lawyer.

---

## 5. Concepts

### 5.1 Scoring (1 = poor, 5 = best; for AI cost, 5 = no AI needed)

| # | Concept | Lang | Traffic | Ad RPM | AdSense safety | Build ease | AI cost | Competition (5 = low) | Total |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Tabletop toolkit**: 3D dice roller, probability calc, initiative tracker, name/NPC/loot generators | EN | 4 | 4 | 4 | 4 | 4 | 3 | **27** |
| 2 | **English writing coach for Vietnamese learners** (sentence fixer with Vietnamese explanations, IELTS feedback, word lists) | VI | 4 | 2 | 3 | 3 | 2 | 3 | **19** |
| 3 | **Vietnamese money calculators** (gross↔net 2026, personal income tax, social insurance payouts, loan and savings interest) | VI | 4 | 3 | 5 | 4 | 5 | 2 | **23** |
| 4 | Ingredient-specific cooking converter (cups↔grams per ingredient, pan size, scaling) | EN | 4 | 4 | 4 | 4 | 5 | 2 | **23** |
| 5 | Niche trade calculators (deck, concrete, tile, paint, aquarium, 3D-print cost) | EN | 3 | 4 | 5 | 4 | 5 | 3 | **24** |
| 6 | Printable worksheet generators (math drills, handwriting sheets; also Vietnamese handwriting practice sheets) | EN+VI | 3 | 3 | 4 | 3 | 5 | 3 | **21** |
| 7 | Vietnamese diacritics restorer and Telex/VNI converter (AI optional) | VI | 2 | 2 | 3 | 3 | 3 | 4 | **19** |
| 8 | Vietnamese baby-name meanings and Hán-Việt name dictionary (curated data, AI for explanations) | VI | 3 | 2 | 4 | 3 | 4 | 3 | **19** |
| 9 | Vietnamese exam score and admission-point calculator (seasonal) | VI | 4 (seasonal) | 2 | 4 | 4 | 5 | 2 | **21** |
| 10 | Client-side image tools (HEIC→JPG, compress, resize) | EN | 5 | 2 | 3 | 4 | 5 | 1 | **20** |
| 11 | Developer converters (yaml/json/csv, regex tester) | EN | 3 | 3 | 3 | 5 | 5 | 1 | **20** |
| 12 | 3D room/furniture layout planner (three.js) | EN | 3 | 4 | 3 | 2 | 5 | 3 | **20** |
| 13 | Generic Vietnamese AI writer or summarizer | VI | 2 | 2 | 2 | 4 | 1 | 1 | **12** |
| 14 | Pomodoro / study-timer PWA | EN+VI | 3 | 2 | **1** (screen where the user looks away) | 5 | 5 | 1 | **17** |
| 15 | Homework-answer AI | VI | 5 | 2 | **1** (dishonest-behavior rule) | 3 | 1 | 2 | **14 — reject** |

The traffic and competition scores are judgments based on section 1, not measurements. Validate the top choices with Keyword Planner and an Ahrefs or Semrush free check before building.

### 5.2 Why not simply the highest total?
Concepts #5 and #4 score well but have no link to the studio. #1 reuses the three.js and game-feel strengths, fits a cozy game studio's brand, and its users come back every game night. #3 needs no AI and serves the owner's home market. #2 is the only concept where the **local AI is the product**. It is included as the AI bet, with an honest warning about its revenue.

### 5.3 Top 3 in detail

#### #1 Tabletop toolkit (English)
- **Pitch:** "Roll real 3D dice in your browser, and get the odds, names and loot for tonight's game."
- **Audience:** tabletop role-playing and board-game players in the US, UK, Canada and Australia.
- **Keywords:** "dice roller" has 392K searches a month and calculator.net ranks #1 ([Ahrefs Top](https://ahrefstop.com/websites/calculator.net)). Long tail to verify: "d20 roller", "roll 4d6 drop lowest", "dnd stat roller", "dice probability calculator", "fantasy tavern name generator", "dnd npc name generator". Ahrefs shows name generators as low-difficulty ("band name generator", KD 7; [Ahrefs](https://ahrefs.com/blog/the-free-tools-seo-strategy/)).
- **Page structure (passes the publisher-content test):**
  - One URL per tool (`/dice/d20/`, `/dice/4d6-drop-lowest/`, `/probability/`, `/generators/tavern-names/`).
  - Each page has the tool at the top, then **400–900 words of original text**: how the rules work, a probability table computed by code and checked by hand, worked examples, common house rules, an FAQ.
  - **Ads only in the text sections, never on the full-screen roll view.**
  - Generators work from **curated word lists made by the studio**. The local AI adds an optional "describe this NPC" button. Outputs are never published as indexable pages.
- **AI dependency:** low. Fallback means curated tables only.
- **Growth plan:**
  1. Ship 10–15 strong pages, launch with no ads, and submit to Search Console.
  2. Post in relevant subreddits where the rules allow it (90/10 participation). Do a Product Hunt launch for the backlink.
  3. Add a PWA so users can "add to home screen".
  4. Later: dice-set affiliate links, and Journey by Mediavine once there are ≥5K tier-1 sessions a month.
- **Risks:**
  - Google shows its own dice roller at the top of results for generic "roll a die" searches (common knowledge; I did not check today's results page).
  - The roll screen itself is "no publisher content", so ads must stay off it.
  - Hasbro/Wizards trademark: say "5e-compatible" or similar and never use "D&D" branding as if official. That fits the "misleading representation" rule ([Google](https://support.google.com/adsense/answer/10502938?hl=en)).
  - The gaming/entertainment RPM range ($5–12 US, [WeForAds](https://weforads.com/blog/ad-revenue-benchmarks-2026/)) comes from a vendor.

#### #2 Vietnamese money and paperwork calculators (no AI)
- **Pitch:** "Calculate take-home salary, personal income tax and social insurance under 2026 rules, with the legal basis cited and explained in plain Vietnamese."
- **Audience:** Vietnamese employees, HR staff and accountants. **Keywords (verify the volumes):** "tính lương gross sang net", "tính thuế TNCN 2026", "BHXH một lần", "tính lãi vay ngân hàng", "lãi suất tiết kiệm".
- **Page structure:**
  - Calculator at the top.
  - A breakdown table showing every deduction step.
  - **A section on the legal basis** (law and decree numbers, with an effective date and a "last checked" date).
  - Three worked examples.
  - An FAQ.
  - A changelog of rule changes.
  - Ads go in the explanation sections.
- **Growth:**
  - Search, plus seasonal pushes: tax settlement season, and changes to the minimum wage or family deduction.
  - Share in HR and accounting Facebook groups.
  - Affiliate links to bank and loan products (check the rules for financial products).
- **Risks:**
  - **Strong existing competitors** on very high-authority sites: thuvienphapluat ([tool](https://thuvienphapluat.vn/lao-dong-tien-luong/tinh-luong-gross-net.html)), VietnamWorks ([tool](https://www.vietnamworks.com/tinh-luong-gross-net)), and TopCV.
  - Low Vietnamese RPM (0.08–0.2x US; [WeForAds](https://weforads.com/blog/ad-revenue-benchmarks-2026/)).
  - A wrong calculation hurts trust. This is "money" content where Google expects high quality, and the rules must be kept up to date.
- **Why it still ranks #2:** zero AI cost, deterministic and safe for AdSense, and the owner can judge Vietnamese content quality himself.

#### #3 English writing coach for Vietnamese learners (local AI is the product)
- **Pitch:** "Paste an English sentence or paragraph. See your mistakes and get the explanation in Vietnamese, plus 3 exercises to practise."
- **Audience:** Vietnamese students and IELTS candidates. Education is the largest tool-like category in Vietnam's top 100 (vietjack 9.8M, loigiaihay 4.2M; [Ahrefs Top VN](https://ahrefstop.com/websites/vietnam)).
- **Keywords (verify):** "sửa ngữ pháp tiếng Anh", "kiểm tra ngữ pháp tiếng Anh", "chấm IELTS writing", "cách dùng [word]".
- **Page structure (passes the publisher-content test):**
  - The AI box is just one widget on **studio-written grammar lesson pages**, for example one page per grammar point: present perfect versus past simple, articles a/an/the, and so on. Each has an explanation, examples and common Vietnamese-speaker mistakes, written and reviewed by a person.
  - **No ads beside the AI output panel.** Ads go in the lesson text.
  - Every answer carries the label "Phản hồi do AI tạo" ("AI-generated feedback"), as the Vietnamese AI Law requires.
  - **No "write my essay" feature** (AdSense dishonest-behavior rule).
- **AI dependency:** high. Fallback: the lessons and a rule-based checklist. Workers AI covers outages cheaply (section 4.3). Daily quotas per session (for example 20 checks a day).
- **Growth:**
  - Facebook and Zalo IELTS study groups, and teachers who use it in class.
  - Search, through the lesson pages.
  - Later, freemium: a small paid tier (for example via MoMo or VNPay) for unlimited IELTS feedback.
- **Risks:**
  - Quality of a 7–14B model on English correction with Vietnamese explanations. **Test Qwen3 and Gemma 4 on 100 real learner sentences before committing.**
  - ChatGPT and Gemini are free and good at this.
  - Low Vietnamese RPM, so ads alone will probably not pay for it. A paid tier is likely needed.
  - Inputs from minors: under the data-protection law, children's data needs parental consent, so store nothing.

---

## 6. Recommended next steps (for owner approval)
1. Put each new property on its own **custom domain**. Plan no AdSense ad units on play, tool, output or error screens. Fix the two flagged sites the same way: add written pages, and remove ads from game canvases and empty screens.
2. Validate keywords for #1 and #2 with Keyword Planner and a first-page check (one evening of work).
3. Benchmark the home GPU with llama-server and Qwen3-8B/14B at Q4: tokens/s at 1 and 4 concurrent requests, and quality on 100 learner sentences.
4. Build #1 as an MVP (no AI): about 10 pages, launch without ads, request review after indexing and some traffic.

## 7. Gaps and blocked sources
- Google's spam-policy blog post and its AI-content guidance page: the page body was not retrieved (truncated or blocked by robots.txt). Spam-policy statements above rely on the post's title and are not quoted from it.
- The There's An AI For That launch page, BlackHatWorld threads and one markaicode benchmark could not be fetched.
- No public source was found for monthly volumes of Vietnamese keywords, or for website RPM specific to Vietnam (only multipliers from vendors).
- The Public Suffix List could not be downloaded to check whether pages.dev, vercel.app and fly.dev are listed.
- The owner's GPU model, home connection and electricity cost are unknown, so capacity and running-cost figures are estimates.
