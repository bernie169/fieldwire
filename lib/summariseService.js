import axios from 'axios'

export async function summariseArticles(articles) {
  if (!process.env.ANTHROPIC_API_KEY || articles.length === 0) {
    return articles.map(a => ({ ...a, bullets: [a.description || 'No summary available.'] }))
  }

  const articleList = articles.map((a, i) =>
    `[${i}] TITLE: ${a.title}\nSOURCE: ${a.source}\nSNIPPET: ${a.description || 'No snippet.'}`
  ).join('\n\n')

  const prompt = `You are a sports news editor for a South African sports media company covering Rugby and Football.

For each of the ${articles.length} articles below, write exactly 3 concise bullet points capturing the key facts — who, what, where, when, and why it matters. Be specific and factual.

Respond ONLY with valid JSON: an array of objects with "index" (number) and "bullets" (array of 3 strings). No markdown, no preamble.

ARTICLES:
${articleList}`

  try {
    const res = await axios.post('https://api.anthropic.com/v1/messages', {
      model: 'claude-sonnet-4-20250514',
      max_tokens: 2000,
      messages: [{ role: 'user', content: prompt }]
    }, {
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json'
      },
      timeout: 30000
    })

    const text = res.data.content?.[0]?.text || '[]'
    const summaries = JSON.parse(text.replace(/```json|```/g, '').trim())
    return articles.map((a, i) => {
      const match = summaries.find(s => s.index === i)
      return { ...a, bullets: match?.bullets || [a.description || 'No summary available.'] }
    })
  } catch (err) {
    console.error('[Summarise]', err.message)
    return articles.map(a => ({ ...a, bullets: [a.description || 'No summary available.'] }))
  }
}
