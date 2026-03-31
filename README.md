# Fieldwire — Vercel Deployment Guide

Sports news intelligence platform for South African rugby and football media teams.
Built with Next.js 14, Vercel Postgres, SendGrid, and Claude AI.

---

## Project structure

```
fieldwire-vercel/
├── app/
│   ├── layout.js                        # Root layout + fonts
│   ├── page.js                          # Home page
│   ├── globals.css
│   └── api/
│       ├── news/[sport]/route.js        # GET /api/news/rugby|football
│       ├── subscribers/[sport]/route.js # GET|POST|DELETE /api/subscribers/:sport
│       ├── email/send/route.js          # POST /api/email/send
│       └── cron/morning-digest/route.js # Vercel cron — runs 6am UTC (8am SAST)
├── components/
│   ├── Dashboard.js                     # Main UI (client component)
│   └── Dashboard.module.css
├── lib/
│   ├── db.js                            # Vercel Postgres queries
│   ├── newsService.js                   # NewsAPI + RSS fetching
│   ├── summariseService.js              # Claude AI summarisation
│   └── emailService.js                 # SendGrid HTML digest
├── utils/
│   └── api.js                           # Client-side fetch helpers
├── scripts/
│   └── setupDb.js                       # One-time DB table creation
├── vercel.json                          # Cron schedule + function config
└── next.config.js
```

---

## Step-by-step deployment

### 1. Push to GitHub

```bash
cd fieldwire-vercel
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/fieldwire.git
git push -u origin main
```

### 2. Create Vercel project

1. Go to https://vercel.com → **Add New Project**
2. Import your GitHub repo
3. Framework preset will auto-detect **Next.js** — leave defaults
4. Click **Deploy** (it will fail first time — that's fine, we need to add env vars next)

### 3. Add Vercel Postgres database

1. In your Vercel project dashboard → **Storage** tab
2. Click **Create Database** → choose **Postgres**
3. Name it `fieldwire-db` → click **Create**
4. Vercel automatically injects these env vars into your project:
   - `POSTGRES_URL`
   - `POSTGRES_PRISMA_URL`
   - `POSTGRES_URL_NON_POOLING`
   - `POSTGRES_USER`, `POSTGRES_HOST`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE`

### 4. Add your environment variables

In Vercel project → **Settings** → **Environment Variables**, add:

| Variable | Value | Where to get it |
|---|---|---|
| `NEWS_API_KEY` | your key | https://newsapi.org (free tier ok, or leave blank for RSS-only) |
| `ANTHROPIC_API_KEY` | your key | https://console.anthropic.com |
| `SENDGRID_API_KEY` | your key | https://sendgrid.com |
| `SENDGRID_FROM_EMAIL` | verified@yourdomain.com | Must be verified sender in SendGrid |
| `SENDGRID_FROM_NAME` | Fieldwire News | Any display name |
| `CRON_SECRET` | any random string | Generate: `openssl rand -hex 32` |

### 5. Set up the database table

Pull the Vercel env vars locally and run the setup script:

```bash
# Install Vercel CLI if you haven't
npm i -g vercel

# Link local project to Vercel
vercel link

# Pull env vars (including Postgres connection strings) to .env.local
vercel env pull .env.local

# Install dependencies
npm install

# Create the subscribers table
node scripts/setupDb.js
```

You should see:
```
Setting up Fieldwire database...
✓ subscribers table ready
Database setup complete.
```

### 6. Redeploy

```bash
vercel --prod
```

Or push a commit to `main` — Vercel auto-deploys on every push.

### 7. Verify

- Visit your Vercel URL — the dashboard should load
- Check `/api/news/rugby` returns articles
- Add a subscriber and check `/api/subscribers/rugby`
- Test a manual digest send from the toolbar

---

## Cron job — how it works

`vercel.json` defines:
```json
{
  "crons": [{ "path": "/api/cron/morning-digest", "schedule": "0 6 * * *" }]
}
```

- Runs every day at **06:00 UTC = 08:00 SAST**
- Vercel calls the endpoint with an `Authorization: Bearer <CRON_SECRET>` header
- The route fetches articles, summarises them, and emails each mailing list
- Cron logs are visible in Vercel dashboard → **Functions** → **Logs**

**Cron is only available on Vercel Pro ($20/month).** On the free Hobby plan, cron jobs are supported but limited to once per day — which is exactly what you need. ✓

### Test the cron manually

```bash
curl -X GET https://YOUR-VERCEL-URL.vercel.app/api/cron/morning-digest \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

---

## Local development

```bash
# Pull latest env vars from Vercel (including Postgres)
vercel env pull .env.local

# Run dev server
npm run dev
# → http://localhost:3000
```

The app talks to your real Vercel Postgres database even locally.

---

## Trusted news sources

Configured in `lib/newsService.js`. Modify `TRUSTED_SOURCES` to add/remove:

```js
const TRUSTED_SOURCES = {
  rugby: {
    newsapi: ['bbc-sport', 'espn', ...],
    rss: [
      { label: 'SuperSport Rugby', url: 'https://supersport.com/rss/rugby' },
      { label: 'Kick Off',         url: 'https://www.kickoff.com/feed/' },
      // add more here
    ],
    keywords: 'rugby OR springboks OR ...'
  }
}
```

Any RSS feed works — just add `{ label, url }` to the array.

---

## RSS-only mode (no NewsAPI key)

Leave `NEWS_API_KEY` blank. The system falls back to RSS feeds only — BBC Sport, Planet Rugby, Rugby365, SA Rugby, SuperSport, ESPN FC, Goal.com. All free, no key needed.

---

## Cost breakdown (monthly)

| Service | Free tier | Notes |
|---|---|---|
| Vercel Hobby | Free | Cron once/day ✓, 100GB bandwidth |
| Vercel Postgres | Free | 256MB storage, 60 compute hours |
| NewsAPI | Free (100 req/day) | 12-hourly fetch = 2 req/day — fits free tier |
| Anthropic API | Pay per use | ~$0.50–2/month for daily digests |
| SendGrid | Free (100 emails/day) | Plenty for team use |
| **Total** | **~$0.50–2/month** | Just Anthropic API costs |

---

## Adding subscribers via API

You can also manage subscribers programmatically:

```bash
# Add subscriber to rugby list
curl -X POST https://your-app.vercel.app/api/subscribers/rugby \
  -H "Content-Type: application/json" \
  -d '{"email": "newperson@company.co.za"}'

# List all football subscribers
curl https://your-app.vercel.app/api/subscribers/football

# Remove from rugby list
curl -X DELETE https://your-app.vercel.app/api/subscribers/rugby \
  -H "Content-Type: application/json" \
  -d '{"email": "person@company.co.za"}'
```
