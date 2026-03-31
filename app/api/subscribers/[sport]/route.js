import { NextResponse } from 'next/server'
import { getSubscribers, addSubscriber, removeSubscriber } from '@/lib/db'

const isValidEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
const isValidSport = s => ['rugby', 'football'].includes(s)

export async function GET(request, { params }) {
  const { sport } = params
  if (!isValidSport(sport)) return NextResponse.json({ error: 'Invalid sport' }, { status: 400 })
  const subscribers = await getSubscribers(sport)
  return NextResponse.json({ sport, subscribers })
}

export async function POST(request, { params }) {
  const { sport } = params
  const { email } = await request.json()
  if (!isValidSport(sport)) return NextResponse.json({ error: 'Invalid sport' }, { status: 400 })
  if (!email || !isValidEmail(email)) return NextResponse.json({ error: 'Valid email required' }, { status: 400 })

  const result = await addSubscriber(sport, email)
  if (!result.success) return NextResponse.json({ error: 'Already subscribed' }, { status: 409 })

  const subscribers = await getSubscribers(sport)
  return NextResponse.json({ success: true, subscribers }, { status: 201 })
}

export async function DELETE(request, { params }) {
  const { sport } = params
  const { email } = await request.json()
  if (!isValidSport(sport)) return NextResponse.json({ error: 'Invalid sport' }, { status: 400 })
  if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 })

  const removed = await removeSubscriber(sport, email)
  if (!removed) return NextResponse.json({ error: 'Email not found' }, { status: 404 })

  const subscribers = await getSubscribers(sport)
  return NextResponse.json({ success: true, subscribers })
}
