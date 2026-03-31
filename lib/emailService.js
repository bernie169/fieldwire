import sgMail from '@sendgrid/mail'

if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY)
}

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleTimeString('en-ZA', {
      hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Johannesburg'
    }) + ' SAST'
  } catch { return '' }
}

function buildDigestHTML(sport, articles) {
  const sportLabel = sport === 'rugby' ? 'Rugby' : 'Football'
  const sportColor = sport === 'rugby' ? '#166534' : '#1e40af'
  const dateStr = new Date().toLocaleDateString('en-ZA', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  })

  const cards = articles.slice(0, 8).map(a => {
    const bullets = (a.bullets || []).map(b =>
      `<li style="margin-bottom:7px;line-height:1.6;color:#374151;font-size:14px;">${b}</li>`
    ).join('')
    const hero = a.imageUrl
      ? `<img src="${a.imageUrl}" alt="" style="width:100%;height:190px;object-fit:cover;display:block;">`
      : `<div style="width:100%;height:60px;background:#f3f4f6;"></div>`
    return `
    <div style="background:#fff;border:1px solid #e5e7eb;border-radius:10px;margin-bottom:22px;overflow:hidden;">
      ${hero}
      <div style="padding:20px 22px 22px;">
        <div style="margin-bottom:10px;">
          <span style="font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#6b7280;">${a.source}</span>
          <span style="color:#d1d5db;margin:0 8px;">·</span>
          <span style="font-size:11px;color:#9ca3af;">${formatTime(a.publishedAt)}</span>
        </div>
        <h2 style="font-family:Georgia,serif;font-size:19px;font-weight:700;line-height:1.4;color:#111827;margin:0 0 14px;">${a.title}</h2>
        <ul style="margin:0;padding-left:18px;">${bullets}</ul>
        ${a.url ? `<a href="${a.url}" style="display:inline-block;margin-top:16px;font-size:12px;font-weight:600;color:${sportColor};text-decoration:none;letter-spacing:0.3px;">Read full article →</a>` : ''}
      </div>
    </div>`
  }).join('')

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
<div style="max-width:620px;margin:0 auto;padding:36px 16px;">
  <div style="text-align:center;margin-bottom:32px;">
    <div style="display:inline-block;background:${sportColor};color:#fff;font-size:10px;font-weight:700;letter-spacing:2px;text-transform:uppercase;padding:4px 14px;border-radius:3px;margin-bottom:14px;">${sportLabel}</div>
    <h1 style="font-family:Georgia,serif;font-size:30px;font-weight:700;color:#111827;margin:0 0 6px;">Fieldwire Morning Digest</h1>
    <p style="font-size:13px;color:#6b7280;margin:0;">${dateStr} &middot; Last 12 hours</p>
  </div>
  <div style="height:1px;background:#e5e7eb;margin-bottom:28px;"></div>
  <p style="font-size:13px;color:#9ca3af;margin:0 0 22px;">${articles.length} stories from trusted sources</p>
  ${cards}
  <div style="border-top:1px solid #e5e7eb;padding-top:22px;margin-top:8px;text-align:center;">
    <p style="font-size:12px;color:#9ca3af;margin:0 0 4px;">Fieldwire News Intelligence &middot; South Africa</p>
    <p style="font-size:11px;color:#d1d5db;margin:0;">You're receiving this because you're on the ${sportLabel} morning digest list.</p>
  </div>
</div></body></html>`
}

export async function sendDigestEmail({ to, sport, articles }) {
  if (!process.env.SENDGRID_API_KEY) {
    console.warn('[Email] No SENDGRID_API_KEY — skipping')
    return { success: false, reason: 'No API key' }
  }
  const sportLabel = sport === 'rugby' ? 'Rugby' : 'Football'
  const dateStr = new Date().toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' })
  try {
    await sgMail.send({
      to,
      from: { email: process.env.SENDGRID_FROM_EMAIL, name: process.env.SENDGRID_FROM_NAME || 'Fieldwire News' },
      subject: `${sportLabel} Morning Digest — ${dateStr}`,
      html: buildDigestHTML(sport, articles)
    })
    return { success: true }
  } catch (err) {
    console.error('[Email] SendGrid error:', err.response?.body || err.message)
    return { success: false, reason: err.message }
  }
}

export async function sendDigestToList({ emails, sport, articles }) {
  const results = await Promise.allSettled(
    emails.map(to => sendDigestEmail({ to, sport, articles }))
  )
  const sent = results.filter(r => r.status === 'fulfilled' && r.value?.success).length
  console.log(`[Email] ${sport}: ${sent}/${emails.length} sent`)
  return { sent, total: emails.length }
}
