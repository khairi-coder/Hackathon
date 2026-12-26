import { useEffect, useState } from 'react'
import StudentDashboard, { type DashboardView } from './components/StudentDashboard'
import { Icon } from './components/Icon'
import './App.css'

function Header() {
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
        <a href="#library" onClick={closeMenu}>Experiments</a>
        <a href="#how-it-works" onClick={closeMenu}>How it works</a>
        <a href="#about" onClick={closeMenu}>For educators</a>
        <a className="nav-cta" href="#library" onClick={closeMenu}>Explore experiments <Icon name="arrow" size={16} /></a>
      </nav>
    </header>
  )
}

function HeroVisual() {
  return (
    <div className="hero-visual" aria-label="Illustration of a pendulum experiment and live measurement graph" role="img">
      <div className="visual-topline"><span><i /> LIVE SIMULATION</span><span>EXP 01 / 08</span></div>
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
    return <StudentDashboard view={dashboardView} onViewChange={setDashboardView} />
  }

  return (
    <div className="app-shell" id="top">
      <div className="site-container">
        <Header />
        <main>
          <section className="hero" aria-labelledby="hero-title">
            <div className="hero-copy">
              <div className="eyebrow"><span className="eyebrow-line"/> PHYSICS, MADE HANDS-ON</div>
              <h1 id="hero-title">Big ideas.<br/><span>Real experiments.</span></h1>
              <p className="hero-intro">Explore the laws that shape our world. Run interactive experiments, follow your curiosity, and see the physics for yourself.</p>
              <div className="hero-actions"><a className="button button-primary" href="#library">Start exploring <Icon name="arrow" size={17}/></a><a className="button button-secondary" href="#how-it-works"><span className="play-icon"><Icon name="play" size={13}/></span> See how it works</a></div>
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
            <a className="button button-primary" href="#library">Find your first experiment <Icon name="arrow" size={17}/></a>
          </section>
          <section className="educator-note" id="about"><span className="educator-icon"><Icon name="flask" size={18}/></span><p><b>Built for curious classrooms.</b> A safe space to test ideas, make mistakes, and build real understanding.</p><a href="mailto:hello@physlab.edu">For educators <Icon name="arrow" size={15}/></a></section>
        </main>
        <footer className="site-footer"><a className="brand footer-brand" href="#top"><span className="brand-mark"><Icon name="logo" size={19}/></span><span>phys<span className="brand-accent">lab</span></span></a><span>Physics is all around you. Start exploring.</span><span>© 2026 PhysLab</span></footer>
      </div>
    </div>
  )
}

export default App
