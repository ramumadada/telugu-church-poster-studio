# తెలుగు చర్చి పోస్టర్ స్టూడియో | Telugu Church Poster Studio

Free, mobile-first, zero-backend **Telugu Unicode church poster & WhatsApp flyer generator** engineered for Android Chrome (`91.65%` India mobile browser share), budget Android 11–13+ handsets, and static edge hosting on **Cloudflare Pages** (`$0/month` unmetered static bandwidth).

## Key Features (MVP #1)
- **9 Culturally Authentic Templates**:
  1. Sunday Worship (`ఆదివారం ఆరాధన`)
  2. Friday Fasting Prayer (`ఉపవాస ప్రార్థన`)
  3. All-Night Prayer (`రాత్రి ప్రార్థన`)
  4. House Dedication (`గృహ ప్రతిష్ట`)
  5. Revival / Gospel Meeting (`సువార్త సభలు`)
  6. VBS Announcement (`VBS వేసవి బైబిల్ పాఠశాల`)
  7. Member Birthday Blessing (`పుట్టినరోజు శుభాకాంక్షలు`)
  8. Condolence / Memorial Card (`ప్రభువు నందు నిద్రించిన...`, defaults to Dignified Slate with footer credit disabled)
  9. Sunday Sermon Takeaway (`ఆదివారం వాక్య సారాంశం` — 3 main points + weekly application card)
- **Form-Driven Structured Editor**: Built for 6-inch mobile screens—choose template, edit 4–6 fields, switch color themes, and export with locked typography hierarchy and WhatsApp safe zones.
- **Built-In Phonetic Telugu & Voice Typing (`te-IN` / `en-IN`)**: Offline-first deterministic English-to-Telugu transliteration with Christian liturgy vocabulary + optional online candidate ranking, NFC normalization preserving ZWJ/ZWNJ, `Intl.Segmenter` grapheme wrapping (zero broken conjuncts like `క్ష`, `శ్రీ`, `త్ర`, `జ్ఞ`, `ప్ర`, `స్త్రీ`), plus Chrome/Edge Web Speech Telugu Voice Typing (`te-IN` & `en-IN` Tenglish-to-Telugu) with STT polishing and caret-safe insertion directly inside the Phonetic Telugu Bar and Concept-to-Poster Studio.
- **Concept-to-Poster Studio (Zero-Key Free APIs + Offline Fallback)**: Type or dictate any church event concept in Telugu, Tenglish, or English (or tap 12 quick presets) to generate matching A/B posters using free **MyMemory** translation, **Datamuse** semantic keyword expansion, local 66-book **IRV Telugu + KJV** Bible matching, and **Wikimedia Commons / Lorem Picsum** backdrops.
- **Self-Hosted Telugu WOFF2 Typography**: SIL OFL 1.1 fonts (`Anek Telugu`, `Noto Sans Telugu`, `Ramabhadra`, `Mandali`, `Peddana`) bundled in `public/fonts/` for offline rendering via explicit `document.fonts.load(...)` + single unsplit `fillText` canvas lines.
- **Offline 66-Book Bible Picker**: Open CC BY-SA 4.0 **Indian Revised Version (IRV) Telugu (2019)** + Public Domain **KJV** split into lazy-loaded per-book JSONs (`public/bible/`), 36 curated template presets, phonetic reference search (`yohanu 3:16`, `keerthana 23`), and a custom BSI verse paste box.
- **"My Church Brand" IndexedDB Vault & JSON Backup**: Save church name, logo, pastor portrait (`circle` / `arch` / `rounded` / `oval` / `octagon` / `polaroid` frame + `దైవజనులు` honorific), timings, address, and phone locally with client-side image compression and 1-tap JSON export/restore.
- **Free Background Studio (Offline + Zero-Key CORS APIs)**: 8 built-in offline SVG scenic backdrops plus zero-API-key CORS search & import from Wikimedia Commons (CC / Public Domain) and Lorem Picsum scenic streams, safely compressed locally so canvas export stays untainted.
- **Daily Seasonal Event Showcase & Cloudflare Worker Cron (`worker/`)**: Built-in 12-season Christian & Indian Church calendar (Christmas/Advent, Watchnight/New Year, Republic Day, Lent/Good Friday, Easter, Pentecost, VBS, Independence Day, Harvest Thanksgiving, and weekly Worship) generating daily ready-to-use "Fake Preview" sample posters across 5 layout styles. Click any preview to customize photos, church details, and timings. Optionally deploy the `$0/month` Cloudflare Worker (`worker/index.ts`, daily `00:05 UTC` Cron + KV cache + Free GenAI cascade via Gemini `gemini-3.5-flash-lite` Interactions API, Cloudflare Workers AI, Groq, or OpenRouter — see [worker/README.md](worker/README.md)).
- **5 Poster Design Layouts, 12 Ready Filters & 10/9 Optimal Frames**: Switch layout styles (`Classic Sanctuary`, `Modern Split Hero`, `Editorial Glass`, `Minimal Bold Type`, `Festive Ribbon`), 12 time-aware & festive photo filters (`Auto by Time`, `Festive Warm Sparkle`, `Royal Velvet`, `Crisp Daylight HDR`, `Vintage Sepia`, `Golden Hour`, `Cinema Vignette`, `Matte Editorial`, `Midnight Indigo`, `Soft Dawn Glow`, `Monochrome Grace`, `Clean`), 10 outer border frames (including `Bethlehem Star & Rays`, `Resurrection Dawn Halo`, `Royal Gold Filigree`), and 9 portrait frames (including `Double Gold Ring`, `Starburst Crest`).
- **A/B Comparison Studio**: Compare **Option A** vs **Option B** with an interactive **A | B Split** slider, **Side-by-Side** view, **Auto-Suggest B** reasoning generator, **Swap A ↔ B**, and **Download Both A & B** for quick church team review.
- **WhatsApp-Optimized Pre-Rendered Sharing**: Instant `1080×1920` (Status 9:16 with safe-zone guides), `1080×1350` (Group 4:5), and `1080×1080` (Square 1:1) export; PNG or `<1 MB` JPEG; pre-rendered before tap for Chromium Web Share Level 2 (`navigator.share({ files })`) plus automatic download fallback and WebView `"Open in Chrome"` banner.

## Development & Verification
```bash
npm install
npm run typecheck
npm test
npm run test:coverage
npm run build
npm run preview
```

### Data & Font Verification Scripts
- `node scripts/verify-fonts.mjs` — verifies all 7 self-hosted `.woff2` files contain full Telugu Unicode (`U+0C00–U+0C7F`) and Latin glyphs.
- `python scripts/build-bible-data.py` — rebuilds the 66 IRV Telugu + 66 KJV split JSON files and curated presets from open sources.

## Cloudflare Workers / Pages Deployment
- **Static build command**: `npm run build` (`dist/`)
- **Cloudflare Workers with Static Assets + Daily Cron**: Configured via `wrangler.toml` and `worker/README.md` (`npx wrangler deploy`, set free secrets in `.dev.vars` or `npx wrangler secret put`).
- **Headers**: Configured via `public/_headers` (`Permissions-Policy: microphone=(self)`, immutable 1-year caching for `/fonts/*` and `/assets/*`, `no-cache` for `/sw.js` and `/index.html`).

## Licensing & Ethical Commitments
- **100% Free Forever, Zero Ads, No Tracking, FCRA-Safe**: Contains no programmatic ad networks and no foreign donation links.
- **Scripture**: Indian Revised Version (IRV) Telugu - 2019 by Bridge Connectivity Solutions Pvt. Ltd. (CC BY-SA 4.0); English Authorized King James Version (Public Domain).
- **Fonts**: SIL Open Font License 1.1 (`public/fonts/LICENSES.txt`).
