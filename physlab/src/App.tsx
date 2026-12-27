import { useEffect, useState, type FormEvent } from 'react'
import StudentDashboard, { type DashboardView } from './components/StudentDashboard'
import { Icon } from './components/Icon'
import { getStudentProfile, type StudentProfile, STUDENT_PROFILE_STORAGE_KEY } from './data/studentProfile'
import './App.css'

function Header({ onExplore }: { onExplore: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = () => setMenuOpen(false)
  return (
    <header className="site-header">
      <a className="brand" href="#top" aria-label="PhysLab home" onClick={closeMenu}>
        <span className="brand-mark"><Icon name="logo" size={22} /></span>
        <span>phys<span className="brand-accent">lab</span><small>VIRTUAL PRACTICALS</small></span>
      </a>
      <button className="menu-toggle" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
        <Icon name={menuOpen ? 'x' : 'menu'} size={21} />
      </button>
      <nav className={menuOpen ? 'main-nav is-open' : 'main-nav'} aria-label="Main navigation">
        <button className="main-nav-link" onClick={() => { closeMenu(); onExplore() }}>Experiments</button>
        <a href="#how-it-works" onClick={closeMenu}>How it works</a>
        <a href="#about" onClick={closeMenu}>For educators</a>
        <button className="nav-cta" onClick={() => { closeMenu(); onExplore() }}>Explore experiments <Icon name="arrow" size={16} /></button>
      </nav>
    </header>
  )
}

function StudentProfileSetup({ onSave, onClose }: { onSave: (profile: StudentProfile) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('')

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const profile = { name: name.trim(), grade: grade.trim() }
    onSave(profile)
  }

  return (
    <div className="profile-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-dialog-title">
        <button className="profile-dialog-close" type="button" aria-label="Close student setup" onClick={onClose}><Icon name="x" size={18} /></button>
        <span className="profile-dialog-kicker">YOUR STUDENT PROFILE</span>
        <h2 id="profile-dialog-title">Let’s set up your lab space.</h2>
        <p>Add a name or nickname and grade if you’d like. Both details are optional.</p>
        <form onSubmit={saveProfile}>
          <label>Your name or nickname (optional)<input autoFocus maxLength={40} value={name} onChange={(event) => setName(event.target.value)} placeholder="For example, Sam" /></label>
          <label>Grade or school year (optional)<input maxLength={40} value={grade} onChange={(event) => setGrade(event.target.value)} placeholder="For example, Grade 9 or JSS 3" /></label>
          <div className="profile-dialog-actions"><button className="button button-primary profile-save-button" type="submit">Continue to PhysLab <Icon name="arrow" size={16} /></button><button className="profile-dialog-skip" type="button" onClick={() => onSave({ name: '', grade: '' })}>Skip for now</button></div>
        </form>
        <small>You can add or change these details later in Settings. They’re saved on this device.</small>
      </section>
    </div>
  )
}

function HeroVisual() {
  return (
    <div className="hero-visual" aria-label="Illustration of a pendulum experiment and live measurement graph" role="img">
      <div className="visual-topline"><span><i /> LIVE SIMULATION</span><span>EXP 01 / 01</span></div>
      <div className="visual-stage">
        <div className="stage-label label-angle">θ <b>18.4°</b></div>
        <div className="pendulum">
          <span className="pivot" /><span className="pendulum-arm" /><span className="bob" />
        </div>
        <div className="angle-arc" />
        <div className="stage-ground" />
        <span className="stage-tick tick-one" /><span className="stage-tick tick-two" /><span className="stage-tick tick-three" />
        <div className="stage-label label-length">L <b>0.80 m</b></div>
        <span className="stage-caption">PENDULUM MOTION <span>↗</span></span>
      </div>
      <div className="visual-data">
        <div className="data-heading"><span>DISPLACEMENT <small>vs TIME</small></span><span className="data-live"><i /> RECORDING</span></div>
        <svg className="wave-graph" viewBox="0 0 360 74" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="wave-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#39c8ff" stopOpacity=".2"/><stop offset="1" stopColor="#39c8ff" stopOpacity="0"/></linearGradient></defs>
          <path className="graph-area" d="M0 40 C18 8 34 8 52 40 S86 72 104 40 138 8 156 40 190 72 208 40 242 8 260 40 294 72 312 40 346 8 360 30V74H0Z"/>
          <path className="graph-line" d="M0 40 C18 8 34 8 52 40 S86 72 104 40 138 8 156 40 190 72 208 40 242 8 260 40 294 72 312 40 346 8 360 30"/>
          <path className="graph-grid" d="M0 18H360M0 40H360M0 62H360"/>
        </svg>
        <div className="graph-axis"><span>0.0 s</span><span>1.5 s</span><span>3.0 s</span><span>4.5 s</span></div>
      </div>
      <div className="floating-readout"><span className="readout-icon"><Icon name="chart" size={17}/></span><span><small>PERIOD</small><b>1.79 <em>s</em></b></span><span className="readout-status"><Icon name="check" size={14}/></span></div>
    </div>
  )
}

function App() {
  const [screen, setScreen] = useState<'landing' | 'dashboard'>('landing')
  const [dashboardView, setDashboardView] = useState<DashboardView>('dashboard')
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(() => getStudentProfile())
  const [showProfileSetup, setShowProfileSetup] = useState(false)

  const startExploring = () => {
    if (!studentProfile) {
      setShowProfileSetup(true)
      return
    }
    setDashboardView('library')
    window.location.hash = '#library'
  }

  const saveStudentProfile = (profile: StudentProfile) => {
    window.localStorage.setItem(STUDENT_PROFILE_STORAGE_KEY, JSON.stringify(profile))
    setStudentProfile(profile)
    setShowProfileSetup(false)
    setDashboardView('library')
    window.location.hash = '#library'
  }

  useEffect(() => {
    // A full page load always starts at home, even if the previous URL had an app-view hash.
    if (['#dashboard', '#library'].includes(window.location.hash)) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#top`)
    }

    const syncScreenWithHash = () => {
      const hash = window.location.hash
      setScreen(['#dashboard', '#library'].includes(hash) ? 'dashboard' : 'landing')
      if (hash === '#library') setDashboardView('library')
      if (hash === '#dashboard') setDashboardView('dashboard')
    }

    window.addEventListener('hashchange', syncScreenWithHash)
    return () => window.removeEventListener('hashchange', syncScreenWithHash)
  }, [])

  if (screen === 'dashboard') {
    return <StudentDashboard view={dashboardView} onViewChange={setDashboardView} student={studentProfile ?? { name: 'Student', grade: '' }} onProfileChange={(profile) => { window.localStorage.setItem(STUDENT_PROFILE_STORAGE_KEY, JSON.stringify(profile)); setStudentProfile(profile) }} onResetSavedData={() => { window.localStorage.removeItem(STUDENT_PROFILE_STORAGE_KEY); setStudentProfile(null); setDashboardView('dashboard'); setScreen('landing'); window.location.hash = '#top' }} />
  }

  return (
    <div className="app-shell" id="top">
      <div className="site-container">
        <Header onExplore={startExploring} />
        <main>
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line"/> PHYSICS, MADE HANDS-ON</div>
              <h1 id="hero-title">Big ideas.<br/><span>Real experiments.</span></h1>
              <p className="hero-intro">Explore the laws that shape our world. Run interactive experiments, follow your curiosity, and see the physics for yourself.</p>
              <div className="hero-actions"><button className="button button-primary" onClick={startExploring}>Start exploring <Icon name="arrow" size={17}/></button><a className="button button-secondary" href="#how-it-works"><span className="play-icon"><Icon name="play" size={13}/></span> See how it works</a></div>
              <div className="hero-proof"><div className="proof-avatars"><span>A</span><span>M</span><span>J</span><span>+</span></div><p><b>Curiosity is the best tool.</b><br/>Join learners already in the lab.</p></div>
            </div>
            <HeroVisual />
            <div className="hero-index"><span>01</span><span className="index-rule"/><span>DISCOVER</span></div>
          </section>
          <section className="trust-strip" aria-label="PhysLab features">
            <div><span className="strip-icon"><Icon name="flask" size={17}/></span><span>Practice without limits</span></div>
            <span className="strip-divider" />
            <div><span className="strip-icon"><Icon name="chart" size={17}/></span><span>See the data come alive</span></div>
            <span className="strip-divider" />
            <div><span className="strip-icon"><Icon name="target" size={17}/></span><span>Learn at your own pace</span></div>
          </section>
          <section className="learning-band" id="how-it-works">
            <div className="learning-symbol"><div className="symbol-orbit orbit-one"/><div className="symbol-orbit orbit-two"/><span><Icon name="spark" size={24}/></span></div>
            <div><div className="eyebrow"><span className="eyebrow-line"/> YOUR CURIOSITY, YOUR WAY</div><h2>Learn by doing.<br/><span>Remember for life.</span></h2><p>Adjust variables, make a prediction, and watch what happens. Each experiment turns a big idea into something you can see and understand.</p></div>
            <button className="button button-primary" onClick={startExploring}>Find your first experiment <Icon name="arrow" size={17}/></button>
          </section>
          <section className="educator-note" id="about"><span className="educator-icon"><Icon name="flask" size={18}/></span><p><b>Built for curious classrooms.</b> A safe space to test ideas, make mistakes, and build real understanding.</p><a href="mailto:hello@physlab.edu">For educators <Icon name="arrow" size={15}/></a></section>
        </main>
        <footer className="site-footer"><a className="brand footer-brand" href="#top"><span className="brand-mark"><Icon name="logo" size={19}/></span><span>phys<span className="brand-accent">lab</span></span></a><span>Physics is all around you. Start exploring.</span><span>© 2026 PhysLab</span></footer>
      </div>
      {showProfileSetup && <StudentProfileSetup onSave={saveStudentProfile} onClose={() => setShowProfileSetup(false)} />}
    </div>
  )
}

export default App
