const base = typeof window !== 'undefined' ? '' : (process.env.NEXT_PUBLIC_BASE_URL || '')

async function apiFetch(path, options = {}) {
  const res = await fetch(`${base}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

export const api = {
  getNews:         (sport) => apiFetch(`/api/news/${sport}`),
  getSubscribers:  (sport) => apiFetch(`/api/subscribers/${sport}`),
  addSubscriber:   (sport, email) =>
    apiFetch(`/api/subscribers/${sport}`, { method: 'POST', body: JSON.stringify({ email }) }),
  removeSubscriber:(sport, email) =>
    apiFetch(`/api/subscribers/${sport}`, { method: 'DELETE', body: JSON.stringify({ email }) }),
  sendDigest:      (email, sport) =>
    apiFetch('/api/email/send', { method: 'POST', body: JSON.stringify({ email, sport }) }),
}

export function timeAgo(iso) {
  if (!iso) return ''
  const m = Math.floor((Date.now() - new Date(iso)) / 60000)
  if (m < 1)  return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}
