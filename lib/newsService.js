import Parser from 'rss-parser'
import axios from 'axios'

const parser = new Parser()

const TRUSTED_SOURCES = {
  rugby: {
    newsapi: ['bbc-sport', 'espn', 'the-sport-bible', 'fox-sports'],
    rss: [
      { label: 'BBC Rugby',    url: 'https://feeds.bbci.co.uk/sport/rugby-union/rss.xml' },
      { label: 'Planet Rugby', url: 'https://www.planetrugby.com/feed/' },
      { label: 'Rugby365',     url: 'https://rugby365.com/feed/' },
      { label: 'SA Rugby',     url: 'https://www.sarugby.co.za/feed/' },
    ],
    keywords: 'rugby OR springboks OR "super rugby" OR URC OR "six nations" OR "currie cup" OR "rugby world cup"'
  },
  football: {
    newsapi: ['bbc-sport', 'espn', 'goal', 'fox-sports', 'four-four-two'],
    rss: [
      { label: 'BBC Football', url: 'https://feeds.bbci.co.uk/sport/football/rss.xml' },
      { label: 'ESPN FC',      url: 'https://www.espn.com/espn/rss/soccer/news' },
      { label: 'Goal.com',     url: 'https://www.goal.com/feeds/en/news' },
      { label: 'SuperSport',   url: 'https://supersport.com/rss/football' },
    ],
    keywords: 'football OR soccer OR "premier league" OR "bafana bafana" OR PSL OR "champions league" OR "mamelodi sundowns" OR "orlando pirates" OR "kaizer chiefs"'
  }
}

const SOURCE_LABEL = {
  'bbc-sport': 'BBC Sport', 'espn': 'ESPN', 'goal': 'Goal.com',
  'fox-sports': 'Fox Sports', 'four-four-two': 'FourFourTwo',
  'the-sport-bible': 'SportBible'
}

async function fetchFromNewsAPI(sport) {
  if (!process.env.NEWS_API_KEY) return []
  const from = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
  const cfg = TRUSTED_SOURCES[sport]
  try {
    const res = await axios.get('https://newsapi.org/v2/everything', {
      params: {
        q: cfg.keywords,
        sources: cfg.newsapi.join(','),
        from, sortBy: 'publishedAt', pageSize: 20, language: 'en',
        apiKey: process.env.NEWS_API_KEY
      },
      timeout: 8000
    })
    return (res.data.articles || []).map(a => ({
      id: a.url, title: a.title, description: a.description || '',
      url: a.url, imageUrl: a.urlToImage, publishedAt: a.publishedAt,
      source: SOURCE_LABEL[a.source?.id] || a.source?.name || 'News', sport
    }))
  } catch (err) {
    console.error('[NewsAPI]', err.message)
    return []
  }
}

async function fetchFromRSS(sport) {
  const feeds = TRUSTED_SOURCES[sport].rss
  const cutoff = Date.now() - 12 * 60 * 60 * 1000
  const results = []
  await Promise.allSettled(feeds.map(async ({ label, url }) => {
    try {
      const feed = await parser.parseURL(url)
      for (const item of (feed.items || []).slice(0, 10)) {
        const published = item.pubDate ? new Date(item.pubDate).getTime() : Date.now()
        if (published < cutoff) continue
        results.push({
          id: item.link || item.guid, title: item.title,
          description: item.contentSnippet || item.summary || '',
          url: item.link,
          imageUrl: item['media:content']?.['$']?.url || item.enclosure?.url || null,
          publishedAt: item.pubDate || new Date().toISOString(),
          source: label, sport
        })
      }
    } catch (err) { console.warn(`[RSS] ${label}:`, err.message) }
  }))
  return results
}

function deduplicate(articles) {
  const seen = new Set()
  return articles.filter(a => {
    const key = a.title?.toLowerCase().slice(0, 60)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export async function fetchArticles(sport) {
  const [api, rss] = await Promise.all([fetchFromNewsAPI(sport), fetchFromRSS(sport)])
  return deduplicate([...api, ...rss])
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
}
