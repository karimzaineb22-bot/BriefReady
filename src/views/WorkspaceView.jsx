import { useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CircleHelp,
  PlusCircle,
  RefreshCw,
} from 'lucide-react'
import {
  computeClarityMetrics,
  deriveTitleFromRequest,
  formatBriefMarkdown,
  getClarityBand,
  parseBriefTextToFieldsSafe,
} from '../utils/briefFormatters'
import { RequestComposer } from '../components/analysis/RequestComposer'
import { AnalysisLoader } from '../components/analysis/AnalysisLoader'
import { EvidenceViewer } from '../components/analysis/EvidenceViewer'
import { RequirementsTabs } from '../components/analysis/RequirementsTabs'
import { DeliverablesChecklist } from '../components/analysis/DeliverablesChecklist'
import { ClientQuestions } from '../components/analysis/ClientQuestions'
import { BriefEditor } from '../components/analysis/BriefEditor'
import { StatusBadge } from '../components/ui/StatusBadge'

export function WorkspaceView({
  request,
  onRequestChange,
  submittedRequest,
  loading,
  error,
  analysis,
  briefText,
  briefRevision,
  activeBriefId,
  activeBriefTitle,
  briefStatus,
  onBriefStatusChange,
  versionCount,
  isDirty,
  composerCollapsed,
  onComposerCollapsedChange,
  scrollToResultsTick,
  onBriefTextChange,
  onOpenPreview,
  onOpenVersionHistory,
  checkedItems,
  onToggleCheck,
  activeTab,
  onTabChange,
  onAnalyse,
  onClear,
  onSave,
  onSaveAsCopy,
  onResetToAiDraft,
  onCopyText,
  onExportFile,
  backendStatus,
  onRetryHealth,
}) {
  const [activeHighlight, setActiveHighlight] = useState(null)
  const resultsRef = useRef(null)

  useEffect(() => {
    if (!scrollToResultsTick || !analysis || loading) return
    const frame = requestAnimationFrame(() => {
      resultsRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [scrollToResultsTick, analysis, loading])

  const confirmed = analysis?.confirmed || []
  const unclear = analysis?.unclear || []
  const missing = analysis?.missing || []
  const checklist = analysis?.checklist || []
  const questions = analysis?.questions || []

  const metrics = computeClarityMetrics(analysis)
  const band = getClarityBand(metrics.score)

  const confirmedPct = metrics.total ? (metrics.confirmed / metrics.total) * 100 : 0
  const unclearPct = metrics.total ? (metrics.unclear / metrics.total) * 100 : 0
  const missingPct = metrics.total ? (metrics.missing / metrics.total) * 100 : 0

  const step1Done = Boolean(submittedRequest && analysis && !loading)
  const step2Active = Boolean(loading || (submittedRequest && !analysis))

  const effectiveTitle =
    activeBriefTitle?.trim() || deriveTitleFromRequest(submittedRequest)

  const handleCopyChecklist = () => {
    const lines = checklist.map((item, idx) => {
      const text =
        typeof item === 'string'
          ? item
          : item?.item || item?.requirement || item?.text || ''
      return `- [ ] ${text || `Item ${idx + 1}`}`
    })
    onCopyText(lines.join('\n'), 'Deliverables checklist copied!')
  }

  const handleCopyAllQuestions = () => {
    const lines = [
      'Hi — thanks for sharing your project details! Before we lock in the scope and timeline, could you help clarify a few quick questions?',
      '',
      ...questions.map((item, idx) => {
        const text =
          typeof item === 'string'
            ? item
            : item?.question || item?.requirement || item?.text || ''
        return `${idx + 1}. ${text}`
      }),
    ]
    onCopyText(lines.join('\n'), 'Client questions copied!')
  }

  const handleExportMarkdown = () => {
    const parsed = parseBriefTextToFieldsSafe(briefText)
    const md =
      !parsed.ok && parsed.hasUnstructuredContent
        ? `# ${effectiveTitle}\n\n${briefText.trim()}`
        : formatBriefMarkdown(
            effectiveTitle,
            parsed.fields,
            analysis,
            checkedItems
          )
    onExportFile(md, 'md', 'text/markdown;charset=utf-8', effectiveTitle)
  }

  const handleExportTxt = () => {
    onExportFile(briefText, 'txt', 'text/plain;charset=utf-8', effectiveTitle)
  }

  return (
    <div className="view-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {activeBriefId && activeBriefTitle
              ? activeBriefTitle
              : 'Project brief workspace'}
          </h1>
          <p className="page-subtitle">
            Analyse raw client requirements, verify every claim against verbatim quotes,
            and finalize a clear project brief.
          </p>
        </div>

        <div className="page-actions">
          {isDirty && (
            <span className="unsaved-pill" role="status">
              Unsaved changes
            </span>
          )}
          {analysis && (
            <StatusBadge tone="confirmed" dot>
              Analysis complete
            </StatusBadge>
          )}
        </div>
      </div>

      <div className="workspace-stepper" aria-label="Workflow progress">
        <span className={`stepper-item${step1Done ? ' done' : ' active'}`}>
          <span className="stepper-dot">
            {step1Done ? <Check size={12} /> : '1'}
          </span>
          Client Request
        </span>
        <span className="stepper-sep" aria-hidden="true" />
        <span
          className={`stepper-item${
            step1Done ? ' done' : step2Active ? ' active' : ''
          }`}
        >
          <span className="stepper-dot">
            {step1Done ? <Check size={12} /> : '2'}
          </span>
          AI Analysis &amp; Evidence
        </span>
        <span className="stepper-sep" aria-hidden="true" />
        <span className={`stepper-item${step1Done ? ' active' : ''}`}>
          <span className="stepper-dot">3</span>
          Review &amp; Export Brief
        </span>
      </div>

      <RequestComposer
        request={request}
        submittedRequest={submittedRequest}
        onChange={onRequestChange}
        onAnalyse={() => {
          setActiveHighlight(null)
          onAnalyse()
        }}
        onClear={() => {
          setActiveHighlight(null)
          onClear()
        }}
        loading={loading}
        error={error}
        backendStatus={backendStatus}
        onRetryHealth={onRetryHealth}
        collapsed={composerCollapsed}
        onExpand={() => onComposerCollapsedChange(false)}
        onCollapse={() => onComposerCollapsedChange(true)}
        hasAnalysis={Boolean(analysis)}
      />

      {loading && <AnalysisLoader />}

      {submittedRequest && !loading && (
        <div
          className="results-stack results-scroll-anchor"
          ref={resultsRef}
        >
          {analysis ? (
            <>
              <div className="workspace-results-grid">
                <div className="workspace-main-col">
                  <section className="clarity-banner" aria-label="Clarity summary">
                    <div className="clarity-score-card">
                      <div className="clarity-score-top">
                        <div>
                          <span className="metric-label">Clarity Score</span>
                          <div className="clarity-score-number tabular-nums" style={{ marginTop: 2 }}>
                            {metrics.score}%
                          </div>
                        </div>
                        <StatusBadge tone={band.tone}>{band.label}</StatusBadge>
                      </div>

                      <div>
                        <div className="meter-track" aria-label="Requirement breakdown bar">
                          <div
                            className="meter-seg confirmed"
                            style={{ width: `${confirmedPct}%` }}
                          />
                          <div
                            className="meter-seg unclear"
                            style={{ width: `${unclearPct}%` }}
                          />
                          <div
                            className="meter-seg missing"
                            style={{ width: `${missingPct}%` }}
                          />
                        </div>
                        <div className="clarity-meta-row">
                          <span>{metrics.total} total findings</span>
                          <span>Confirmed · Unclear · Missing</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className={`summary-stat-card confirmed${activeTab === 'confirmed' ? ' selected' : ''}`}
                      onClick={() => onTabChange('confirmed')}
                    >
                      <div className="summary-stat-top">
                        <span>Confirmed</span>
                        <CheckCircle2 size={14} />
                      </div>
                      <div className="summary-stat-value tabular-nums">{confirmed.length}</div>
                      <div className="summary-stat-label">Explicitly stated</div>
                    </button>

                    <button
                      type="button"
                      className={`summary-stat-card unclear${activeTab === 'unclear' ? ' selected' : ''}`}
                      onClick={() => onTabChange('unclear')}
                    >
                      <div className="summary-stat-top">
                        <span>Unclear</span>
                        <CircleHelp size={14} />
                      </div>
                      <div className="summary-stat-value tabular-nums">{unclear.length}</div>
                      <div className="summary-stat-label">Needs review</div>
                    </button>

                    <button
                      type="button"
                      className={`summary-stat-card missing${activeTab === 'missing' ? ' selected' : ''}`}
                      onClick={() => onTabChange('missing')}
                    >
                      <div className="summary-stat-top">
                        <span>Missing</span>
                        <PlusCircle size={14} />
                      </div>
                      <div className="summary-stat-value tabular-nums">{missing.length}</div>
                      <div className="summary-stat-label">Not decided</div>
                    </button>
                  </section>

                  <RequirementsTabs
                    confirmed={confirmed}
                    unclear={unclear}
                    missing={missing}
                    activeTab={activeTab}
                    onTabChange={(tab) => {
                      onTabChange(tab)
                      if (tab === 'missing') setActiveHighlight(null)
                    }}
                    activeHighlight={activeHighlight}
                    onSelectHighlight={setActiveHighlight}
                  />

                  <DeliverablesChecklist
                    items={checklist}
                    checkedKeys={checkedItems}
                    onToggle={onToggleCheck}
                    onCopyChecklist={handleCopyChecklist}
                  />

                  <ClientQuestions
                    questions={questions}
                    onCopyOne={(text) => onCopyText(text, 'Question copied!')}
                    onCopyAll={handleCopyAllQuestions}
                  />
                </div>

                <div className="workspace-side-col">
                  <EvidenceViewer
                    originalText={submittedRequest}
                    activeHighlight={activeHighlight}
                    onClearHighlight={() => setActiveHighlight(null)}
                    onQuickSave={onSave}
                    onQuickCopy={() => onCopyText(briefText, 'Project brief copied to clipboard!')}
                    isEditingSaved={Boolean(activeBriefId)}
                  />
                </div>
              </div>

              <BriefEditor
                key={briefRevision}
                briefText={briefText}
                aiBrief={analysis?.brief || null}
                briefTitle={effectiveTitle}
                status={briefStatus}
                onStatusChange={onBriefStatusChange}
                versionCount={versionCount}
                isEditingSaved={Boolean(activeBriefId)}
                isDirty={isDirty}
                onBriefTextChange={onBriefTextChange}
                onPreview={onOpenPreview}
                onOpenVersionHistory={onOpenVersionHistory}
                onCopy={() => onCopyText(briefText, 'Project brief copied to clipboard!')}
                onSave={onSave}
                onSaveAsCopy={onSaveAsCopy}
                onResetToAiDraft={onResetToAiDraft}
                onExportMarkdown={handleExportMarkdown}
                onExportTxt={handleExportTxt}
              />
            </>
          ) : (
            <section className="card card-pad" style={{ textAlign: 'center', padding: '40px 24px' }}>
              <div className="empty-icon" style={{ background: 'var(--danger-bg)', color: 'var(--danger-text)' }}>
                <AlertCircle size={22} />
              </div>
              <h3 className="empty-title">Analysis could not be completed</h3>
              <p className="empty-desc">
                {error || 'Check that the Flask backend is running and try again.'}
              </p>
              <div style={{ marginTop: 16 }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={onAnalyse}
                >
                  <RefreshCw size={15} />
                  Retry Analysis
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
