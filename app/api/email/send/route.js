import { NextResponse } from 'next/server'
import { fetchArticles } from '@/lib/newsService'
import { summariseArticles } from '@/lib/summariseService'
import { sendDigestEmail } from '@/lib/emailService'

export async function POST(request) {
  const { email, sport } = await request.json()

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Valid email required' }, { status: 400 })
  }
  if (!['rugby', 'football'].includes(sport)) {
    return NextResponse.json({ error: 'sport must be rugby or football' }, { status: 400 })
  }

  try {
    const raw = await fetchArticles(sport)
    const articles = await summariseArticles(raw)
    const result = await sendDigestEmail({ to: email, sport, articles })

    if (!result.success) {
      return NextResponse.json({ error: result.reason }, { status: 500 })
    }
    return NextResponse.json({ success: true, message: `Digest sent to ${email}` })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
