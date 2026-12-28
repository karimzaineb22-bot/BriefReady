
import { useState } from 'react'
import './App.css'
import { analyseRequest } from './services/api'

const EMPTY_BRIEF =
  'PROJECT BRIEF\n\nProject overview: To be confirmed.\n\nDeliverables: To be confirmed.\n\nTimeline: To be confirmed.\n\nConstraints: To be confirmed.\n\nOutstanding decisions: To be confirmed.'

function getItemText(item) {
  if (typeof item === 'string') return item

  return (
    item?.requirement ||
    item?.question ||
    item?.text ||
    item?.item ||
    item?.title ||
    'Details to be confirmed'
  )
}

function getBriefText(brief) {
  if (!brief || typeof brief !== 'object') return EMPTY_BRIEF

  return [
    'PROJECT BRIEF',
    '',
    `Project overview: ${brief.overview || 'To be confirmed.'}`,
    '',
    `Deliverables: ${brief.deliverables || 'To be confirmed.'}`,
    '',
    `Timeline: ${brief.timeline || 'To be confirmed.'}`,
    '',
    `Constraints: ${brief.constraints || 'To be confirmed.'}`,
    '',
    `Outstanding decisions: ${brief.outstanding_decisions || 'To be confirmed.'}`
  ].join('\n')
}

function App() {
  const [request, setRequest] = useState('')
  const [submittedRequest, setSubmittedRequest] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [activeTab, setActiveTab] = useState('confirmed')
  const [activeNav, setActiveNav] = useState('overview')
  const [checkedItems, setCheckedItems] = useState([])
  const [briefText, setBriefText] = useState(EMPTY_BRIEF)
  const [copyMessage, setCopyMessage] = useState('')
  const [saveMessage, setSaveMessage] = useState('')

  const [savedBriefs, setSavedBriefs] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem('briefready_saved_briefs') || '[]'
      )
    } catch {
      return []
    }
  })

  const navigate = (section) => {
    setActiveNav(section)

    const targets = {
      overview: null,
      new: 'new-brief',
      saved: 'saved-briefs',
      history: 'history-section'
    }

    if (section === 'overview') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    document.getElementById(targets[section])?.scrollIntoView({
      behavior: 'smooth',
      block: 'center'
    })
  }

  // Save briefs whenever the saved list changes.
  const persistBriefs = (updatedBriefs) => {
    setSavedBriefs(updatedBriefs)

    try {
      localStorage.setItem(
        'briefready_saved_briefs',
        JSON.stringify(updatedBriefs)
      )
    } catch {
      setSaveMessage('Could not save. Browser storage may be full.')
    }
  }

  // Connect the Analyse button to the Flask API.
  const handleAnalyse = async () => {
    if (!request.trim()) {
      setError('Please paste a project request first.')
      return
    }

    if (request.trim().length < 20) {
      setError('Please provide a little more detail about the project.')
      return
    }

    setError('')
    setLoading(true)
    setAnalysis(null)
    setSubmittedRequest(request.trim())
    setActiveTab('confirmed')
    setCheckedItems([])
    setCopyMessage('')
    setSaveMessage('')
    setActiveNav('new')

    try {
      const result = await analyseRequest(request.trim())

      setAnalysis(result)
      setBriefText(getBriefText(result.brief))
    } catch (err) {
      setError(
        err.message || 'Something went wrong. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    if (loading) return

    setRequest('')
    setSubmittedRequest('')
    setError('')
    setAnalysis(null)
    setCheckedItems([])
    setCopyMessage('')
    setSaveMessage('')
    setBriefText(EMPTY_BRIEF)
  }

  const toggleCheck = (item) => {
    setCheckedItems((previous) =>
      previous.includes(item)
        ? previous.filter((value) => value !== item)
        : [...previous, item]
    )
  }

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefText)
      setCopyMessage('Brief copied successfully!')
    } catch {
      setCopyMessage('Copy failed. Please select and copy manually.')
    }
  }

  const handleSaveBrief = () => {
    if (!submittedRequest) {
      setSaveMessage('Please analyse a project request before saving.')
      return
    }

    const enteredTitle = window.prompt(
      'Give this project brief a title:',
      'My Project Brief'
    )

    if (enteredTitle === null) return

    const title = enteredTitle.trim()

    if (!title) {
      setSaveMessage('Please enter a project title.')
      return
    }

    const newBrief = {
      id: Date.now(),
      title,
      request: submittedRequest,
      brief: briefText,
      checklist: checkedItems,
      analysis,
      date: new Date().toLocaleString()
    }

    persistBriefs([newBrief, ...savedBriefs])
    setSaveMessage('Your brief has been saved successfully!')
  }

  const handleOpenBrief = (saved) => {
    setRequest(saved.request)
    setSubmittedRequest(saved.request)
    setBriefText(saved.brief)
    setCheckedItems(saved.checklist || [])
    setAnalysis(saved.analysis || null)
    setActiveTab('confirmed')
    setCopyMessage('')
    setSaveMessage('')
    setError('')
    setActiveNav('new')

    document.getElementById('new-brief')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }

  const handleDeleteBrief = (id) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this saved brief?'
    )

    if (!confirmed) return

    persistBriefs(savedBriefs.filter((brief) => brief.id !== id))
  }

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

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>✦ BriefReady</h2>
        <p className="tagline">Clarity before commitment.</p>

        <nav>
          <a
            className={activeNav === 'overview' ? 'active' : ''}
            onClick={() => navigate('overview')}
          >
            ⌂ Overview
          </a>

          <a
            className={activeNav === 'new' ? 'active' : ''}
            onClick={() => navigate('new')}
          >
            ✧ New Brief
          </a>

          <a
            className={activeNav === 'saved' ? 'active' : ''}
            onClick={() => navigate('saved')}
          >
            ▤ My Briefs
          </a>

          <a
            className={activeNav === 'history' ? 'active' : ''}
            onClick={() => navigate('history')}
          >
            ◷ History
          </a>
        </nav>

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
            <h1>
              Let's make things<br />
              <span>clear from the start.</span>
            </h1>
            <p className="description">
              Turn vague project requests into clear, actionable briefs.
              No guesswork. Just clarity.
            </p>
          </div>

          <div className="robot">
            <div className="robot-face">
              <span>• •</span>
              <small>ᴗ</small>
            </div>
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
            onChange={(e) => {
              setRequest(e.target.value)
              setError('')
            }}
            maxLength={5000}
            disabled={loading}
            placeholder="Example: I need a modern website for my bakery. It should be simple, attractive and ready ASAP..."
          />

          <div className="input-footer">
            <span>✧ Your original wording stays visible.</span>
            <span>{request.length}/5000 characters</span>
          </div>

          {error && <p className="error-message">{error}</p>}

          <div className="action-row">
            <button
              className="clear-button"
              onClick={handleClear}
              disabled={loading}
            >
              Clear
            </button>

            <button
              className="analyse-button"
              onClick={handleAnalyse}
              disabled={loading}
            >
              {loading ? 'Analysing...' : 'Analyse Request ↗'}
            </button>
          </div>
        </section>

        {loading && (
          <section
            className="analysis-card"
            style={{
              textAlign: 'center',
              padding: '38px 24px',
              marginTop: '24px'
            }}
          >
            <div className="robot" style={{ margin: '0 auto 20px' }}>
              <div className="robot-face">
                <span>• •</span>
                <small>ᴗ</small>
              </div>
              <div className="robot-body">✦</div>
              <span className="sparkle sparkle-one">✧</span>
              <span className="sparkle sparkle-two">✦</span>
            </div>

            <h2>Analysing your request</h2>
            <p className="muted" style={{ marginTop: '10px' }}>
              Separating confirmed requirements from unclear details...
            </p>
            <p className="muted" style={{ marginTop: '16px' }}>
              Please wait while BriefReady processes your request.
            </p>
          </section>
        )}

        {submittedRequest && !loading && (
          <section className="results-area">
            <div className="results-heading">
              <div>
                <span className="step">STEP 02</span>
                <h2>Your project analysis</h2>
                <p>
                  {analysis
                    ? 'Your AI analysis is ready.'
                    : 'Your request has been captured.'}
                </p>
              </div>

              <span className="pending-label">
                {analysis ? 'Analysis complete' : 'Analysis unavailable'}
              </span>
            </div>

            {analysis && (
              <>
                <div className="status-grid">
                  <div className="status-card confirmed">
                    <span>✓</span>
                    <h3>Confirmed</h3>
                    <p>Explicitly stated requirements</p>
                    <strong>{confirmed.length} found</strong>
                  </div>

                  <div className="status-card unclear">
                    <span>?</span>
                    <h3>Unclear</h3>
                    <p>Vague or ambiguous wording</p>
                    <strong>{unclear.length} found</strong>
                  </div>

                  <div className="status-card missing">
                    <span>＋</span>
                    <h3>Missing</h3>
                    <p>Decisions not provided</p>
                    <strong>{missing.length} found</strong>
                  </div>
                </div>
              </>
            )}

            <div className="analysis-card">
              <h3>✧ Original client request</h3>
              <p className="original-text">{submittedRequest}</p>
              <span className="evidence-note">
                Original wording preserved for evidence checking.
              </span>
            </div>

            <div className="analysis-card">
              <h3>Requirement classification</h3>

              <div className="tab-row">
                {['confirmed', 'unclear', 'missing'].map((tab) => (
                  <button
                    key={tab}
                    className={activeTab === tab ? 'tab active-tab' : 'tab'}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>

              {analysis ? (
                currentItems.length > 0 ? (
                  <div style={{ display: 'grid', gap: '14px', marginTop: '20px' }}>
                    {currentItems.map((item, index) => (
                      <div
                        key={index}
                        style={{
                          padding: '16px',
                          border: '1px solid #e7e0ee',
                          borderRadius: '12px',
                          background: '#faf8fc'
                        }}
                      >
                        <strong>{getItemText(item)}</strong>

                        {item?.evidence && (
                          <p className="evidence-note" style={{ marginTop: '10px' }}>
                            Evidence: "{item.evidence}"
                          </p>
                        )}

                        {item?.reason && (
                          <p className="muted" style={{ marginTop: '8px' }}>
                            Why it needs clarification: {item.reason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="empty-analysis">
                    <span>✧</span>
                    <h3>No {activeTab} items returned</h3>
                    <p>
                      The backend did not identify any items in this category.
                    </p>
                  </div>
                )
              ) : (
                <div className="empty-analysis">
                  <span>!</span>
                  <h3>Analysis not available</h3>
                  <p>
                    The request could not be analysed. Check the server
                    connection and try again.
                  </p>
                  <button
                    className="analyse-button"
                    onClick={handleAnalyse}
                    style={{ marginTop: '14px' }}
                  >
                    Try Again ↗
                  </button>
                </div>
              )}
            </div>

            <div className="analysis-card">
              <h3>▤ Deliverables checklist</h3>
              <p className="muted">
                Checklist items returned by the analysis engine.
              </p>

              {analysis && checklist.length > 0 ? (
                checklist.map((item, index) => (
                  <label className="check-item" key={index}>
                    <input
                      type="checkbox"
                      checked={checkedItems.includes(index)}
                      onChange={() => toggleCheck(index)}
                    />
                    {getItemText(item)}
                  </label>
                ))
              ) : (
                <p className="muted" style={{ marginTop: '16px' }}>
                  {analysis
                    ? 'No checklist items were returned.'
                    : 'Checklist unavailable until analysis succeeds.'}
                </p>
              )}
            </div>

            <div className="analysis-card">
              <h3>✉ Questions for the client</h3>

              {analysis && questions.length > 0 ? (
                <ol style={{ paddingLeft: '22px', lineHeight: '1.9' }}>
                  {questions.map((item, index) => (
                    <li key={index}>{getItemText(item)}</li>
                  ))}
                </ol>
              ) : (
                <div className="empty-analysis">
                  <span>?</span>
                  <p>
                    {analysis
                      ? 'No clarification questions were returned.'
                      : 'Questions will appear after successful analysis.'}
                  </p>
                </div>
              )}
            </div>

            <div className="analysis-card brief-editor">
              <div className="brief-header">
                <div>
                  <span className="step">STEP 03</span>
                  <h3>✧ Your editable project brief</h3>
                  <p className="muted">
                    Review and edit before sharing with your client.
                  </p>
                </div>
                <span className="document-icon">▤</span>
              </div>

              <textarea
                className="brief-textarea"
                value={briefText}
                onChange={(e) => {
                  setBriefText(e.target.value)
                  setCopyMessage('')
                  setSaveMessage('')
                }}
              />

              <div className="brief-actions">
                <span className="muted">You can edit this draft.</span>
                <button className="clear-button" onClick={handleSaveBrief}>
                  Save Brief ♡
                </button>
                <button className="analyse-button" onClick={handleCopyBrief}>
                  Copy Brief ↗
                </button>
              </div>

              {copyMessage && <p className="copy-message">{copyMessage}</p>}
              {saveMessage && <p className="copy-message">{saveMessage}</p>}
            </div>
          </section>
        )}

        <section className="analysis-card navigation-placeholder" id="saved-briefs">
          <span className="step">MY WORKSPACE</span>
          <h3>▤ My Briefs</h3>
          <p className="muted">
            Your saved project briefs are stored in this browser.
          </p>

          {savedBriefs.length === 0 ? (
            <div className="empty-analysis">
              <span>▤</span>
              <h3>No saved briefs yet</h3>
              <p>Once you save a project brief, it will appear here.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '14px', marginTop: '20px' }}>
              {savedBriefs.map((saved) => (
                <div
                  key={saved.id}
                  style={{
                    padding: '18px',
                    border: '1px solid #e7e0ee',
                    borderRadius: '14px',
                    background: '#faf8fc'
                  }}
                >
                  <h3>{saved.title}</h3>
                  <p className="muted" style={{ margin: '8px 0' }}>
                    Saved: {saved.date}
                  </p>
                  <p style={{ marginBottom: '14px', lineHeight: '1.6' }}>
                    {saved.request.length > 150
                      ? saved.request.slice(0, 150) + '...'
                      : saved.request}
                  </p>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      className="analyse-button"
                      onClick={() => handleOpenBrief(saved)}
                    >
                      Open Brief ↗
                    </button>
                    <button
                      className="clear-button"
                      onClick={() => handleDeleteBrief(saved.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="analysis-card navigation-placeholder" id="history-section">
          <span className="step">ACTIVITY</span>
          <h3>◷ Analysis History</h3>
          <p className="muted">
            Your previous project analyses will appear here once history
            functionality is added.
          </p>
        </section>

        <footer>
          BRIEFREADY · Built for clarity, designed for better projects.
        </footer>
      </main>
    </div>
  )
}

export default App
