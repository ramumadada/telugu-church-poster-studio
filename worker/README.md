# $0/Month Cloudflare Worker & Free GenAI Showcase Backend

This Cloudflare Worker serves:
1. **Static PWA Assets (`dist/`)** via Cloudflare Workers with Static Assets (`run_worker_first = ["/api/*"]`), so static page loads, Telugu fonts, and Bible JSON incur **0 Worker invocations**.
2. **Daily Seasonal & Liturgical Showcase (`GET /api/daily-showcase`)** powered by a daily Cron Trigger (`5 0 * * *`, 00:05 UTC / 05:35 IST) + Cloudflare KV (`DAILY_SHOWCASE_KV`) + deterministic Telugu church calendar fallback.
3. **Concept-to-Poster GenAI Enrichment (`POST /api/generate-concept`)** with optional zero-secret Workers AI and optional per-request BYO Gemini key (`x-user-gemini-key`).
4. **Health & Provider Status (`GET /api/health`)** returning boolean provider flags only (never secret values).

## Free GenAI Cascade Order ($0/month)

1. **Google Gemini Free Tier** (`GEMINI_API_KEY` or user `x-user-gemini-key` header)  
   - Uses the Interactions REST API (`POST https://generativelanguage.googleapis.com/v1beta/interactions`) with `store: false` and structured JSON `response_format`.  
   - Primary model: `gemini-3.5-flash-lite` -> Fallback: `gemini-3.8-flash`.  
   - Free key: <https://aistudio.google.com/apikey>
2. **Cloudflare Workers AI** (`env.AI` binding — **zero external API key required**)  
   - Model: `@cf/aisingapore/gemma-sea-lion-v4-27b-it` (included in Cloudflare's Free Plan daily Neurons allowance).
3. **Groq Free Tier** (`GROQ_API_KEY`)  
   - Model: `openai/gpt-oss-20b`.  
   - Free key: <https://console.groq.com/keys>
4. **OpenRouter Free Router** (`OPENROUTER_API_KEY`)  
   - Model: `openrouter/free` (`provider: { require_parameters: true }`).  
   - Free key: <https://openrouter.ai/keys>
5. **Deterministic Offline Calendar**  
   - Zero-API built-in liturgical calendar (`src/lib/showcase/dailyCalendar.ts`) with Gregorian Easter Computus and 12 Telugu/English seasons.

## Setup & Deployment (Free Plan)

```bash
# 1. Create a KV namespace for daily showcase caching
npx wrangler kv namespace create DAILY_SHOWCASE_KV
npx wrangler kv namespace create DAILY_SHOWCASE_KV --preview
# Update `id` and `preview_id` in wrangler.toml

# 2. (Optional) Add free-tier API secrets — never commit these!
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put GROQ_API_KEY
npx wrangler secret put OPENROUTER_API_KEY

# 3. Build frontend assets & deploy Worker + Assets + Cron Trigger
npm run build
npx wrangler deploy
```

## Automated GitHub Actions CI/CD

[`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) runs `npm ci`, `npm run typecheck`, `npm test`, and `npm run build` on pushes/PRs targeting `main`.  
Add repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` under **GitHub -> Settings -> Secrets and variables -> Actions** to enable automatic deployment on push to `main`.

## Local Development

```bash
cp .dev.vars.example .dev.vars
# Add any optional free keys to .dev.vars (git-ignored)
npm run build
npx wrangler dev
```
