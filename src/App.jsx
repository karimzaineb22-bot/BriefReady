
import { useEffect, useState } from 'react'
import './App.css'
import { analyseRequest } from './src/services/api'

const EMPTY_BRIEF = `PROJECT BRIEF

Project overview: To be confirmed.

Deliverables: To be confirmed.

Timeline: To be confirmed.

Constraints: To be confirmed.

Outstanding decisions: To be confirmed.`

const DEMO_REQUEST = `PROJECT REQUEST

I need a modern website for my small bakery called Sweet Crumbs.

The website should have a homepage, an about page, a menu page and a contact page.

Customers should be able to see our cakes, pastries and prices.

I would also like customers to be able to place orders online.

The website should look warm, attractive and work well on mobile phones.

I want it ready as soon as possible.

My budget is around 50,000.

I am not sure about the payment options, delivery system or exact launch date.`

const LOADING_MESSAGES = [
  {
    title: 'Reading your project request...',
    detail: 'Understanding the original client instructions.'
  },
  {
    title: 'Finding confirmed requirements...',
    detail: 'Identifying details that were explicitly mentioned.'
  },
  {
    title: 'Checking for unclear details...',
    detail: 'Looking for vague wording and unanswered decisions.'
  },
  {
    title: 'Preparing your project brief...',
    detail: 'Organising everything into a clearer structure.'
  }
]

function getItemText(item) {
  if (typeof item === 'string') return item

  return item?.requirement ||
    item?.question ||
    item?.text ||
    item?.item ||
    item?.title ||
    'Details to be confirmed'
}

function getBriefText(brief) {
  if (!brief || typeof brief !== 'object') return EMPTY_BRIEF

  const format = value => Array.isArray(value)
    ? value.map(getItemText).join('\n')
    : value || 'To be confirmed.'

  return `PROJECT BRIEF

Project overview:
${format(brief.overview)}

Deliverables:
${format(brief.deliverables)}

Timeline:
${format(brief.timeline)}

Constraints:
${format(brief.constraints)}

Outstanding decisions:
${format(brief.outstanding_decisions)}`
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function normalise(value) {
  return String(value).toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function getRequirements(analysis) {
  if (!analysis) return []

  return [
    ...(analysis.confirmed || []),
    ...(analysis.checklist || [])
  ].map(getItemText).filter(Boolean)
}

function compareRequirements(original, updated) {
  const oldItems = [...new Set(getRequirements(original))]
  const newItems = [...new Set(getRequirements(updated))]

  const oldNormal = oldItems.map(normalise)
  const newNormal = newItems.map(normalise)

  const added = newItems.filter(
    item => !oldNormal.includes(normalise(item))
  )

  const removed = oldItems.filter(
    item => !newNormal.includes(normalise(item))
  )

  const modified = []
  const usedAdded = new Set()
  const usedRemoved = new Set()

  removed.forEach((oldItem, oldIndex) => {
    const oldWords = new Set(
      normalise(oldItem).split(' ').filter(word => word.length > 3)
    )

    let bestIndex = -1
    let bestScore = 0

    added.forEach((newItem, newIndex) => {
      if (usedAdded.has(newIndex)) return

      const newWords = new Set(
        normalise(newItem).split(' ').filter(word => word.length > 3)
      )

      const overlap = [...oldWords].filter(word => newWords.has(word)).length
      const score = overlap / Math.max(oldWords.size, newWords.size, 1)

      if (score > bestScore) {
        bestScore = score
        bestIndex = newIndex
      }
    })

    if (bestIndex !== -1 && bestScore >= 0.35) {
      modified.push({
        before: oldItem,
        after: added[bestIndex]
      })

      usedAdded.add(bestIndex)
      usedRemoved.add(oldIndex)
    }
  })

  return {
    added: added.filter((_, index) => !usedAdded.has(index)),
    removed: removed.filter((_, index) => !usedRemoved.has(index)),
    modified
  }
}

function readSavedBriefs() {
  try {
    const data = JSON.parse(
      localStorage.getItem('briefready_saved_briefs') || '[]'
    )

    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

function App() {
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('briefready_theme') === 'blue'
        ? 'blue'
        : 'pink'
    } catch {
      return 'pink'
    }
  })

  const [request, setRequest] = useState('')
  const [submittedRequest, setSubmittedRequest] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingStep, setLoadingStep] = useState(0)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('confirmed')
  const [activeNav, setActiveNav] = useState('overview')
  const [checkedItems, setCheckedItems] = useState([])
  const [briefText, setBriefText] = useState(EMPTY_BRIEF)

  const [copyMessage, setCopyMessage] = useState('')
  const [saveMessage, setSaveMessage] = useState('')
  const [questionCopyMessage, setQuestionCopyMessage] = useState('')
  const [pdfMessage, setPdfMessage] = useState('')
  const [toast, setToast] = useState('')

  const [savedBriefs, setSavedBriefs] = useState(readSavedBriefs)

  const [scopeRequest, setScopeRequest] = useState('')
  const [scopeLoading, setScopeLoading] = useState(false)
  const [scopeError, setScopeError] = useState('')
  const [scopeResult, setScopeResult] = useState(null)

  const confirmed = analysis?.confirmed || []
  const unclear = analysis?.unclear || []
  const missing = analysis?.missing || []
  const checklist = analysis?.checklist || []
  const questions = analysis?.questions || []

  const currentItems = {
    confirmed,
    unclear,
    missing
  }[activeTab] || []

  const totalClassified = confirmed.length + unclear.length + missing.length

  const getPercentage = count => totalClassified
    ? Math.round((count / totalClassified) * 100)
    : 0

  const clarityScore = getPercentage(confirmed.length)

  useEffect(() => {
    if (!toast) return

    const timer = window.setTimeout(() => setToast(''), 3000)

    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!loading) {
      setLoadingStep(0)
      return
    }

    const timer = window.setInterval(() => {
      setLoadingStep(previous =>
        (previous + 1) % LOADING_MESSAGES.length
      )
    }, 2200)

    return () => window.clearInterval(timer)
  }, [loading])

  const notify = message => setToast(message)

  const changeTheme = newTheme => {
    setTheme(newTheme)

    try {
      localStorage.setItem('briefready_theme', newTheme)
    } catch {
      notify('Theme changed for this session.')
    }
  }

  const persistBriefs = updated => {
    setSavedBriefs(updated)

    try {
      localStorage.setItem(
        'briefready_saved_briefs',
        JSON.stringify(updated)
      )

      setSaveMessage('Changes saved successfully!')
      notify('Your changes have been saved.')
    } catch {
      setSaveMessage('Unable to save in browser storage.')
      notify('Unable to save. Check your browser storage.')
    }
  }

  const navigate = section => {
    setActiveNav(section)

    const targets = {
      overview: 'overview',
      new: 'new-brief',
      saved: 'saved-briefs',
      history: 'history-section',
      scope: 'scope-section'
    }

    document.getElementById(targets[section])?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }

  const handleAnalyse = async (input = request) => {
    const cleanRequest = input.trim()

    if (!cleanRequest) {
      setError('Please paste a project request first.')
      notify('Add a project request before analysing.')
      return
    }

    if (cleanRequest.length < 20) {
      setError('Please provide a little more project detail.')
      notify('We need a little more project detail.')
      return
    }

    setRequest(cleanRequest)
    setError('')
    setLoading(true)
    setAnalysis(null)
    setSubmittedRequest(cleanRequest)
    setActiveTab('confirmed')
    setCheckedItems([])
    setCopyMessage('')
    setSaveMessage('')
    setQuestionCopyMessage('')
    setPdfMessage('')
    setScopeResult(null)

    try {
      const result = await analyseRequest(cleanRequest)

      if (!result || typeof result !== 'object') {
        throw new Error('The server returned an unexpected response.')
      }

      setAnalysis(result)
      setBriefText(getBriefText(result.brief))
      notify('Your project analysis is ready!')
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
      notify('Analysis could not be completed.')
    } finally {
      setLoading(false)
    }
  }

  const handleDemo = () => {
    setScopeRequest('')
    handleAnalyse(DEMO_REQUEST)
  }

  const handleClear = () => {
    if (loading) return

    setRequest('')
    setSubmittedRequest('')
    setAnalysis(null)
    setError('')
    setCheckedItems([])
    setBriefText(EMPTY_BRIEF)
    setCopyMessage('')
    setSaveMessage('')
    setQuestionCopyMessage('')
    setPdfMessage('')
    setScopeRequest('')
    setScopeResult(null)
    notify('Workspace cleared.')
  }

  const toggleCheck = index => {
    setCheckedItems(previous =>
      previous.includes(index)
        ? previous.filter(item => item !== index)
        : [...previous, index]
    )
  }

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefText)
      setCopyMessage('Brief copied successfully!')
      notify('Project brief copied!')
    } catch {
      setCopyMessage('Copy failed. Please copy the text manually.')
      notify('Copy failed. Please try again.')
    }
  }

  const handleCopyQuestions = async () => {
    if (!questions.length) {
      setQuestionCopyMessage('There are no questions to copy.')
      return
    }

    const text = questions
      .map((item, index) => `${index + 1}. ${getItemText(item)}`)
      .join('\n')

    try {
      await navigator.clipboard.writeText(
        `QUESTIONS FOR THE CLIENT\n\n${text}`
      )

      setQuestionCopyMessage('Client questions copied successfully!')
      notify('Client questions copied!')
    } catch {
      setQuestionCopyMessage('Copy failed. Please copy manually.')
      notify('Copy failed. Please try again.')
    }
  }

  const handleDownloadPDF = () => {
    if (!analysis) {
      setPdfMessage('Analyse a request before exporting.')
      return
    }

    const printWindow = window.open('', '_blank')

    if (!printWindow) {
      setPdfMessage('Pop-up blocked. Please allow pop-ups and try again.')
      notify('Pop-up blocked. Allow pop-ups to export your PDF.')
      return
    }

    const list = items => items.length
      ? items.map(item =>
          `<li>${escapeHtml(getItemText(item))}</li>`
        ).join('')
      : '<li>None returned.</li>'

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>BriefReady - Project Brief</title>
        <meta charset="UTF-8">
        <style>
          body {
            font-family: Arial, sans-serif;
            color: #30283a;
            line-height: 1.65;
            padding: 35px;
            max-width: 850px;
            margin: auto;
          }
          h1, h2 { color: #a95076; }
          h2 {
            margin-top: 28px;
            border-bottom: 1px solid #eadce4;
            padding-bottom: 7px;
          }
          .content, .request {
            white-space: pre-wrap;
            padding: 18px;
            border-radius: 10px;
          }
          .content { background: #fff7fa; }
          .request { background: #f5f5f8; }
          li { margin-bottom: 8px; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <h1>✦ BriefReady</h1>
        <p>Clarity before commitment.</p>
        <h2>Original Client Request</h2>
        <div class="request">${escapeHtml(submittedRequest)}</div>
        <h2>Project Brief</h2>
        <div class="content">${escapeHtml(briefText)}</div>
        <h2>Deliverables Checklist</h2>
        <ul>${list(checklist)}</ul>
        <h2>Questions for the Client</h2>
        <ol>${list(questions)}</ol>
        <p>Generated with BriefReady.</p>
      </body>
      </html>
    `)

    printWindow.document.close()
    printWindow.focus()
    setPdfMessage('Choose "Save as PDF" in the print window.')
    notify('Your PDF print view is ready.')

    window.setTimeout(() => printWindow.print(), 500)
  }

  const handleSaveBrief = () => {
    if (!analysis) {
      setSaveMessage('Analyse a request before saving.')
      notify('Analyse a request before saving.')
      return
    }

    const title = window.prompt(
      'Enter a title for your project brief:',
      'My Project Brief'
    )

    if (title === null) return

    if (!title.trim()) {
      setSaveMessage('Please enter a title.')
      return
    }

    const newBrief = {
      id: Date.now(),
      title: title.trim(),
      request: submittedRequest,
      brief: briefText,
      checklist: checkedItems,
      analysis,
      date: new Date().toLocaleString()
    }

    persistBriefs([newBrief, ...savedBriefs])
  }

  const handleOpenBrief = saved => {
    setRequest(saved.request || '')
    setSubmittedRequest(saved.request || '')
    setBriefText(saved.brief || EMPTY_BRIEF)
    setCheckedItems(saved.checklist || [])
    setAnalysis(saved.analysis || null)
    setActiveTab('confirmed')
    setError('')
    setCopyMessage('')
    setSaveMessage('')
    setQuestionCopyMessage('')
    setPdfMessage('')
    notify(`Opened "${saved.title}".`)
    navigate('new')
  }

  const handleDeleteBrief = id => {
    const saved = savedBriefs.find(brief => brief.id === id)

    if (!window.confirm(
      `Delete "${saved?.title || 'this brief'}"? This cannot be undone.`
    )) return

    persistBriefs(savedBriefs.filter(brief => brief.id !== id))
    notify('Saved brief deleted.')
  }

  const handleScopeCompare = async () => {
    if (!analysis || !submittedRequest) {
      setScopeError('Analyse an original request first.')
      return
    }

    if (scopeRequest.trim().length < 20) {
      setScopeError('Please enter the revised request with more detail.')
      return
    }

    setScopeLoading(true)
    setScopeError('')
    setScopeResult(null)

    try {
      const updatedAnalysis = await analyseRequest(scopeRequest.trim())
      const changes = compareRequirements(analysis, updatedAnalysis)

      setScopeResult({
        ...changes,
        updatedAnalysis,
        updatedRequest: scopeRequest.trim()
      })

      notify('Scope comparison is ready.')
    } catch (err) {
      setScopeError(err.message || 'Unable to compare the requests.')
      notify('Scope comparison failed.')
    } finally {
      setScopeLoading(false)
    }
  }

  const handleUseUpdatedRequest = () => {
    if (!scopeResult) return

    setRequest(scopeResult.updatedRequest)
    setSubmittedRequest(scopeResult.updatedRequest)
    setAnalysis(scopeResult.updatedAnalysis)
    setBriefText(getBriefText(scopeResult.updatedAnalysis.brief))
    setCheckedItems([])
    setActiveTab('confirmed')
    setScopeResult(null)
    notify('Updated request is now your current brief.')
    navigate('new')
  }

  return (
    <div className="app" data-theme={theme}>
      {toast && (
        <div className="toast-message" role="status" aria-live="polite">
          <span>✦</span>
          {toast}
          <button onClick={() => setToast('')} aria-label="Dismiss notification">×</button>
        </div>
      )}

      <aside className="sidebar">
        <h2>✦ BriefReady</h2>
        <p className="tagline">Clarity before commitment.</p>

        <nav>
          <a className={activeNav === 'overview' ? 'active' : ''} onClick={() => navigate('overview')}>⌂ Overview</a>
          <a className={activeNav === 'new' ? 'active' : ''} onClick={() => navigate('new')}>✧ New Brief</a>
          <a className={activeNav === 'saved' ? 'active' : ''} onClick={() => navigate('saved')}>▤ My Briefs</a>
          <a className={activeNav === 'history' ? 'active' : ''} onClick={() => navigate('history')}>◷ History</a>
          <a className={activeNav === 'scope' ? 'active' : ''} onClick={() => navigate('scope')}>⇄ Scope Changes</a>
        </nav>

        <div className="sidebar-theme">
          <p className="theme-label">YOUR THEME</p>
          <div className="theme-switcher">
            <button className={theme === 'pink' ? 'theme-choice selected' : 'theme-choice'} onClick={() => changeTheme('pink')} aria-pressed={theme === 'pink'}>
              <span className="theme-dot pink-dot" />Pink
              {theme === 'pink' && <span className="theme-check">✓</span>}
            </button>
            <button className={theme === 'blue' ? 'theme-choice selected' : 'theme-choice'} onClick={() => changeTheme('blue')} aria-pressed={theme === 'blue'}>
              <span className="theme-dot blue-dot" />Blue
              {theme === 'blue' && <span className="theme-check">✓</span>}
            </button>
          </div>
        </div>

        <div className="sidebar-bottom">
          <span>✦</span>
          <p>Your ideas deserve clarity.</p>
        </div>
      </aside>

      <main className="workspace">
        <header>
          <span>WORKSPACE / {activeNav.toUpperCase()}</span>
          <div className="profile">Z</div>
        </header>

        <section className="welcome" id="overview">
          <div>
            <p className="eyebrow">✦ YOUR PROJECT CLARITY SPACE</p>
            <h1>Let's make things<br /><span>clear from the start.</span></h1>
            <p className="description">Turn vague project requests into clear, actionable briefs. No guesswork. Just clarity.</p>
          </div>

          <div className="robot">
            <div className="robot-face"><span>• •</span><small>ᴗ</small></div>
            <div className="robot-body">✦</div>
            <span className="sparkle sparkle-one">✧</span>
            <span className="sparkle sparkle-two">✦</span>
          </div>
        </section>

        <section className="input-card" id="new-brief">
          <div className="card-heading">
            <div>
              <span className="step">STEP 01</span>
              <h2>Start with the request</h2>
              <p>Paste the project description exactly as your client shared it.</p>
            </div>
            <span className="document-icon">▤</span>
          </div>

          <textarea
            value={request}
            onChange={e => {
              setRequest(e.target.value)
              setError('')
            }}
            maxLength={5000}
            disabled={loading}
            aria-label="Project request"
            placeholder="Example: I need a modern website for my bakery. It should be simple, attractive and ready ASAP..."
          />

          <div className="input-footer">
            <span>✧ Your original wording stays visible.</span>
            <span>{request.length}/5000 characters</span>
          </div>

          {error && <p className="error-message" role="alert">{error}</p>}

          <div className="action-row">
            <div className="button-group">
              <button className="clear-button" onClick={handleClear} disabled={loading}>Clear</button>
              <button className="demo-button" onClick={handleDemo} disabled={loading}>
                ✨ Try Demo
              </button>
            </div>

            <button className="analyse-button" onClick={() => handleAnalyse()} disabled={loading}>
              {loading ? 'Analysing...' : 'Analyse Request ↗'}
            </button>
          </div>
        </section>

        {loading && (
          <section className="analysis-card loading-card" aria-live="polite">
            <div className="robot loading-robot">
              <div className="robot-face"><span>• •</span><small>ᴗ</small></div>
              <div className="robot-body">✦</div>
              <span className="sparkle sparkle-one">✧</span>
              <span className="sparkle sparkle-two">✦</span>
            </div>

            <span className="step">BRIEFREADY AI</span>
            <h2>{LOADING_MESSAGES[loadingStep].title}</h2>
            <p className="muted">{LOADING_MESSAGES[loadingStep].detail}</p>

            <div className="loading-progress">
              <span style={{ width: `${((loadingStep + 1) / LOADING_MESSAGES.length) * 100}%` }} />
            </div>

            <div className="loading-dots"><span /><span /><span /></div>
            <p className="loading-footnote">This may take a few moments. Please keep this page open.</p>
          </section>
        )}

        {!analysis && !loading && !submittedRequest && (
          <section className="welcome-demo">
            <div className="demo-icon">✧</div>
            <div>
              <h3>New to BriefReady?</h3>
              <p>Try a sample bakery project to see how BriefReady turns a vague request into a structured brief.</p>
            </div>
            <button className="demo-button" onClick={handleDemo}>Try a sample project ↗</button>
          </section>
        )}

        {submittedRequest && !loading && (
          <section className="results-area">
            <div className="results-heading">
              <div>
                <span className="step">STEP 02</span>
                <h2>Your project analysis</h2>
                <p>{analysis ? 'Your AI analysis is ready.' : 'Your request has been captured.'}</p>
              </div>
              <span className="pending-label">{analysis ? 'Analysis complete' : 'Analysis unavailable'}</span>
            </div>

            {analysis && (
              <>
                <div className="status-grid">
                  <div className="status-card confirmed">
                    <span>✓</span><h3>Confirmed</h3>
                    <p>Explicitly stated requirements</p>
                    <strong>{confirmed.length} found</strong>
                  </div>

                  <div className="status-card unclear">
                    <span>?</span><h3>Unclear</h3>
                    <p>Vague or ambiguous wording</p>
                    <strong>{unclear.length} found</strong>
                  </div>

                  <div className="status-card missing">
                    <span>＋</span><h3>Missing</h3>
                    <p>Decisions not provided</p>
                    <strong>{missing.length} found</strong>
                  </div>
                </div>

                <div className="analysis-card clarity-card">
                  <div className="clarity-heading">
                    <div>
                      <span className="step">CLARITY SNAPSHOT</span>
                      <h3>Requirement overview</h3>
                      <p className="muted">A quick view of how the AI classified the request.</p>
                    </div>
                    <div className="clarity-score">
                      <strong>{clarityScore}%</strong>
                      <span>confirmed share</span>
                    </div>
                  </div>

                  <div className="clarity-bar" aria-label={`${clarityScore}% confirmed requirements`}>
                    <span className="clarity-confirmed" style={{ width: `${getPercentage(confirmed.length)}%` }} />
                    <span className="clarity-unclear" style={{ width: `${getPercentage(unclear.length)}%` }} />
                    <span className="clarity-missing" style={{ width: `${getPercentage(missing.length)}%` }} />
                  </div>

                  <div className="clarity-legend">
                    <span><i className="legend-confirmed" />Confirmed {getPercentage(confirmed.length)}%</span>
                    <span><i className="legend-unclear" />Unclear {getPercentage(unclear.length)}%</span>
                    <span><i className="legend-missing" />Missing {getPercentage(missing.length)}%</span>
                  </div>

                  <p className="clarity-note">This is a classification snapshot, not an AI accuracy score or a guarantee that the project is complete.</p>
                </div>
              </>
            )}

            <div className="analysis-card">
              <h3>✧ Original client request</h3>
              <p className="original-text">{submittedRequest}</p>
              <span className="evidence-note">Original wording preserved for evidence checking.</span>
            </div>

            <div className="analysis-card">
              <h3>Requirement classification</h3>
              <div className="tab-row">
                {['confirmed', 'unclear', 'missing'].map(tab => (
                  <button key={tab} className={activeTab === tab ? 'tab active-tab' : 'tab'} onClick={() => setActiveTab(tab)}>
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>

              {analysis ? currentItems.length ? (
                <div className="requirement-list">
                  {currentItems.map((item, index) => (
                    <div className="requirement-item" key={index}>
                      <strong>{getItemText(item)}</strong>
                      {item?.evidence && <p className="evidence-note">Evidence: "{item.evidence}"</p>}
                      {item?.reason && <p className="muted">Why it needs clarification: {item.reason}</p>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-analysis">
                  <span>✧</span>
                  <h3>No {activeTab} items returned</h3>
                  <p>No items were identified in this category.</p>
                </div>
              ) : (
                <div className="empty-analysis">
                  <span>!</span>
                  <h3>Analysis not available</h3>
                  <p>Check the server connection and try again.</p>
                  <button className="analyse-button" onClick={() => handleAnalyse()}>Try Again ↗</button>
                </div>
              )}
            </div>

            <div className="analysis-card">
              <h3>▤ Deliverables checklist</h3>
              <p className="muted">Review the tasks identified by the analysis.</p>

              {analysis && checklist.length ? checklist.map((item, index) => (
                <label className="check-item" key={index}>
                  <input type="checkbox" checked={checkedItems.includes(index)} onChange={() => toggleCheck(index)} />
                  {getItemText(item)}
                </label>
              )) : (
                <div className="empty-analysis compact-empty">
                  <span>✓</span>
                  <h3>No checklist items yet</h3>
                  <p>Checklist items will appear here when the AI identifies actionable tasks.</p>
                </div>
              )}
            </div>

            <div className="analysis-card">
              <h3>✉ Questions for the client</h3>

              {analysis && questions.length ? (
                <>
                  <ol className="questions-list">
                    {questions.map((item, index) => <li key={index}>{getItemText(item)}</li>)}
                  </ol>
                  <div className="brief-actions">
                    <button className="analyse-button" onClick={handleCopyQuestions}>Copy Questions ↗</button>
                  </div>
                  {questionCopyMessage && <p className="copy-message">{questionCopyMessage}</p>}
                </>
              ) : (
                <div className="empty-analysis compact-empty">
                  <span>?</span>
                  <h3>No client questions yet</h3>
                  <p>Clarification questions will appear here when the analysis identifies unanswered details.</p>
                </div>
              )}
            </div>

            <div className="analysis-card brief-editor">
              <div className="brief-header">
                <div>
                  <span className="step">STEP 03</span>
                  <h3>✧ Your editable project brief</h3>
                  <p className="muted">Review and edit before sharing.</p>
                </div>
                <span className="document-icon">▤</span>
              </div>

              <textarea className="brief-textarea" value={briefText} onChange={e => {
                setBriefText(e.target.value)
                setCopyMessage('')
                setSaveMessage('')
                setPdfMessage('')
              }} />

              <div className="brief-actions">
                <span className="muted">You can edit this draft.</span>
                <button className="clear-button" onClick={handleSaveBrief}>Save Brief ♡</button>
                <button className="clear-button" onClick={handleDownloadPDF}>Download PDF ↓</button>
                <button className="analyse-button" onClick={handleCopyBrief}>Copy Brief ↗</button>
              </div>

              {copyMessage && <p className="copy-message">{copyMessage}</p>}
              {saveMessage && <p className="copy-message">{saveMessage}</p>}
              {pdfMessage && <p className="copy-message">{pdfMessage}</p>}
            </div>
          </section>
        )}

        <section className="analysis-card navigation-placeholder" id="scope-section">
          <span className="step">SCOPE PROTECTION</span>
          <h3>⇄ Scope Change Detector</h3>
          <p className="muted">Compare an updated client request against the currently analysed original request.</p>

          {!analysis && <p className="scope-hint">First analyse a project request above. Then return here with the revised request.</p>}

          <textarea
            className="scope-textarea"
            value={scopeRequest}
            onChange={e => {
              setScopeRequest(e.target.value)
              setScopeError('')
              setScopeResult(null)
            }}
            placeholder="Paste the updated client request here..."
            disabled={scopeLoading}
          />

          {scopeError && <p className="error-message" role="alert">{scopeError}</p>}

          <button className="analyse-button" onClick={handleScopeCompare} disabled={!analysis || scopeLoading}>
            {scopeLoading ? 'Comparing requests...' : 'Compare Scope Changes ↗'}
          </button>

          {scopeResult && (
            <div className="scope-results">
              <p className="scope-hint">Review the original wording before treating any item as a confirmed scope change.</p>

              <div className="scope-group added">
                <h4>＋ Added requirements ({scopeResult.added.length})</h4>
                {scopeResult.added.length ? <ul>{scopeResult.added.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p>None identified.</p>}
              </div>

              <div className="scope-group removed">
                <h4>− Removed requirements ({scopeResult.removed.length})</h4>
                {scopeResult.removed.length ? <ul>{scopeResult.removed.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p>None identified.</p>}
              </div>

              <div className="scope-group modified">
                <h4>↔ Possible modifications ({scopeResult.modified.length})</h4>
                {scopeResult.modified.length ? scopeResult.modified.map((item, i) => (
                  <div className="scope-modification" key={i}>
                    <p><strong>Before:</strong> {item.before}</p>
                    <p><strong>After:</strong> {item.after}</p>
                  </div>
                )) : <p>None identified.</p>}
              </div>

              <button className="clear-button" onClick={handleUseUpdatedRequest}>
                Use Updated Request as Current Brief ↗
              </button>
            </div>
          )}
        </section>

        <section className="analysis-card navigation-placeholder" id="saved-briefs">
          <span className="step">MY WORKSPACE</span>
          <h3>▤ My Briefs</h3>
          <p className="muted">Your saved project briefs are stored in this browser.</p>

          {!savedBriefs.length ? (
            <div className="empty-analysis">
              <span>▤</span>
              <h3>No saved briefs yet</h3>
              <p>Your saved project briefs will appear here after you save one.</p>
            </div>
          ) : (
            <div className="saved-list">
              {savedBriefs.map(saved => (
                <div className="saved-item" key={saved.id}>
                  <h3>{saved.title}</h3>
                  <p className="muted">Saved: {saved.date}</p>
                  <p>{(saved.request || '').length > 150 ? saved.request.slice(0, 150) + '...' : saved.request}</p>
                  <div className="saved-actions">
                    <button className="analyse-button" onClick={() => handleOpenBrief(saved)}>Open Brief ↗</button>
                    <button className="clear-button" onClick={() => handleDeleteBrief(saved.id)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="analysis-card navigation-placeholder" id="history-section">
          <span className="step">ACTIVITY</span>
          <h3>◷ Analysis History</h3>
          <p className="muted">Your saved analyses appear here. Open any item to continue working on it.</p>

          {!savedBriefs.length ? (
            <div className="empty-analysis">
              <span>◷</span>
              <h3>No analysis history yet</h3>
              <p>Save a project brief to add it to your history.</p>
            </div>
          ) : (
            <div className="saved-list">
              {savedBriefs.map(saved => (
                <div className="saved-item history-item" key={`history-${saved.id}`}>
                  <h3>{saved.title}</h3>
                  <p className="muted">{saved.date}</p>
                  <p>{(saved.request || '').length > 180 ? saved.request.slice(0, 180) + '...' : saved.request}</p>
                  <button className="analyse-button" onClick={() => handleOpenBrief(saved)}>Reopen Analysis ↗</button>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer>BRIEFREADY · Built for clarity, designed for better projects.</footer>
      </main>
    </div>
  )
}

export default App
