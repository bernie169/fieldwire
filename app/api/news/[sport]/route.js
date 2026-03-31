import { NextResponse } from 'next/server'
import { fetchArticles } from '@/lib/newsService'
import { summariseArticles } from '@/lib/summariseService'

// Cache per sport — revalidates every 15 minutes on Vercel
export const revalidate = 900

export async function GET(request, { params }) {
  const { sport } = params
  if (!['rugby', 'football'].includes(sport)) {
    return NextResponse.json({ error: 'sport must be rugby or football' }, { status: 400 })
  }

  try {
    const raw = await fetchArticles(sport)
    const articles = await summariseArticles(raw)
    return NextResponse.json({ articles, fetchedAt: new Date().toISOString() })
  } catch (err) {
    console.error('[/api/news]', err.message)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
