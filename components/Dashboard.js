'use client'
import { useState, useEffect, useCallback } from 'react'
import { api, timeAgo } from '@/utils/api'
import styles from './Dashboard.module.css'

// ── Source config ──────────────────────────────────────────────────────────────
const SOURCES = [
  { id: 'bbc',          label: 'BBC Sport',    color: '#bb0000' },
  { id: 'espn',         label: 'ESPN',         color: '#d84315' },
  { id: 'planet rugby', label: 'Planet Rugby', color: '#166534' },
  { id: 'supersport',   label: 'SuperSport',   color: '#1e40af' },
  { id: 'goal',         label: 'Goal.com',     color: '#b45309' },
  { id: 'sa rugby',     label: 'SA Rugby',     color: '#006341' },
  { id: 'rugby365',     label: 'Rugby365',     color: '#7c3aed' },
]

const SOURCE_COLORS = {
  'BBC Sport':    { bg: '#fef2f2', text: '#991b1b', bd: '#fecaca' },
  'ESPN':         { bg: '#fff7ed', text: '#9a3412', bd: '#fed7aa' },
  'Planet Rugby': { bg: '#f0fdf4', text: '#166534', bd: '#bbf7d0' },
  'SuperSport':   { bg: '#eff6ff', text: '#1e40af', bd: '#bfdbfe' },
  'Goal.com':     { bg: '#fffbeb', text: '#92400e', bd: '#fde68a' },
  'SA Rugby':     { bg: '#f0fdf4', text: '#14532d', bd: '#86efac' },
  'Rugby365':     { bg: '#faf5ff', text: '#6b21a8', bd: '#e9d5ff' },
  'BBC Rugby':    { bg: '#fef2f2', text: '#991b1b', bd: '#fecaca' },
  'BBC Football': { bg: '#fef2f2', text: '#991b1b', bd: '#fecaca' },
  'ESPN FC':      { bg: '#fff7ed', text: '#9a3412', bd: '#fed7aa' },
  'Fox Sports':   { bg: '#eff6ff', text: '#1d4ed8', bd: '#bfdbfe' },
}

function srcStyle(source) {
  return SOURCE_COLORS[source] || { bg: '#f9fafb', text: '#374151', bd: '#e5e7eb' }
}

// ── Skeleton ───────────────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div className={styles.card}>
      <div className={styles.skelImg} />
      <div className={styles.cardBody}>
        <div className={styles.skelLine} style={{ width: '28%', height: 11 }} />
        <div className={styles.skelLine} style={{ width: '92%', height: 17, marginTop: 8 }} />
        <div className={styles.skelLine} style={{ width: '76%', height: 17 }} />
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {[80, 90, 65].map((w, i) => (
            <div key={i} className={styles.skelLine} style={{ width: `${w}%`, height: 12 }} />
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Article Card ───────────────────────────────────────────────────────────────
function ArticleCard({ article }) {
  const [imgErr, setImgErr] = useState(false)
  const sc = srcStyle(article.source)
  return (
    <article className={styles.card}>
      <div className={styles.cardImgWrap}>
        {article.imageUrl && !imgErr ? (
          <img src={article.imageUrl} alt="" className={styles.cardImg} onError={() => setImgErr(true)} />
        ) : (
          <div className={styles.cardImgFallback}>{article.sport === 'rugby' ? '🏉' : '⚽'}</div>
        )}
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardMeta}>
          <span className={styles.sourceTag} style={{ background: sc.bg, color: sc.text, borderColor: sc.bd }}>
            {article.source}
          </span>
          <span className={styles.cardTime}>{timeAgo(article.publishedAt)}</span>
        </div>
        <h2 className={styles.cardTitle}>
          {article.url
            ? <a href={article.url} target="_blank" rel="noopener noreferrer" className={styles.cardTitleLink}>{article.title}</a>
            : article.title}
        </h2>
        <ul className={styles.bullets}>
          {(article.bullets || []).map((b, i) => <li key={i} className={styles.bullet}>{b}</li>)}
        </ul>
        {article.url && (
          <a href={article.url} target="_blank" rel="noopener noreferrer" className={styles.readMore}>
            Read full article →
          </a>
        )}
      </div>
    </article>
  )
}

// ── Mailing List ───────────────────────────────────────────────────────────────
function MailingList({ sport }) {
  const [subscribers, setSubscribers] = useState([])
  const [newEmail, setNewEmail] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const label = sport === 'rugby' ? 'Rugby' : 'Football'
  const color = sport === 'rugby' ? 'var(--rugby)' : 'var(--football)'

  useEffect(() => {
    api.getSubscribers(sport).then(d => setSubscribers(d.subscribers || []))
  }, [sport])

  function flash(m) { setMsg(m); setTimeout(() => setMsg(''), 3000) }

  async function handleAdd() {
    const email = newEmail.trim().toLowerCase()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return flash('Enter a valid email')
    setBusy(true)
    try {
      const d = await api.addSubscriber(sport, email)
      setSubscribers(d.subscribers || [])
      setNewEmail('')
      flash('Added')
    } catch (e) { flash(e.message) }
    finally { setBusy(false) }
  }

  async function handleRemove(email) {
    try {
      const d = await api.removeSubscriber(sport, email)
      setSubscribers(d.subscribers || [])
    } catch (e) { flash(e.message) }
  }

  return (
    <div className={styles.mailingPanel}>
      <div className={styles.mailingHeader}>
        <div className={styles.mailingHeaderLeft}>
          <span className={styles.mailingDot} style={{ background: color }} />
          <span className={styles.mailingTitle}>{label} Morning List</span>
          <span className={styles.mailingCount}>{subscribers.length}</span>
        </div>
        <span className={styles.scheduleTag}>🕗 8:00 AM SAST daily</span>
      </div>
      <div className={styles.mailingBody}>
        {subscribers.length === 0
          ? <p className={styles.mailingEmpty}>No subscribers yet.</p>
          : (
            <div className={styles.chips}>
              {subscribers.map(email => (
                <div key={email} className={styles.chip}>
                  <span className={styles.chipAvatar}>{email[0].toUpperCase()}</span>
                  <span className={styles.chipEmail}>{email}</span>
                  <button className={styles.chipRemove} onClick={() => handleRemove(email)}>×</button>
                </div>
              ))}
            </div>
          )}
        <div className={styles.addRow}>
          <input
            type="email" className={styles.addInput} placeholder="Add subscriber…"
            value={newEmail} onChange={e => setNewEmail(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
          />
          <button className={styles.addBtn} onClick={handleAdd} disabled={busy}>
            {busy ? '…' : '+ Add'}
          </button>
          {msg && <span className={styles.addMsg}>{msg}</span>}
        </div>
      </div>
    </div>
  )
}

// ── Main Dashboard ─────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [sport, setSport] = useState('rugby')
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [fetchedAt, setFetchedAt] = useState(null)
  const [activeSources, setActiveSources] = useState(new Set())
  const [sendEmail, setSendEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [sendMsg, setSendMsg] = useState('')

  const load = useCallback(async (s) => {
    setLoading(true); setError(null)
    try {
      const d = await api.getNews(s)
      setArticles(d.articles || [])
      setFetchedAt(d.fetchedAt)
    } catch (e) { setError(e.message) }
    finally { setLoading(false) }
  }, [])

  useEffect(() => { load(sport) }, [sport, load])

  function toggleSport(s) { setSport(s); setActiveSources(new Set()) }

  function toggleSource(id) {
    setActiveSources(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  async function handleSend() {
    if (!sendEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sendEmail)) {
      setSendMsg('Valid email required'); setTimeout(() => setSendMsg(''), 2500); return
    }
    setSending(true); setSendMsg('')
    try {
      await api.sendDigest(sendEmail, sport)
      setSendMsg(`Sent to ${sendEmail}`)
      setSendEmail('')
    } catch (e) { setSendMsg(e.message || 'Failed') }
    finally { setSending(false); setTimeout(() => setSendMsg(''), 3500) }
  }

  const filtered = activeSources.size === 0
    ? articles
    : articles.filter(a => [...activeSources].some(s => a.source?.toLowerCase().includes(s)))

  const sportColor = sport === 'rugby' ? 'var(--rugby)' : 'var(--football)'
  const timeStr = fetchedAt ? new Date(fetchedAt).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' }) : null

  return (
    <div className={styles.app}>

      {/* ── Header ── */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brand}>
            <span className={styles.wordmark}>FIELDWIRE</span>
            <span className={styles.brandSub}>Sports News Intelligence</span>
          </div>
          <nav className={styles.sportNav}>
            <button
              className={`${styles.sportBtn} ${sport === 'rugby' ? styles.sportActive : ''}`}
              style={sport === 'rugby' ? { color: 'var(--rugby)' } : {}}
              onClick={() => toggleSport('rugby')}
            >🏉 Rugby</button>
            <button
              className={`${styles.sportBtn} ${sport === 'football' ? styles.sportActive : ''}`}
              style={sport === 'football' ? { color: 'var(--football)' } : {}}
              onClick={() => toggleSport('football')}
            >⚽ Football</button>
          </nav>
        </div>
        <div className={styles.ticker}>
          <span className={styles.tickerLabel}>{sport.toUpperCase()}</span>
          <span className={styles.tickerText}>Live digest · last 12 hours · trusted sources only · South Africa &amp; International</span>
        </div>
      </header>

      {/* ── Toolbar ── */}
      <div className={styles.toolbar}>
        <div className={styles.toolbarInner}>
          <div className={styles.toolbarRow}>
            <div className={styles.filterLeft}>
              <span className={styles.filterLabel}>Sources</span>
              <div className={styles.pills}>
                <button
                  className={`${styles.pill} ${activeSources.size === 0 ? styles.pillOn : ''}`}
                  onClick={() => setActiveSources(new Set())}
                >All</button>
                {SOURCES.map(s => {
                  const on = activeSources.has(s.id)
                  return (
                    <button key={s.id} onClick={() => toggleSource(s.id)}
                      className={`${styles.pill} ${on ? styles.pillOn : ''}`}
                      style={on ? { borderColor: s.color, color: s.color } : {}}>
                      <span className={styles.pillDot} style={{ background: on ? s.color : 'var(--ink-4)' }} />
                      {s.label}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className={styles.filterRight}>
              {timeStr && <span className={styles.updated}>Updated {timeStr}</span>}
              <button className={styles.refreshBtn} onClick={() => load(sport)} disabled={loading}>
                {loading ? 'Loading…' : '↻ Refresh'}
              </button>
            </div>
          </div>

          <div className={styles.sendRow}>
            <span className={styles.filterLabel}>Send now</span>
            <input type="email" className={styles.sendInput} placeholder="recipient@example.com"
              value={sendEmail} onChange={e => setSendEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()} />
            <button className={styles.sendBtn} onClick={handleSend} disabled={sending}>
              {sending ? 'Sending…' : `Send ${sport === 'rugby' ? 'Rugby' : 'Football'} digest →`}
            </button>
            {sendMsg && <span className={`${styles.sendMsg} ${sendMsg.startsWith('Sent') ? styles.ok : styles.err}`}>{sendMsg}</span>}
          </div>
        </div>
      </div>

      {/* ── Main Content ── */}
      <main className={styles.main}>
        <div className={styles.mainInner}>

          <div className={styles.sectionHead}>
            <div className={styles.sectionLeft}>
              <span className={styles.sportPill} style={{ background: sportColor }}>
                {sport === 'rugby' ? 'Rugby' : 'Football'}
              </span>
              <h1 className={styles.sectionTitle}>Latest news — last 12 hours</h1>
            </div>
            <span className={styles.count}>{loading ? '—' : `${filtered.length} stories`}</span>
          </div>

          {error ? (
            <div className={styles.stateBox}>
              <p className={styles.errMsg}>⚠ {error}</p>
              <p className={styles.hint}>Check your API keys in Vercel environment variables.</p>
            </div>
          ) : (
            <div className={styles.grid}>
              {loading
                ? [...Array(6)].map((_, i) => <Skeleton key={i} />)
                : filtered.length === 0
                  ? <div className={styles.stateBox}><p className={styles.hint}>No articles match. Try different sources or refresh.</p></div>
                  : filtered.map((a, i) => <ArticleCard key={a.id || i} article={a} />)
              }
            </div>
          )}

          {/* ── Mailing Lists ── */}
          <div className={styles.mailingSection}>
            <div className={styles.mailingSectionHead}>
              <h2 className={styles.mailingSectionTitle}>Morning Digest Subscribers</h2>
              <p className={styles.mailingSectionSub}>Automated emails sent daily at 8:00 AM SAST to each list</p>
            </div>
            <div className={styles.mailingGrid}>
              <MailingList sport="rugby" />
              <MailingList sport="football" />
            </div>
          </div>

        </div>
      </main>

      <footer className={styles.footer}>
        <span>Fieldwire News Intelligence</span>
        <span className={styles.sep}>·</span>
        <span>South Africa</span>
        <span className={styles.sep}>·</span>
        <span>Rugby &amp; Football</span>
      </footer>
    </div>
  )
}
