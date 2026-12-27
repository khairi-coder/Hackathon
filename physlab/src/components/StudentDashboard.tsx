import { useEffect, useMemo, useReducer, useState } from 'react'
import {
  experiments,
  learningProgress,
  type Experiment,
} from '../data/dashboardData'
import { Icon, type IconName } from './Icon'
import SimplePendulumExperiment, { PendulumPreparation } from './SimplePendulumExperiment'
import type { StudentProfile } from '../data/studentProfile'
import { readStudentPendulumProgress, resetStudentSavedProgress, subscribeToStudentProgress, updateStudentPendulumProgress, type StudentPendulumProgress } from '../data/studentProgress'
import './StudentDashboard.css'

export type DashboardView = 'dashboard' | 'library' | 'progress' | 'results' | 'settings'

type StudentDashboardProps = {
  view: DashboardView
  onViewChange: (view: DashboardView) => void
  student: StudentProfile
  onProfileChange: (profile: StudentProfile) => void
  onResetSavedData: () => void
}

function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('') || 'S'
}

const navigation: { id: DashboardView; label: string; icon: IconName }[] = [
  { id: 'library', label: 'Experiment Library', icon: 'book' },
  { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { id: 'progress', label: 'My Progress', icon: 'activity' },
  { id: 'results', label: 'Results', icon: 'chart' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
]

const viewTitles: Record<DashboardView, { title: string; subtitle: string }> = {
  dashboard: { title: 'Your workspace', subtitle: 'A quick look at your learning so far.' },
  library: { title: 'Experiment library', subtitle: 'Choose a practical and learn by trying it.' },
  progress: { title: 'My progress', subtitle: 'Track your saved Simple Pendulum practical.' },
  results: { title: 'Your results', subtitle: 'Review your Simple Pendulum readings and assessment.' },
  settings: { title: 'Settings', subtitle: 'Personalize your PhysLab workspace.' },
}

const experimentTopics = ['All topics', ...new Set(experiments.map((experiment) => experiment.topic))]
const getPendulumEquipmentPassKey = (student: StudentProfile) => `physlab.simplePendulumEquipmentPassed:${student.name.trim().toLowerCase()}:${student.grade.trim().toLowerCase()}`

function pendulumProgressPercent(progress: StudentPendulumProgress) {
  if (progress.assessmentSubmittedAt) return 100
  const validReadings = progress.readings.filter((reading) => Number(reading.length) > 0 && Number(reading.oscillations) > 0 && Number(reading.totalTime) > 0).length
  return Math.min(90, (progress.equipmentPassed ? 10 : 0) + (progress.assemblyCompleted ? 15 : 0) + Math.min(validReadings, 3) * 20 + (progress.startedAt ? 5 : 0))
}

function dashboardExperiments(progress: StudentPendulumProgress) {
  const progressPercent = pendulumProgressPercent(progress)
  return experiments.map((experiment) => experiment.id === 'simple-pendulum'
    ? { ...experiment, progress: progressPercent, status: progressPercent === 100 ? 'Completed' as const : progressPercent > 0 ? 'In progress' as const : 'Not started' as const }
    : { ...experiment, progress: 0, status: 'Not started' as const })
}

function ProgressBar({ value, color = 'blue' }: { value: number; color?: string }) {
  return (
    <div
      className="dashboard-progress-track"
      role="progressbar"
      aria-label="Learning progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <span className={`dashboard-progress-fill ${color}`} style={{ width: `${value}%` }} />
    </div>
  )
}

function Sidebar({ view, onViewChange, open, onClose }: {
  view: DashboardView
  onViewChange: (view: DashboardView) => void
  open: boolean
  onClose: () => void
}) {
  return (
    <>
      {open && <button className="dashboard-scrim" aria-label="Close navigation" onClick={onClose} />}
      <aside className={`dashboard-sidebar${open ? ' is-open' : ''}`}>
        <a className="dashboard-brand" href="#top" aria-label="PhysLab landing page" onClick={onClose}>
          <span className="brand-mark"><Icon name="logo" size={21} /></span>
          <span>phys<span>lab</span><small>STUDENT LAB</small></span>
        </a>
        <div className="sidebar-label">WORKSPACE</div>
        <nav className="dashboard-nav" aria-label="Student dashboard">
          {navigation.map((item) => (
            <button
              key={item.id}
              className={`dashboard-nav-item${view === item.id ? ' is-active' : ''}`}
              aria-current={view === item.id ? 'page' : undefined}
              onClick={() => { onViewChange(item.id); onClose() }}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.label}</span>
              {item.id === 'library' && <span className="nav-count">{String(experiments.length).padStart(2, '0')}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="sidebar-help">
          <span className="help-spark"><Icon name="spark" size={17} /></span>
          <b>Keep asking why.</b>
          <p>Every great discovery starts with a question.</p>
        </div>
        <div className="sidebar-status"><span /> Lab systems online</div>
      </aside>
    </>
  )
}

function DashboardTopbar({ onMenuClick, onViewChange, student }: { onMenuClick: () => void; onViewChange: (view: DashboardView) => void; student: StudentProfile }) {
  return (
    <header className="dashboard-topbar">
      <button className="dashboard-menu-button" aria-label="Open dashboard navigation" onClick={onMenuClick}>
        <Icon name="menu" size={20} />
      </button>
      <div className="topbar-context"><span>STUDENT WORKSPACE</span><b>{student.name ? `Hello, ${student.name}` : 'Your learning space'}</b></div>
      <div className="topbar-right"><span className="semester-pill"><i /> {student.grade || 'LEARNING SESSION'}</span><button className="student-avatar" aria-label="View your progress" title="View your progress" onClick={() => onViewChange('progress')}>{student.name ? getInitials(student.name) : <Icon name="spark" size={15} />}</button></div>
    </header>
  )
}

function ExperimentTile({ item, status, assessmentScore, onOpen }: { item: Experiment; status: Experiment['status']; assessmentScore: number | null; onOpen: () => void }) {
  return (
    <article className="dashboard-experiment-card">
      <div className={`dashboard-experiment-icon ${item.accent}`}><Icon name={item.icon} size={20} /></div>
      <div className="dashboard-experiment-body">
        <div className="dashboard-card-meta"><span>{item.topic}</span><span className="meta-dot">·</span><span>{item.difficulty}</span></div>
        <h3>{item.name}</h3>
        <div className={`practical-status-label${status === 'Completed' ? ' is-complete' : ''}`}><span>{status}</span>{assessmentScore !== null && <b>Assessment {assessmentScore}%</b>}</div>
        <div className="dashboard-card-foot"><span><Icon name="clock" size={13} /> {item.duration}</span><button onClick={onOpen}>View practical <Icon name="arrow" size={14} /></button></div>
      </div>
    </article>
  )
}

function DashboardHome({ onViewChange, onStartPractical, onOpenExperiment, student, progress }: { onViewChange: (view: DashboardView) => void; onStartPractical: () => void; onOpenExperiment: (experimentId: string) => void; student: StudentProfile; progress: StudentPendulumProgress }) {
  const progressExperiments = dashboardExperiments(progress)
  const completed = progressExperiments.filter((experiment) => experiment.status === 'Completed').length
  const inProgress = progressExperiments.filter((experiment) => experiment.status === 'In progress').length
  const overallProgress = Math.round(progressExperiments.reduce((sum, experiment) => sum + experiment.progress, 0) / progressExperiments.length)
  const mechanicsProgress = Math.round(progressExperiments.filter((experiment) => experiment.topic === 'Mechanics').reduce((sum, experiment) => sum + experiment.progress, 0) / progressExperiments.filter((experiment) => experiment.topic === 'Mechanics').length)
  const featured = experiments.slice(0, 3)
  const experimentById = new Map(experiments.map((experiment) => [experiment.id, experiment]))
  const activities = progress.updatedAt ? [{ id: 'simple-pendulum-live', experimentId: 'simple-pendulum', action: progress.assessmentSubmittedAt ? 'Completed' as const : progress.startedAt ? 'Continued' as const : 'Started' as const, when: new Date(progress.updatedAt).toLocaleString(), detail: progress.assessmentSubmittedAt ? `Assessment submitted with a score of ${progress.assessmentScore ?? 0}%. ${progress.readings.length} readings saved.` : progress.startedAt ? `${progress.readings.length} readings saved in your pendulum practical.` : `Equipment check: ${progress.equipmentLatestScore ?? 0}% on the latest of ${progress.equipmentAttempts} attempts.` }] : []

  return (
    <>
      <section className="dashboard-welcome">
        <div>
          <div className="dashboard-eyebrow"><span /> YOUR LEARNING, IN MOTION</div>
          <h1>{student.name ? `Welcome back, ${student.name}` : 'Welcome back'}<span>.</span></h1>
          <p>Ready to see physics in motion? Start the Simple Pendulum practical or continue from where you left off.</p>
        </div>
        <button className="dashboard-primary-button" onClick={onStartPractical}>Start Practical <Icon name="arrow" size={16} /></button>
        <div className="welcome-decoration" aria-hidden="true"><span className="welcome-orbit orbit-a" /><span className="welcome-orbit orbit-b" /><Icon name="atom" size={31} /></div>
      </section>

      <section className="dashboard-stats" aria-label="Progress overview">
        <article className="dashboard-stat-card"><span className="stat-icon blue"><Icon name="check" size={17} /></span><div><span className="stat-label">EXPERIMENTS COMPLETED</span><b>{completed}<small> / {experiments.length}</small></b><span className="stat-foot">{progress.assessmentSubmittedAt ? `Assessment score: ${progress.assessmentScore ?? 0}%` : inProgress ? 'Complete the assessment to finish' : 'Start the practical to begin'}</span></div><span className="stat-trend">{completed ? 'Completed' : inProgress ? 'In progress' : 'Not started'}</span></article>
        <article className="dashboard-stat-card"><span className="stat-icon cyan"><Icon name="activity" size={18} /></span><div><span className="stat-label">IN PROGRESS</span><b>{inProgress}<small> practical</small></b><span className="stat-foot">Ready when you are</span></div><span className="stat-mini-bars"><i /><i /><i /><i /></span></article>
        <article className="dashboard-stat-card"><span className="stat-icon violet"><Icon name="chart" size={18} /></span><div><span className="stat-label">LEARNING PROGRESS</span><b>{overallProgress}<small>% overall</small></b><span className="stat-foot">Based on your practical progress</span></div><span className="stat-ring"><span>{overallProgress}%</span></span></article>
      </section>

      <div className="dashboard-content-grid">
        <section className="dashboard-panel recent-panel" aria-labelledby="recent-title">
          <div className="panel-heading"><div><span className="panel-kicker">YOUR LAB JOURNAL</span><h2 id="recent-title">Recent activity</h2></div><button className="dashboard-text-button" onClick={() => onViewChange('results')}>View results <Icon name="arrow" size={14} /></button></div>
          <div className="activity-list">
            {activities.map((activity) => {
              const experiment = experimentById.get(activity.experimentId)
              if (!experiment) return null
              return <article className="activity-row" key={activity.id}>
                <span className={`activity-symbol ${experiment.accent}`}><Icon name={experiment.icon} size={16} /></span>
                <div className="activity-copy"><div><b>{experiment.name}</b><span className={`activity-status ${activity.action.toLowerCase()}`}>{activity.action}</span></div><p>{activity.detail}</p><time>{activity.when}</time></div>
                <button className="activity-open" aria-label={`Open ${experiment.name}`} onClick={() => onOpenExperiment(experiment.id)}><Icon name="arrow" size={16} /></button>
              </article>
            })}
            {activities.length === 0 && <div className="dashboard-empty"><Icon name="activity" size={18} /><b>No lab activity yet</b><span>Start the Simple Pendulum practical to see your saved progress here.</span></div>}
          </div>
        </section>
        <section className="dashboard-panel learning-panel" aria-labelledby="learning-title">
          <div className="panel-heading"><div><span className="panel-kicker">SMALL STEPS ADD UP</span><h2 id="learning-title">Learning progress</h2></div><span className="progress-total">{overallProgress}%</span></div>
          <p className="panel-description">Your progress across the topics you’ve explored.</p>
          <div className="topic-progress-list">{learningProgress.map((topic) => { const topicExperiments = progressExperiments.filter((experiment) => experiment.topic === topic.topic); const value = topic.topic === 'Mechanics' ? mechanicsProgress : topicExperiments.length ? Math.round(topicExperiments.reduce((sum, experiment) => sum + experiment.progress, 0) / topicExperiments.length) : 0; return <div className="topic-progress" key={topic.topic}><div><span>{topic.topic}</span><b>{value}%</b></div><ProgressBar value={value} color={topic.color} /></div> })}</div>
          <button className="dashboard-panel-link" onClick={() => onViewChange('progress')}>See my progress <Icon name="arrow" size={14} /></button>
        </section>
      </div>

      <section className="featured-section" aria-labelledby="featured-title">
        <div className="panel-heading featured-heading"><div><span className="panel-kicker">YOUR HACKATHON PRACTICAL</span><h2 id="featured-title">Simple Pendulum</h2></div><button className="dashboard-text-button" onClick={() => onViewChange('library')}>View practical details <Icon name="arrow" size={14} /></button></div>
        <div className="dashboard-experiment-grid">{featured.map((item) => <ExperimentTile key={item.id} item={item} status={progressExperiments.find((experiment) => experiment.id === item.id)?.status ?? 'Not started'} assessmentScore={item.id === 'simple-pendulum' ? progress.assessmentScore : null} onOpen={() => onOpenExperiment(item.id)} />)}</div>
      </section>
    </>
  )
}

function LibraryExperimentCard({ item, onOpen }: { item: Experiment; onOpen: () => void }) {
  return (
    <article className="library-card">
      <div className="library-card-top">
        <span className={`dashboard-experiment-icon ${item.accent}`}><Icon name={item.icon} size={20} /></span>
        <span className={`difficulty-pill ${item.difficulty.toLowerCase()}`}>{item.difficulty}</span>
      </div>
      <div className="dashboard-card-meta"><span>{item.topic}</span><span className="meta-dot">·</span><span>{item.duration}</span></div>
      <h3>{item.name}</h3>
      <p>{item.description}</p>
      <button className="library-details-button" onClick={onOpen}>View details <Icon name="arrow" size={15} /></button>
    </article>
  )
}

const pendulumObjectSpots = [
  { id: 'retort-stand', name: 'Retort stand', left: '15%', top: '32%', width: '19%', height: '59%' },
  { id: 'clamp', name: 'Clamp', left: '28%', top: '17%', width: '17%', height: '20%' },
  { id: 'string', name: 'String', left: '39%', top: '31%', width: '7%', height: '39%' },
  { id: 'pendulum-bob', name: 'Pendulum bob', left: '37%', top: '67%', width: '11%', height: '16%' },
  { id: 'metre-rule', name: 'Metre rule', left: '49%', top: '17%', width: '8%', height: '69%' },
  { id: 'stopwatch', name: 'Stopwatch', left: '70%', top: '43%', width: '15%', height: '34%' },
]

const equipmentDistractors = ['Beaker', 'Thermometer', 'Magnet', 'Spring balance']
const EQUIPMENT_PASS_MARK = 80

type SavedEquipmentAttempt = {
  labels: Record<string, string>
  selectedApparatus: string[]
  attempts: number
  bestScore: number
}

function readSavedEquipmentAttempt(storageKey: string): SavedEquipmentAttempt | null {
  try {
    const saved = window.localStorage.getItem(storageKey)
    if (!saved || saved === 'true') return null
    const attempt: unknown = JSON.parse(saved)
    if (typeof attempt !== 'object' || attempt === null) return null
    const value = attempt as Record<string, unknown>
    if (typeof value.labels !== 'object' || value.labels === null || !Array.isArray(value.selectedApparatus)) return null
    return {
      labels: value.labels as Record<string, string>,
      selectedApparatus: value.selectedApparatus.filter((name): name is string => typeof name === 'string'),
      attempts: typeof value.attempts === 'number' ? value.attempts : 1,
      bestScore: typeof value.bestScore === 'number' ? value.bestScore : 0,
    }
  } catch {
    return null
  }
}

function PendulumSetupIllustration({ labels, activeObjectId, submitted, onSelectObject }: {
  labels: Record<string, string>
  activeObjectId: string | null
  submitted: boolean
  onSelectObject: (objectId: string) => void
}) {
  return (
    <div className="pendulum-illustration" role="group" aria-label="Unlabeled simple pendulum apparatus. Select each marked object to identify it.">
      <svg viewBox="0 0 760 280" role="img" aria-label="A laboratory stand holds a hanging pendulum beside a measuring rule and stopwatch">
        <defs>
          <pattern id="pendulum-grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#4d8295" strokeOpacity=".12" strokeWidth="1" /></pattern>
          <linearGradient id="stand-metal" x1="0" x2="1"><stop stopColor="#345264" /><stop offset=".45" stopColor="#9bc5d1" /><stop offset="1" stopColor="#315064" /></linearGradient>
          <radialGradient id="pendulum-bob-fill" cx="35%" cy="30%"><stop stopColor="#c1fbff" /><stop offset=".45" stopColor="#56bee9" /><stop offset="1" stopColor="#1d5f7a" /></radialGradient>
        </defs>
        <rect width="760" height="280" rx="8" fill="#0b151c" />
        <rect width="760" height="280" rx="8" fill="url(#pendulum-grid)" />
        <path d="M78 236H660" stroke="#254251" strokeWidth="2" />
        <path d="M166 235h182l-13 17H180z" fill="#263d4a" stroke="#82acba" strokeWidth="2" />
        <rect x="245" y="50" width="12" height="187" rx="5" fill="url(#stand-metal)" stroke="#a2c5d0" strokeWidth="1.5" />
        <circle cx="251" cy="60" r="7" fill="#1c333f" stroke="#9cc5d0" strokeWidth="2" />
        <path d="M251 72h81v12h-81z" fill="url(#stand-metal)" stroke="#aacbd4" strokeWidth="1.5" />
        <circle cx="320" cy="78" r="5" fill="#182b34" stroke="#a2c5d0" strokeWidth="2" />
        <path d="M322 85v88" stroke="#61d8e8" strokeWidth="2" />
        <circle cx="322" cy="190" r="18" fill="url(#pendulum-bob-fill)" stroke="#b4f5fb" strokeWidth="2" />
        <path d="M322 85a89 89 0 0 1 50 82" fill="none" stroke="#4cb4ca" strokeOpacity=".5" strokeDasharray="4 5" />
        <rect x="390" y="48" width="18" height="188" rx="2" fill="#d2b977" stroke="#fae7ad" strokeWidth="1.5" />
        {Array.from({ length: 19 }, (_, index) => <path key={index} d={`M390 ${58 + index * 9}h${index % 5 === 0 ? 11 : 6}`} stroke="#28333a" strokeWidth="1.3" />)}
        <circle cx="570" cy="154" r="43" fill="#13232c" stroke="#7eb4c2" strokeWidth="3" />
        <circle cx="570" cy="154" r="34" fill="#0a141a" stroke="#315866" strokeWidth="1" />
        <path d="M570 154v-19m0 19 17 8" stroke="#68d5df" strokeWidth="2" strokeLinecap="round" />
        <path d="M562 104h16v8h-16z" fill="#6a9eab" />
        <path d="M550 125l-5-5m45 5 5-5m-25 48v7" stroke="#5793a2" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {pendulumObjectSpots.map((object, index) => {
        const label = labels[object.id]
        const isCorrect = label === object.name
        return <button
          key={object.id}
          className={`pendulum-object-marker${activeObjectId === object.id ? ' is-active' : ''}${label ? ' is-labeled' : ''}${submitted ? (isCorrect ? ' is-correct' : ' is-incorrect') : ''}`}
          style={{ left: object.left, top: object.top, width: object.width, height: object.height }}
          aria-label={label ? `Object ${index + 1}, selected as ${label}${submitted ? (isCorrect ? ', right' : `, wrong. Correct name: ${object.name}`) : '. Click to change.'}` : `Identify object ${index + 1}`}
          disabled={submitted}
          onClick={() => onSelectObject(object.id)}
        >
          <span>{label ?? '?'}{submitted && <b>{isCorrect ? 'Right' : 'Wrong'}</b>}</span>
        </button>
      })}
    </div>
  )
}

function ApparatusObjectIllustration({ name }: { name: string }) {
  let drawing = <><path d="M45 95h90" stroke="#80b4c3" strokeWidth="4" strokeLinecap="round" /></>

  if (name === 'Retort stand') {
    drawing = <><path d="M44 99h92l-9 8H53z" fill="#24404d" stroke="#91bdc9" strokeWidth="2" /><path d="M89 22v77" stroke="#b4dbe4" strokeWidth="7" strokeLinecap="round" /><circle cx="89" cy="23" r="6" fill="#18313b" stroke="#79c9d4" strokeWidth="2" /></>
  } else if (name === 'Clamp') {
    drawing = <><path d="M64 99V22" stroke="#83aebb" strokeWidth="7" strokeLinecap="round" /><path d="M65 42h66v13H65z" fill="#3a6677" stroke="#a1d3dd" strokeWidth="2" /><circle cx="119" cy="48" r="8" fill="#13232a" stroke="#8fc4d0" strokeWidth="2" /><path d="M107 48v-17" stroke="#b3dce3" strokeWidth="3" strokeLinecap="round" /></>
  } else if (name === 'String') {
    drawing = <><path d="M90 22v73" stroke="#62dce9" strokeWidth="3" strokeLinecap="round" /><path d="m82 30 8 5 8-5" fill="none" stroke="#9cebf0" strokeWidth="2" strokeLinecap="round" /></>
  } else if (name === 'Pendulum bob') {
    drawing = <><path d="M90 20v35" stroke="#73cbd8" strokeWidth="2" /><circle cx="90" cy="78" r="25" fill="url(#mini-bob)" stroke="#b3f2f4" strokeWidth="2" /><defs><radialGradient id="mini-bob" cx="35%" cy="30%"><stop stopColor="#d0ffff"/><stop offset="1" stopColor="#328caf"/></radialGradient></defs></>
  } else if (name === 'Metre rule') {
    drawing = <><rect x="72" y="15" width="36" height="91" rx="3" fill="#cbb773" stroke="#f0dfa5" strokeWidth="2" />{Array.from({ length: 10 }, (_, index) => <path key={index} d={`M72 ${23 + index * 8}h${index % 2 === 0 ? 23 : 14}`} stroke="#28343a" strokeWidth="1.5" />)}</>
  } else if (name === 'Stopwatch') {
    drawing = <><path d="M82 18h16v9H82z" fill="#69a7b4" /><circle cx="90" cy="69" r="34" fill="#13252e" stroke="#8bc4d0" strokeWidth="3" /><circle cx="90" cy="69" r="26" fill="#0a141a" stroke="#396a78" strokeWidth="1.5" /><path d="M90 69V48m0 21 16 8" stroke="#69d9e3" strokeWidth="2.5" strokeLinecap="round" /><path d="M86 31h8" stroke="#b6e2e8" strokeWidth="2" /></>
  }

  return <svg viewBox="0 0 180 120" role="img" aria-label={`Simple line drawing of ${name}`} fill="none">{drawing}</svg>
}

function ApparatusReviewCard({ item, objectIndex, selectedName }: {
  item: Experiment['equipment'][number]
  objectIndex: number
  selectedName: string
}) {
  const isCorrect = selectedName === item.name

  return (
    <article className="apparatus-reveal-card">
      <div className="apparatus-reveal-art"><ApparatusObjectIllustration name={item.name} /></div>
      <div className="apparatus-reveal-copy">
        <span>APPARATUS {String(objectIndex + 1).padStart(2, '0')}</span>
        <div className={`object-answer-status${isCorrect ? ' is-right' : ' is-wrong'}`}>{isCorrect ? 'Right' : 'Wrong'}</div>
        <p className="your-object-answer">Your answer: <b>{selectedName}</b></p>
        {!isCorrect && <p className="correct-object-answer">Correct answer: <b>{item.name}</b></p>}
        <p className="object-purpose">{item.purpose}</p>
      </div>
    </article>
  )
}

function EquipmentIdentification({ apparatus, onComplete, onReadGuide, storageKey, initialAttempts = 0, initialBestScore = 0 }: {
  apparatus: Experiment['equipment']
  onComplete: (passed: boolean, score: number, attempts: number, bestScore: number) => void
  onReadGuide: () => void
  storageKey: string
  initialAttempts?: number
  initialBestScore?: number
}) {
  const [savedAttempt] = useState(() => readSavedEquipmentAttempt(storageKey))
  const [legacyPass] = useState(() => window.localStorage.getItem(storageKey) === 'true')
  const [labels, setLabels] = useState<Record<string, string>>(() => savedAttempt?.labels ?? {})
  const [activeObjectId, setActiveObjectId] = useState<string | null>(null)
  const [selectedApparatus, setSelectedApparatus] = useState<string[]>(() => savedAttempt?.selectedApparatus ?? [])
  const [submitted, setSubmitted] = useState(() => Boolean(savedAttempt) || legacyPass)
  const [showAnswers, setShowAnswers] = useState(false)
  const [attempts, setAttempts] = useState(() => Math.max(savedAttempt?.attempts ?? 0, initialAttempts))
  const [bestScore, setBestScore] = useState(() => Math.max(savedAttempt?.bestScore ?? (legacyPass ? EQUIPMENT_PASS_MARK : 0), initialBestScore))
  const [revealedItemIndex, setRevealedItemIndex] = useState(0)
  const equipmentOptions = [...apparatus.map((item) => item.name), ...equipmentDistractors]
  const identificationCorrect = pendulumObjectSpots.filter((object) => labels[object.id] === object.name).length
  const selectionCorrect = apparatus.filter((item) => selectedApparatus.includes(item.name)).length
    + equipmentDistractors.filter((item) => !selectedApparatus.includes(item)).length
  const totalPoints = pendulumObjectSpots.length + equipmentOptions.length
  const score = Math.round(((identificationCorrect + selectionCorrect) / totalPoints) * 100)
  const allObjectsNamed = pendulumObjectSpots.every((object) => Boolean(labels[object.id]))
  const revealedApparatus = apparatus[revealedItemIndex]
  const revealedObject = pendulumObjectSpots[revealedItemIndex]
  const missedAnswers = [
    ...pendulumObjectSpots.flatMap((object, index) => labels[object.id] === object.name ? [] : [`Object ${index + 1}: correct answer is ${object.name}${labels[object.id] ? `; you chose ${labels[object.id]}` : '; no answer was given'}.`]),
    ...apparatus.filter((item) => !selectedApparatus.includes(item.name)).map((item) => `You missed ${item.name}. ${item.purpose}`),
    ...equipmentDistractors.filter((name) => selectedApparatus.includes(name)).map((name) => `${name} is not needed for this experiment.`),
  ]

  if (legacyPass && !savedAttempt) {
    return <section className="equipment-passed-card" aria-label="Equipment check passed"><span className="equipment-passed-icon"><Icon name="check" size={19} /></span><div><span className="panel-kicker">EQUIPMENT CHECK COMPLETE</span><h3>You’re ready to begin.</h3><p>Your previous pass is saved. Continue to the Simple Pendulum practical.</p></div><button className="dashboard-primary-button" onClick={onReadGuide}>Read the guide <Icon name="arrow" size={15} /></button></section>
  }

  const selectEquipmentName = (name: string) => {
    if (!activeObjectId) return
    const previousName = labels[activeObjectId]
    setLabels((current) => ({ ...current, [activeObjectId]: name }))
    setSelectedApparatus((current) => {
      const usedByAnotherObject = previousName && Object.entries(labels).some(([objectId, selectedName]) => objectId !== activeObjectId && selectedName === previousName)
      const withoutPreviousName = previousName && previousName !== name && !usedByAnotherObject
        ? current.filter((selectedName) => selectedName !== previousName)
        : current
      return withoutPreviousName.includes(name) ? withoutPreviousName : [...withoutPreviousName, name]
    })
    setActiveObjectId(null)
  }

  const toggleApparatus = (name: string) => {
    setSelectedApparatus((current) => current.includes(name)
      ? current.filter((selected) => selected !== name)
      : [...current, name])
  }

  const submitAnswers = () => {
    if (!allObjectsNamed) return
    setSubmitted(true)
    setShowAnswers(false)
    setAttempts((current) => current + 1)
    const nextBestScore = Math.max(bestScore, score)
    setBestScore(nextBestScore)
    setRevealedItemIndex(0)
    const passed = score >= EQUIPMENT_PASS_MARK
    if (passed) {
      window.localStorage.setItem(storageKey, JSON.stringify({ labels, selectedApparatus, attempts: attempts + 1, bestScore: nextBestScore } satisfies SavedEquipmentAttempt))
    }
    onComplete(passed, score, attempts + 1, nextBestScore)
  }

  const retryActivity = () => {
    setLabels({})
    setSelectedApparatus([])
    setActiveObjectId(null)
    setSubmitted(false)
    setShowAnswers(false)
    setRevealedItemIndex(0)
  }

  return (
    <section className="equipment-activity" aria-labelledby="equipment-activity-title">
      <div className="equipment-activity-heading"><div><span className="panel-kicker">PRE-LAB CHECK · SIMPLE PENDULUM</span><h3 id="equipment-activity-title">Two-step equipment check</h3><p>Step 1: identify the objects. Step 2: select all required apparatus. Identified names carry into the checklist.</p></div><div className="equipment-score-pill"><Icon name="target" size={20} /><div className="equipment-score-copy"><span>BEST SCORE</span><b>{bestScore}%</b><small>Pass mark {EQUIPMENT_PASS_MARK}% · {attempts} {attempts === 1 ? 'attempt' : 'attempts'}</small></div></div></div>
      {submitted && score < 100 && missedAnswers.length > 0 && <div className="equipment-missed-answers" role="status"><b>{score >= EQUIPMENT_PASS_MARK ? 'You passed, but review these answers:' : 'Review these answers before trying again:'}</b><ul>{missedAnswers.map((answer) => <li key={answer}>{answer}</li>)}</ul></div>}
      <div className="equipment-activity-grid">
        <div className="equipment-activity-step"><div className="activity-step-heading"><span>01</span><div><b>Step 1 · Identify each object</b><small>Click each ? marker, then choose its name.</small></div></div>
          <PendulumSetupIllustration labels={labels} activeObjectId={activeObjectId} submitted={submitted} onSelectObject={setActiveObjectId} />
          {activeObjectId && <div className="equipment-name-picker"><span className="picker-prompt">Which apparatus did you select?</span><div>{equipmentOptions.map((name) => <button key={name} onClick={() => selectEquipmentName(name)}>{name}</button>)}</div></div>}
          {!activeObjectId && !submitted && <p className="equipment-hint">{Object.keys(labels).length} of {pendulumObjectSpots.length} objects identified</p>}
        </div>
        <div className="equipment-activity-step"><div className="activity-step-heading"><span>02</span><div><b>Step 2 · Select the apparatus</b><small>Identified names are checked here. Review and choose all required equipment.</small></div></div>
          {!submitted && <div className="apparatus-option-list">{equipmentOptions.map((name) => {
            const isSelected = selectedApparatus.includes(name)
            return <label className="apparatus-option" key={name}>
              <input type="checkbox" checked={isSelected} disabled={submitted} onChange={() => toggleApparatus(name)} />
              <span className="custom-check"><Icon name="check" size={12} /></span>
              <span className="apparatus-option-name">{name}</span>
            </label>
          })}</div>}
          {submitted && <div className="submitted-selection-list"><span className="submitted-selection-heading">YOUR SELECTED ANSWERS</span>{selectedApparatus.length ? selectedApparatus.map((name) => {
            const isRequired = apparatus.some((item) => item.name === name)
            return <div className={`submitted-answer-row${isRequired ? ' is-correct' : ' is-incorrect'}`} key={name}><span className="submitted-answer-check"><Icon name={isRequired ? 'check' : 'x'} size={13} /></span><b>{name}</b><span className="answer-verdict">{isRequired ? 'Right' : 'Wrong'}</span></div>
          }) : <p className="no-selected-answers">No apparatus were selected.</p>}</div>}
          <button className="dashboard-primary-button equipment-submit-button" onClick={submitAnswers} disabled={!allObjectsNamed || submitted}>Submit Answers <Icon name="arrow" size={15} /></button>
          {!allObjectsNamed && !submitted && <p className="submit-hint">Identify all six objects before submitting.</p>}
        </div>
      </div>
      {submitted && <div className={`equipment-feedback${score >= EQUIPMENT_PASS_MARK ? ' is-passed' : ''}`} role="status"><div className="feedback-score"><Icon name={score >= EQUIPMENT_PASS_MARK ? 'check' : 'activity'} size={18} /><span><b>{score === 100 ? 'Perfect score!' : score >= EQUIPMENT_PASS_MARK ? 'You passed!' : 'Not passed yet'}</b><small>{score}% overall · {identificationCorrect}/{pendulumObjectSpots.length} objects · {selectionCorrect}/{equipmentOptions.length} selection points</small></span></div><div className="feedback-summary"><b>{score >= EQUIPMENT_PASS_MARK ? 'Read the guide below before starting the practical.' : `Score at least ${EQUIPMENT_PASS_MARK}% to unlock Start Experiment.`}</b></div><div className="equipment-result-actions"><button className="dashboard-primary-button view-answers-button" onClick={() => { setShowAnswers(true); setRevealedItemIndex(0) }}>View answers <Icon name="arrow" size={14} /></button>{score >= EQUIPMENT_PASS_MARK ? <button className="dashboard-primary-button" onClick={onReadGuide}>Read the guide <Icon name="arrow" size={14} /></button> : <button className="dashboard-outline-button" onClick={retryActivity}>Retake test</button>}</div></div>}
      {submitted && showAnswers && revealedApparatus && revealedObject && <section className="apparatus-reveal" aria-label="Equipment answer review"><div className="apparatus-reveal-heading"><div><span className="panel-kicker">ANSWER REVIEW · ONE AT A TIME</span><h4>Apparatus answers</h4></div><span className="reveal-counter">{String(revealedItemIndex + 1).padStart(2, '0')} / {String(apparatus.length).padStart(2, '0')}</span></div><ApparatusReviewCard item={revealedApparatus} objectIndex={revealedItemIndex} selectedName={labels[revealedObject.id]} /><div className="apparatus-reveal-controls"><div className="reveal-progress"><span style={{ width: `${((revealedItemIndex + 1) / apparatus.length) * 100}%` }} /></div><div><button className="dashboard-outline-button" disabled={revealedItemIndex === 0} onClick={() => setRevealedItemIndex((current) => current - 1)}>Previous</button><button className="dashboard-primary-button" onClick={() => setRevealedItemIndex((current) => current < apparatus.length - 1 ? current + 1 : 0)}>{revealedItemIndex === apparatus.length - 1 ? 'Review again' : 'Next apparatus'} <Icon name="arrow" size={14} /></button><button className="dashboard-outline-button" onClick={() => setShowAnswers(false)}>Close answers</button></div></div></section>}
    </section>
  )
}

function ExperimentDetails({ item, onBack, onFinish, student }: { item: Experiment; onBack: () => void; onFinish: () => void; student: StudentProfile }) {
  const [showComingSoon, setShowComingSoon] = useState(false)
  const [showExperimentWorkspace, setShowExperimentWorkspace] = useState(false)
  const [equipmentTestPassed, setEquipmentTestPassed] = useState(() => window.localStorage.getItem(getPendulumEquipmentPassKey(student)) !== null)
  const needsEquipmentCheck = item.id === 'simple-pendulum'
  const canStart = !needsEquipmentCheck || equipmentTestPassed

  useEffect(() => {
    if (!needsEquipmentCheck || !equipmentTestPassed) return
    const saved = readStudentPendulumProgress(student)
    if (!saved.equipmentPassed) updateStudentPendulumProgress(student, { equipmentPassed: true })
  }, [equipmentTestPassed, needsEquipmentCheck, student])

  if (showExperimentWorkspace && item.id === 'simple-pendulum') {
    return <SimplePendulumExperiment experiment={item} student={student} onBack={() => setShowExperimentWorkspace(false)} onFinish={onFinish} />
  }

  return (
    <section className="experiment-detail-view" aria-labelledby="experiment-detail-title">
      <button className="library-back-button" onClick={onBack}><Icon name="arrow" size={15} /> Back to all experiments</button>
      <header className="experiment-detail-hero">
        <div className="detail-title-area"><span className={`dashboard-experiment-icon ${item.accent}`}><Icon name={item.icon} size={22} /></span><div><span className="panel-kicker">{item.topic.toUpperCase()} · {item.duration.toUpperCase()}</span><h2 id="experiment-detail-title">{item.name}</h2><p>{item.description}</p><span className={`difficulty-pill ${item.difficulty.toLowerCase()}`}>{item.difficulty}</span></div></div>
        {!needsEquipmentCheck && <div className="detail-start-area"><button className="dashboard-primary-button start-experiment-button" onClick={() => setShowComingSoon(true)}>Start Experiment <Icon name="arrow" size={16} /></button></div>}
      </header>
      {showComingSoon && <div className="detail-start-message" role="status"><Icon name="spark" size={16} /><span>The practical guide is ready. Interactive controls and live measurements will arrive in the simulator stage.</span><button aria-label="Dismiss message" onClick={() => setShowComingSoon(false)}><Icon name="x" size={15} /></button></div>}
      {needsEquipmentCheck && <EquipmentIdentification apparatus={item.equipment} storageKey={getPendulumEquipmentPassKey(student)} initialAttempts={readStudentPendulumProgress(student).equipmentAttempts} initialBestScore={readStudentPendulumProgress(student).equipmentBestScore} onComplete={(passed, score, attempts, bestScore) => { if (passed) setEquipmentTestPassed(true); const saved = readStudentPendulumProgress(student); updateStudentPendulumProgress(student, { equipmentPassed: saved.equipmentPassed || passed, equipmentAttempts: attempts, equipmentBestScore: Math.max(saved.equipmentBestScore, bestScore), equipmentLatestScore: score }) }} onReadGuide={() => document.getElementById("pendulum-preparation")?.scrollIntoView({ behavior: "smooth", block: "start" })} />}
      <div className="experiment-detail-grid">
        <section className="dashboard-panel detail-content-panel"><div className="detail-section-heading"><span className="detail-section-icon"><Icon name="target" size={17} /></span><div><span className="panel-kicker">YOUR GOALS</span><h3>Learning objectives</h3></div></div><ul className="detail-bullet-list">{item.learningObjectives.map((objective) => <li key={objective}>{objective}</li>)}</ul></section>
        <section className="dashboard-panel detail-content-panel detail-theory-panel"><div className="detail-section-heading"><span className="detail-section-icon"><Icon name="book" size={17} /></span><div><span className="panel-kicker">THE IDEA BEHIND IT</span><h3>Physics theory</h3></div></div><p className="detail-theory-summary">{item.theory.summary}</p><h4>Key concepts</h4><ul className="detail-bullet-list concept-list">{item.theory.keyConcepts.map((concept) => <li key={concept}>{concept}</li>)}</ul></section>
        {!needsEquipmentCheck && <section className="dashboard-panel detail-content-panel"><div className="detail-section-heading"><span className="detail-section-icon"><Icon name="flask" size={17} /></span><div><span className="panel-kicker">WHAT YOU’LL USE</span><h3>Required equipment</h3></div></div><ul className="detail-bullet-list equipment-list">{item.equipment.map((equipment) => <li key={equipment.name}>{equipment.name} — {equipment.purpose}</li>)}</ul></section>}
        {!needsEquipmentCheck && <section className="dashboard-panel detail-content-panel detail-steps-panel"><div className="detail-section-heading"><span className="detail-section-icon"><Icon name="activity" size={17} /></span><div><span className="panel-kicker">YOUR PRACTICAL</span><h3>Step-by-step instructions</h3></div></div><ol className="detail-steps-list">{item.instructions.map((instruction, index) => <li key={instruction}><span>{String(index + 1).padStart(2, '0')}</span><p>{instruction}</p></li>)}</ol></section>}
      </div>
      {needsEquipmentCheck && <PendulumPreparation />}
      {needsEquipmentCheck && <section className="dashboard-panel detail-content-panel detail-steps-panel pendulum-prestart-instructions"><div className="detail-section-heading"><span className="detail-section-icon"><Icon name="activity" size={17} /></span><div><span className="panel-kicker">YOUR PRACTICAL</span><h3>Experiment instructions</h3></div></div><ol className="detail-steps-list">{item.instructions.map((instruction, index) => <li key={instruction}><span>{String(index + 1).padStart(2, '0')}</span><p>{instruction}</p></li>)}</ol></section>}
      {needsEquipmentCheck && <div className="pendulum-prestart-action"><div><span className="panel-kicker">READY WHEN YOU ARE</span><p>{canStart ? 'You’ve reviewed the guide and instructions. Start the practical when you’re ready.' : 'Pass the equipment check above to unlock the practical.'}</p></div><button className="dashboard-primary-button start-experiment-button" disabled={!canStart} onClick={() => setShowExperimentWorkspace(true)}>Start Experiment <Icon name="arrow" size={16} /></button></div>}
    </section>
  )
}

function ExperimentLibrary({ onOpenExperiment }: { onOpenExperiment: (experimentId: string) => void }) {
  const [query, setQuery] = useState('')
  const [activeTopic, setActiveTopic] = useState('All topics')
  const filteredExperiments = useMemo(() => experiments.filter((experiment) => {
    const matchesTopic = activeTopic === 'All topics' || experiment.topic === activeTopic
    const searchableText = `${experiment.name} ${experiment.topic} ${experiment.difficulty} ${experiment.description}`
    return matchesTopic && searchableText.toLowerCase().includes(query.trim().toLowerCase())
  }), [activeTopic, query])
  return (
    <section className="dashboard-page-section">
      <div className="page-heading-row library-heading"><div><span className="panel-kicker">ONE COMPLETE PRACTICAL</span><h2>Experiment library</h2><p>Study the Simple Pendulum, record your readings and check what you learned.</p></div><label className="library-search"><Icon name="search" size={17} /><input aria-label="Search experiments" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search Simple Pendulum" /></label></div>
      <div className="topic-filter-area"><span className="filter-label">FILTER BY TOPIC</span><div className="topic-filter-list" aria-label="Filter by physics topic">{experimentTopics.map((topic) => <button key={topic} className={`topic-filter${activeTopic === topic ? ' is-active' : ''}`} aria-pressed={activeTopic === topic} onClick={() => setActiveTopic(topic)}>{topic}</button>)}</div></div>
      <div className="library-filter-note"><span><b>{filteredExperiments.length}</b> {filteredExperiments.length === 1 ? 'practical' : 'practicals'}</span><span>Guided learning · Interactive simulation · Results and assessment</span></div>
      {filteredExperiments.length ? <div className="library-card-grid">{filteredExperiments.map((item) => <LibraryExperimentCard key={item.id} item={item} onOpen={() => onOpenExperiment(item.id)} />)}</div> : <div className="dashboard-empty library-empty"><Icon name="search" size={20} /><b>No experiments match those filters</b><span>Try a different search or choose another topic.</span><button className="dashboard-outline-button" onClick={() => { setQuery(''); setActiveTopic('All topics') }}>Clear search and filters</button></div>}
      <p className="demo-note"><Icon name="spark" size={15} /> Simple Pendulum is the current complete practical. More experiments can be added after this one is ready.</p>
    </section>
  )
}

function ProgressPage({ progress }: { progress: StudentPendulumProgress }) {
  const progressExperiments = dashboardExperiments(progress)
  const finished = progressExperiments.filter((experiment) => experiment.status === 'Completed').length
  const overall = Math.round(progressExperiments.reduce((sum, experiment) => sum + experiment.progress, 0) / progressExperiments.length)
  const validReadings = progress.readings.filter((reading) => Number(reading.length) > 0 && Number(reading.oscillations) > 0 && Number(reading.totalTime) > 0)
  return <section className="dashboard-page-section"><div className="page-heading-row"><div><span className="panel-kicker">YOUR LEARNING JOURNEY</span><h2>My progress</h2><p>Your Simple Pendulum activity is saved on this device and updates as you work.</p></div><div className="progress-summary"><span>OVERALL PROGRESS</span><b>{overall}<small>%</small></b></div></div>
    <div className="progress-page-grid"><article className="dashboard-panel progress-topic-panel"><div className="panel-heading"><div><span className="panel-kicker">BY TOPIC</span><h2>Topic progress</h2></div><Icon name="chart" size={19} /></div>{learningProgress.map((topic) => { const topicExperiments = progressExperiments.filter((experiment) => experiment.topic === topic.topic); const value = topicExperiments.length ? Math.round(topicExperiments.reduce((sum, experiment) => sum + experiment.progress, 0) / topicExperiments.length) : 0; return <div className="large-topic-progress" key={topic.topic}><div><b>{topic.topic}</b><span>{value}%</span></div><ProgressBar value={value} color={topic.color} /></div> })}</article>
      <article className="dashboard-panel progress-milestone"><span className="milestone-icon"><Icon name="trophy" size={20} /></span><span className="panel-kicker">PRACTICAL MILESTONE</span><h3>{finished} practical{finished === 1 ? '' : 's'} completed</h3><p>Every completed experiment adds another piece to your physics toolkit.</p><div className="milestone-track"><span style={{ width: `${Math.min((finished / experiments.length) * 100, 100)}%` }} /></div><small>{finished} of {experiments.length} practicals</small></article></div>
    <div className="dashboard-panel experiment-progress-panel"><div className="panel-heading"><div><span className="panel-kicker">YOUR PRACTICALS</span><h2>Experiment progress</h2></div></div>{progressExperiments.map((experiment) => <div className="experiment-progress-row" key={experiment.id}><span className={`activity-symbol ${experiment.accent}`}><Icon name={experiment.icon} size={15} /></span><div><b>{experiment.name}</b><span>{experiment.id === 'simple-pendulum' ? `${validReadings.length} valid readings · ${progress.equipmentPassed ? 'equipment check passed' : progress.equipmentAttempts ? `last equipment score ${progress.equipmentLatestScore}%` : 'equipment check not attempted'}${progress.assessmentSubmittedAt ? ` · assessment ${progress.assessmentScore}%` : ''}` : experiment.topic}</span></div><div className="experiment-row-progress"><ProgressBar value={experiment.progress} color={experiment.accent} /></div><span className="experiment-row-percent">{experiment.progress}%</span></div>)}</div>
  </section>
}

function ResultsPage({ progress }: { progress: StudentPendulumProgress }) {
  const pendulumReadings = progress.readings.flatMap((reading, index) => {
    const length = Number(reading.length)
    const oscillations = Number(reading.oscillations)
    const totalTime = Number(reading.totalTime)
    if (!(length > 0 && oscillations > 0 && totalTime > 0)) return []
    return [{ trial: index + 1, length, oscillations, totalTime, period: totalTime / oscillations }]
  })
  const savedResultsCount = pendulumReadings.length ? 1 : 0
  return <section className="dashboard-page-section"><div className="page-heading-row"><div><span className="panel-kicker">OBSERVE, RECORD, REFLECT</span><h2>Results</h2><p>Your saved Simple Pendulum readings and assessment result appear here.</p></div><span className="results-count"><Icon name="check" size={15} /> {savedResultsCount} saved result{savedResultsCount === 1 ? '' : 's'}</span></div>
    {pendulumReadings.length > 0 && <article className="result-card pendulum-saved-result"><span className="dashboard-experiment-icon blue"><Icon name="target" size={20} /></span><div className="result-main"><div className="dashboard-card-meta"><span>MECHANICS</span><span className="meta-dot">·</span><span>SIMPLE PENDULUM</span></div><h3>Simple Pendulum</h3><p>{progress.assessmentSubmittedAt ? `Assessment score: ${progress.assessmentScore ?? 0}%.` : 'Practical in progress.'} Your readings are saved on this device.</p><div className="saved-pendulum-readings">{pendulumReadings.map((reading) => <span key={reading.trial}>Trial {reading.trial}: L {reading.length.toFixed(2)} m · T {reading.period.toFixed(3)} s</span>)}</div></div><div className="result-measure"><span>OBSERVATIONS</span><b>{pendulumReadings.length} entries</b></div><span className="saved-badge"><Icon name="check" size={13} /> Saved</span></article>}
    {pendulumReadings.length === 0 && <div className="dashboard-empty"><Icon name="chart" size={20} /><b>No saved results yet</b><span>Record a valid reading in the Simple Pendulum practical and it will show here.</span></div>}
  </section>
}

function SettingsPage({ student, onProfileChange, onResetSavedData }: { student: StudentProfile; onProfileChange: (profile: StudentProfile) => void; onResetSavedData: () => void }) {
  const [weeklySummary, setWeeklySummary] = useState(true)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [editingProfile, setEditingProfile] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [name, setName] = useState(student.name)
  const [grade, setGrade] = useState(student.grade)
  return <section className="dashboard-page-section"><div className="page-heading-row"><div><span className="panel-kicker">MAKE IT YOURS</span><h2>Settings</h2><p>These demo preferences are saved only while this page is open.</p></div></div>
    <div className="settings-card"><div className="settings-profile"><span className="student-avatar large">{student.name ? getInitials(student.name) : <Icon name="spark" size={15} />}</span><div><span className="panel-kicker">STUDENT PROFILE</span><h3>{student.name || 'Name not added'}</h3><p>{student.grade || 'Grade not added'}</p></div><button className="dashboard-outline-button" type="button" onClick={() => setEditingProfile((current) => !current)}>{editingProfile ? 'Cancel' : 'Edit profile'}</button></div>
      {editingProfile && <form className="settings-profile-form" onSubmit={(event) => { event.preventDefault(); onProfileChange({ name: name.trim(), grade: grade.trim() }); setEditingProfile(false) }}><label>Name or nickname (optional)<input value={name} onChange={(event) => setName(event.target.value)} /></label><label>Grade or school year (optional)<input value={grade} onChange={(event) => setGrade(event.target.value)} /></label><button className="dashboard-primary-button" type="submit">Save profile</button></form>}
      <div className="settings-divider" />
      <div className="setting-row"><div><b>Weekly learning summary</b><p>Show a quick recap of your recent practical activity.</p></div><button className={`setting-switch${weeklySummary ? ' is-on' : ''}`} role="switch" aria-checked={weeklySummary} aria-label="Weekly learning summary" onClick={() => setWeeklySummary(!weeklySummary)}><span /></button></div>
      <div className="setting-row"><div><b>Reduce interface motion</b><p>Use fewer movement effects while navigating the dashboard.</p></div><button className={`setting-switch${reducedMotion ? ' is-on' : ''}`} role="switch" aria-checked={reducedMotion} aria-label="Reduce interface motion" onClick={() => setReducedMotion(!reducedMotion)}><span /></button></div>
      <section className="settings-reset-zone" aria-labelledby="reset-saved-data-title"><div><span className="panel-kicker">CLEAR YOUR DEVICE DATA</span><h3 id="reset-saved-data-title">Reset saved data</h3><p>Clear your saved profile, equipment check, pendulum readings, and assessment score from this device.</p></div>{confirmReset ? <div className="settings-reset-confirm" role="alert"><b>Reset all your saved PhysLab data?</b><span>This cannot be undone. Your practical will start fresh.</span><div><button className="dashboard-outline-button" type="button" onClick={() => setConfirmReset(false)}>Keep my data</button><button className="settings-reset-button is-confirm" type="button" onClick={onResetSavedData}>Reset everything</button></div></div> : <button className="settings-reset-button" type="button" onClick={() => setConfirmReset(true)}>Reset saved data</button>}</section>
    </div>
  </section>
}

export default function StudentDashboard({ view, onViewChange, student, onProfileChange, onResetSavedData }: StudentDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selectedExperimentId, setSelectedExperimentId] = useState<string | null>(null)
  const [, refreshProgress] = useReducer((revision: number) => revision + 1, 0)
  const pendulumProgress = readStudentPendulumProgress(student)
  const heading = viewTitles[view]
  const handleViewChange = (nextView: DashboardView) => {
    if (nextView !== 'library') setSelectedExperimentId(null)
    onViewChange(nextView)
  }
  const openExperiment = (experimentId: string) => {
    setSelectedExperimentId(experimentId)
    onViewChange('library')
  }
  const selectedExperiment = experiments.find((experiment) => experiment.id === selectedExperimentId)

  useEffect(() => {
    return subscribeToStudentProgress(refreshProgress)
  }, [student])

  return (
    <div className="dashboard-shell">
      <Sidebar view={view} onViewChange={handleViewChange} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="dashboard-main">
        <DashboardTopbar onMenuClick={() => setSidebarOpen(true)} onViewChange={handleViewChange} student={student} />
        <main className="dashboard-content">
          <a className="dashboard-home-link" href="#top"><Icon name="home" size={14} /> Back to PhysLab homepage</a>
          {view !== 'dashboard' && <div className="dashboard-page-title"><div><span className="panel-kicker">PHYSICS LEARNING SPACE</span><h1>{heading.title}</h1><p>{heading.subtitle}</p></div></div>}
          {view === 'dashboard' && <DashboardHome onViewChange={handleViewChange} onStartPractical={() => openExperiment('simple-pendulum')} onOpenExperiment={openExperiment} student={student} progress={pendulumProgress} />}
          {view === 'library' && (selectedExperiment ? <ExperimentDetails item={selectedExperiment} student={student} onBack={() => setSelectedExperimentId(null)} onFinish={() => handleViewChange('dashboard')} /> : <ExperimentLibrary onOpenExperiment={openExperiment} />)}
          {view === 'progress' && <ProgressPage progress={pendulumProgress} />}
          {view === 'results' && <ResultsPage progress={pendulumProgress} />}
          {view === 'settings' && <SettingsPage student={student} onProfileChange={onProfileChange} onResetSavedData={() => { resetStudentSavedProgress(student); onResetSavedData() }} />}
          <footer className="dashboard-footer"><span>PHYS<span>LAB</span> STUDENT WORKSPACE</span><span>Keep observing. Keep asking.</span></footer>
        </main>
      </div>
    </div>
  )
}
