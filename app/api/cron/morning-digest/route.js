import { NextResponse } from 'next/server'
import { fetchArticles } from '@/lib/newsService'
import { summariseArticles } from '@/lib/summariseService'
import { sendDigestToList } from '@/lib/emailService'
import { getSubscribers } from '@/lib/db'

// Vercel calls this automatically at 06:00 UTC = 08:00 SAST (defined in vercel.json)
// It's also protected: only Vercel's cron runner sends the correct Authorization header.
export async function GET(request) {
  // Verify this is called by Vercel cron or by you with the secret
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  console.log('[Cron] Morning digest starting —', new Date().toISOString())
  const results = {}

  for (const sport of ['rugby', 'football']) {
    try {
      const [raw, subscribers] = await Promise.all([
        fetchArticles(sport),
        getSubscribers(sport)
      ])

      if (raw.length === 0) {
        results[sport] = { skipped: true, reason: 'no articles' }
        continue
      }
      if (subscribers.length === 0) {
        results[sport] = { skipped: true, reason: 'no subscribers' }
        continue
      }

      const articles = await summariseArticles(raw)
      const result = await sendDigestToList({ emails: subscribers, sport, articles })
      results[sport] = result
    } catch (err) {
      console.error(`[Cron] ${sport} failed:`, err.message)
      results[sport] = { error: err.message }
    }
  }

  console.log('[Cron] Done —', JSON.stringify(results))
  return NextResponse.json({ success: true, results, timestamp: new Date().toISOString() })
}
