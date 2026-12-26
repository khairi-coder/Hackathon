import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Icon'
import type { Experiment } from '../data/dashboardData'
import './SimplePendulumExperiment.css'

const GRAVITY = 9.81
const MIN_LENGTH = 0.3
const MAX_LENGTH = 1.5
const MIN_ANGLE = 5
const MAX_ANGLE = 15

type Reading = {
  id: string
  length: string
  oscillations: string
  totalTime: string
}

type ValidReading = Reading & { period: number; numericLength: number }

function calculatePeriod(totalTime: string, oscillations: string) {
  const time = Number(totalTime)
  const count = Number(oscillations)
  if (!Number.isFinite(time) || time <= 0 || !Number.isInteger(count) || count <= 0) return null
  return time / count
}

function PendulumDiagram({ length, releaseAngle, currentAngle }: {
  length: number
  releaseAngle: number
  currentAngle: number
}) {
  const pivotX = 250
  const pivotY = 51
  const lengthPixels = 118 + ((length - MIN_LENGTH) / (MAX_LENGTH - MIN_LENGTH)) * 137
  const angleRadians = (currentAngle * Math.PI) / 180
  const bobX = pivotX + lengthPixels * Math.sin(angleRadians)
  const bobY = pivotY + lengthPixels * Math.cos(angleRadians)
  const amplitude = (releaseAngle * Math.PI) / 180
  const arcPoints = Array.from({ length: 41 }, (_, index) => {
    const angle = -amplitude + (index / 40) * amplitude * 2
    const x = pivotX + lengthPixels * Math.sin(angle)
    const y = pivotY + lengthPixels * Math.cos(angle)
    return `${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
  }).join(' ')

  return (
    <svg className="pendulum-sim-svg" viewBox="0 0 500 355" role="img" aria-label={`Animated pendulum, length ${length.toFixed(2)} metres, current angle ${currentAngle.toFixed(1)} degrees`}>
      <defs>
        <pattern id="sim-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#477184" strokeOpacity=".12" strokeWidth="1" /></pattern>
        <radialGradient id="sim-bob" cx="34%" cy="27%"><stop stopColor="#d1ffff" /><stop offset=".42" stopColor="#68d9ed" /><stop offset="1" stopColor="#176587" /></radialGradient>
        <linearGradient id="sim-string" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#a4f4f7" /><stop offset="1" stopColor="#3a9db9" /></linearGradient>
      </defs>
      <rect width="500" height="355" rx="8" fill="#0a141b" />
      <rect width="500" height="355" rx="8" fill="url(#sim-grid)" />
      <path d="M92 326h316" stroke="#24404d" strokeWidth="2" />
      <path d="M221 51h58M250 51V31" stroke="#91b8c4" strokeWidth="5" strokeLinecap="round" />
      <path d={arcPoints} fill="none" stroke="#3d8da0" strokeOpacity=".52" strokeWidth="2" strokeDasharray="5 6" />
      <path d={`M${pivotX} ${pivotY}L${bobX.toFixed(1)} ${bobY.toFixed(1)}`} stroke="url(#sim-string)" strokeWidth="3" strokeLinecap="round" />
      <circle cx={pivotX} cy={pivotY} r="8" fill="#15303a" stroke="#9ce9ee" strokeWidth="3" />
      <circle cx={bobX} cy={bobY} r="18" fill="url(#sim-bob)" stroke="#bdffff" strokeWidth="2" />
      <path d={`M${pivotX} ${pivotY + 28}a28 28 0 0 1 ${Math.sin(amplitude) * lengthPixels * .24} ${Math.cos(amplitude) * lengthPixels * .24 - 28}`} fill="none" stroke="#54bdcf" strokeOpacity=".62" strokeWidth="1.5" />
      <text x="268" y="43" fill="#84a6b2" fontSize="11">pivot</text>
      <text x="250" y="344" textAnchor="middle" fill="#627f8c" fontSize="10">SIMULATION VIEW · SMALL-ANGLE MODEL</text>
    </svg>
  )
}

function PendulumLesson({ length, predictedPeriod }: { length: number; predictedPeriod: number }) {
  const [answer, setAnswer] = useState<'longer' | 'shorter' | 'same' | null>(null)
  const lengthOverGravity = length / GRAVITY
  const squareRootResult = Math.sqrt(lengthOverGravity)
  const choices = [
    { id: 'longer' as const, label: 'The period gets longer' },
    { id: 'shorter' as const, label: 'The period gets shorter' },
    { id: 'same' as const, label: 'The period stays the same' },
  ]

  return (
    <section className="pendulum-lesson" aria-labelledby="pendulum-lesson-title">
      <div className="pendulum-lesson-heading"><div><span className="panel-kicker">LEARN THE IDEA</span><h2 id="pendulum-lesson-title">What changes a pendulum period?</h2><p>Start with the meaning of one swing, then work through the prediction formula.</p></div><span className="lesson-time"><Icon name="book" size={15} /> QUICK GUIDE</span></div>
      <div className="lesson-definition-row"><article><span>ONE OSCILLATION</span><p>One full trip from the release point to the other side and back to the starting point.</p></article><article><span>THE PERIOD, T</span><p>The time taken for one complete oscillation. We measure several swings to make timing more reliable.</p></article></div>
      <div className="lesson-worked-example" aria-label="Step-by-step calculation using the current pendulum length">
        <span className="panel-kicker">WORK THROUGH THE FORMULA</span>
        <p>Using your current length, <b>L = {length.toFixed(2)} m</b>:</p>
        <ol>
          <li><b>Divide by gravity:</b> {length.toFixed(2)} / {GRAVITY} = {lengthOverGravity.toFixed(4)}.</li>
          <li><b>Take the square root:</b> sqrt({lengthOverGravity.toFixed(4)}) = {squareRootResult.toFixed(4)}.</li>
          <li><b>Multiply by 2 pi:</b> 2 x 3.1416 x {squareRootResult.toFixed(4)} = <strong>{predictedPeriod.toFixed(3)} seconds</strong>.</li>
        </ol>
        <p className="lesson-plain-language">That last number is the model's estimate for one complete back-and-forth swing. Change the length slider to see every step update.</p>
      </div>
      <div className="lesson-formula-layout">
        <div className="lesson-equation"><span>IDEAL PENDULUM · SMALL RELEASE ANGLE</span><b>T = 2π √(L / g)</b><p>This predicts the time for one complete swing.</p></div>
        <div className="lesson-variables"><div><b>T</b><span>period, measured in seconds (s)</span></div><div><b>L</b><span>length, from pivot to the centre of the bob (m)</span></div><div><b>g</b><span>gravitational field strength, about 9.81 m/s²</span></div><div><b>π</b><span>a constant, about 3.14</span></div></div>
      </div>
      <div className="lesson-worked-steps"><div><span>01</span><p>Divide the length <b>L</b> by gravity <b>g</b>.</p></div><div><span>02</span><p>Take the square root of that result.</p></div><div><span>03</span><p>Multiply by <b>2π</b> to predict the period.</p></div></div>
      <div className="lesson-current-prediction"><Icon name="chart" size={17} /><p><b>For your current setup:</b> L = {length.toFixed(2)} m, so T = 2π √({length.toFixed(2)} / {GRAVITY}) ≈ <strong>{predictedPeriod.toFixed(3)} s</strong>. This is the model prediction; your measured result comes from the observation table.</p></div>
      <div className="lesson-measurement"><span className="panel-kicker">HOW TO FIND THE MEASURED PERIOD</span><p><b>Measured period = total stopwatch time ÷ number of oscillations.</b> If you time 10 full swings, divide the total time by 10. The table calculates this after you enter your own measured time and count.</p></div>
      <div className="lesson-check"><div><span className="panel-kicker">CHECK YOUR UNDERSTANDING</span><h3>If the pendulum is made longer, what happens to its period?</h3></div><div className="lesson-choice-list">{choices.map((choice) => <button key={choice.id} className={`lesson-choice${answer === choice.id ? ' is-selected' : ''}${answer && choice.id === 'longer' ? ' is-correct' : ''}${answer === choice.id && answer !== 'longer' ? ' is-wrong' : ''}`} aria-pressed={answer === choice.id} onClick={() => setAnswer(choice.id)}>{choice.label}{answer && choice.id === 'longer' && <Icon name="check" size={14} />}{answer === choice.id && answer !== 'longer' && <Icon name="x" size={14} />}</button>)}</div>{answer && <p className={`lesson-check-feedback${answer === 'longer' ? ' is-correct' : ' is-wrong'}`} role="status">{answer === 'longer' ? 'Correct. A larger L makes √(L/g) larger, so the period increases.' : 'Not quite. The period increases with length because T is proportional to √L. Try another answer.'}</p>}</div>
    </section>
  )
}

function ObservationGraph({ readings }: { readings: ValidReading[] }) {
  const width = 500
  const height = 280
  const left = 58
  const right = 475
  const top = 19
  const bottom = 221
  const plotWidth = right - left
  const plotHeight = bottom - top
  const maximumLength = Math.max(0.5, ...readings.map((reading) => reading.numericLength)) * 1.12
  const maximumPeriod = Math.max(0.5, ...readings.map((reading) => reading.period)) * 1.12
  const sorted = [...readings].sort((a, b) => a.numericLength - b.numericLength)
  const points = sorted.map((reading) => ({
    x: left + (reading.numericLength / maximumLength) * plotWidth,
    y: bottom - (reading.period / maximumPeriod) * plotHeight,
    reading,
  }))

  if (readings.length === 0) {
    return <div className="pendulum-graph-empty"><Icon name="chart" size={24} /><b>Your graph is waiting for readings</b><span>Add a valid table reading to plot pendulum period against length.</span></div>
  }

  return (
    <svg className="pendulum-results-graph" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Graph of student-recorded pendulum period against pendulum length">
      {Array.from({ length: 5 }, (_, index) => {
        const y = top + (index / 4) * plotHeight
        const value = maximumPeriod * (1 - index / 4)
        return <g key={index}><path d={`M${left} ${y}H${right}`} className="results-grid-line" /><text x={left - 8} y={y + 3} textAnchor="end" className="results-axis-text">{value.toFixed(2)}</text></g>
      })}
      {Array.from({ length: 5 }, (_, index) => {
        const x = left + (index / 4) * plotWidth
        const value = maximumLength * (index / 4)
        return <g key={index}><path d={`M${x} ${top}V${bottom}`} className="results-grid-line vertical" /><text x={x} y={bottom + 17} textAnchor="middle" className="results-axis-text">{value.toFixed(2)}</text></g>
      })}
      <path d={`M${left} ${top}V${bottom}H${right}`} className="results-axis-line" />
      {points.length > 1 && <polyline points={points.map((point) => `${point.x},${point.y}`).join(' ')} className="results-data-line" />}
      {points.map((point, index) => <g key={point.reading.id}><circle cx={point.x} cy={point.y} r="5.5" className="results-data-point"><title>{`Trial ${index + 1}: ${point.reading.numericLength.toFixed(2)} m, period ${point.reading.period.toFixed(3)} s`}</title></circle></g>)}
      <text x={(left + right) / 2} y="269" textAnchor="middle" className="results-axis-title">Pendulum length, L (m)</text>
      <text x="14" y={(top + bottom) / 2} textAnchor="middle" transform={`rotate(-90 14 ${(top + bottom) / 2})`} className="results-axis-title">Period, T (s)</text>
    </svg>
  )
}

function exportReadings(readings: Reading[]) {
  const escapeCell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`
  const lines = [
    ['Trial', 'Pendulum length (m)', 'Number of oscillations', 'Total measured time (s)', 'Calculated period (s)'],
    ...readings.map((reading, index) => {
      const period = calculatePeriod(reading.totalTime, reading.oscillations)
      return [index + 1, reading.length, reading.oscillations, reading.totalTime, period === null ? '' : period.toFixed(4)]
    }),
  ]
  const csv = lines.map((line) => line.map(escapeCell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'physlab-simple-pendulum-observations.csv'
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export default function SimplePendulumExperiment({ experiment, onBack }: {
  experiment: Experiment
  onBack: () => void
}) {
  const [length, setLength] = useState(0.8)
  const [releaseAngle, setReleaseAngle] = useState(10)
  const [isRunning, setIsRunning] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const elapsedRef = useRef(0)
  const [readings, setReadings] = useState<Reading[]>([])
  const period = 2 * Math.PI * Math.sqrt(length / GRAVITY)
  const currentAngle = releaseAngle * Math.cos((2 * Math.PI * elapsedSeconds) / period)
  const completedOscillations = Math.floor(elapsedSeconds / period)

  useEffect(() => {
    if (!isRunning) return undefined
    let frameId = 0
    let lastUpdate = 0
    const startedAt = performance.now() - elapsedRef.current * 1000
    const tick = (now: number) => {
      const nextElapsed = (now - startedAt) / 1000
      elapsedRef.current = nextElapsed
      if (now - lastUpdate >= 40) {
        setElapsedSeconds(nextElapsed)
        lastUpdate = now
      }
      frameId = requestAnimationFrame(tick)
    }
    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [isRunning, period])

  const validReadings = useMemo(() => readings.flatMap((reading) => {
    const numericLength = Number(reading.length)
    const calculatedPeriod = calculatePeriod(reading.totalTime, reading.oscillations)
    if (!Number.isFinite(numericLength) || numericLength <= 0 || calculatedPeriod === null) return []
    return [{ ...reading, numericLength, period: calculatedPeriod }]
  }), [readings])

  const addReading = () => {
    setReadings((current) => [...current, {
      id: crypto.randomUUID(),
      length: length.toFixed(2),
      oscillations: '10',
      totalTime: '',
    }])
  }

  const updateReading = (id: string, field: keyof Omit<Reading, 'id'>, value: string) => {
    setReadings((current) => current.map((reading) => reading.id === id ? { ...reading, [field]: value } : reading))
  }

  const removeReading = (id: string) => setReadings((current) => current.filter((reading) => reading.id !== id))

  const changeLength = (nextLength: number) => {
    setLength(nextLength)
    elapsedRef.current = 0
    setElapsedSeconds(0)
  }

  const changeAngle = (nextAngle: number) => {
    setReleaseAngle(nextAngle)
    elapsedRef.current = 0
    setElapsedSeconds(0)
  }

  const resetSimulation = () => {
    setIsRunning(false)
    elapsedRef.current = 0
    setElapsedSeconds(0)
  }

  const pauseSimulation = () => {
    setElapsedSeconds(elapsedRef.current)
    setIsRunning(false)
  }

  return (
    <div className="simple-pendulum-workspace">
      <div className="pendulum-workspace-topline"><button className="pendulum-back-button" onClick={onBack}><Icon name="arrow" size={15} /> Back to Simple Pendulum details</button><span className="workspace-live"><i /> VIRTUAL PRACTICAL</span></div>
      <header className="pendulum-workspace-heading"><div><span className="panel-kicker">MECHANICS · PRACTICAL 01</span><h1>Simple Pendulum</h1><p>Investigate how pendulum length affects the time period of a swing.</p></div><span className={`simulation-status${isRunning ? ' is-running' : ''}`}><i /> {isRunning ? 'RUNNING' : 'PAUSED'}</span></header>

      <PendulumLesson length={length} predictedPeriod={period} />

      <div className="pendulum-lab-grid">
        <section className="pendulum-simulation-panel" aria-label="Pendulum simulation">
          <div className="pendulum-panel-heading"><div><span className="panel-kicker">LIVE SIMULATION</span><h2>Pendulum motion</h2></div><span className="simulation-clock"><Icon name="clock" size={14} /> {elapsedSeconds.toFixed(1)} s</span></div>
          <PendulumDiagram length={length} releaseAngle={releaseAngle} currentAngle={currentAngle} />
          <div className="simulation-readouts"><div><span>INSTANT ANGLE</span><b>{currentAngle.toFixed(1)}°</b></div><div><span>PERIOD (MODEL)</span><b>{period.toFixed(3)} s</b></div><div><span>FULL OSCILLATIONS</span><b>{completedOscillations}</b></div></div>
          <div className="simulation-controls"><button className="simulation-start-button" onClick={() => setIsRunning(true)} disabled={isRunning}><Icon name="play" size={15} /> Start</button><button onClick={pauseSimulation} disabled={!isRunning}><Icon name="activity" size={15} /> Pause</button><button onClick={resetSimulation}><Icon name="x" size={15} /> Reset</button></div>
          <p className="simulation-hint">Pause the motion before changing the setup. Use the elapsed timer to measure a set of oscillations.</p>
        </section>

        <aside className="pendulum-control-panel">
          <div className="pendulum-panel-heading"><div><span className="panel-kicker">SETUP VARIABLES</span><h2>Adjust the pendulum</h2></div><Icon name="settings" size={18} /></div>
          <label className="pendulum-range-control"><span><b>Pendulum length</b><strong>{length.toFixed(2)} m</strong></span><input type="range" min={MIN_LENGTH} max={MAX_LENGTH} step="0.05" value={length} disabled={isRunning} onChange={(event) => changeLength(Number(event.target.value))} /><small>Pivot to centre of bob · {MIN_LENGTH.toFixed(1)}–{MAX_LENGTH.toFixed(1)} m</small></label>
          <label className="pendulum-range-control"><span><b>Release angle</b><strong>{releaseAngle}°</strong></span><input type="range" min={MIN_ANGLE} max={MAX_ANGLE} step="1" value={releaseAngle} disabled={isRunning} onChange={(event) => changeAngle(Number(event.target.value))} /><small>Small angle keeps the model close to simple harmonic motion.</small></label>
          <div className="period-equation"><span>IDEAL PERIOD · SMALL-ANGLE MODEL</span><b>T = 2π √(L / g)</b><p>g = {GRAVITY} m/s² · Predicted T = {period.toFixed(3)} s</p></div>
          <div className="setup-reminder"><Icon name="spark" size={15} /><span>Release the bob from rest. Changing length changes the period; changing angle mainly changes the swing amplitude.</span></div>
        </aside>
      </div>

      <section className="observation-panel" aria-labelledby="observations-title">
        <div className="pendulum-section-heading"><div><span className="panel-kicker">YOUR MEASUREMENTS</span><h2 id="observations-title">Observation table</h2><p>Enter the time you measure for each trial. Period is calculated from your values.</p></div><div className="observation-actions"><button className="pendulum-secondary-button" onClick={() => exportReadings(readings)} disabled={readings.length === 0}><Icon name="chart" size={15} /> Export CSV</button><button className="pendulum-primary-button" onClick={addReading}><Icon name="spark" size={15} /> Add reading</button></div></div>
        <div className="observation-table-wrap"><table className="observation-table"><thead><tr><th>Trial</th><th>Length (m)</th><th>Oscillations</th><th>Total time (s)</th><th>Period (s)</th><th><span className="visually-hidden">Actions</span></th></tr></thead><tbody>
          {readings.length === 0 ? <tr><td className="observation-empty-cell" colSpan={6}>No readings yet. Add a trial after measuring the pendulum.</td></tr> : readings.map((reading, index) => {
            const readingPeriod = calculatePeriod(reading.totalTime, reading.oscillations)
            const lengthValid = reading.length === '' || (Number.isFinite(Number(reading.length)) && Number(reading.length) > 0)
            const oscillationsValid = reading.oscillations === '' || (Number.isInteger(Number(reading.oscillations)) && Number(reading.oscillations) > 0)
            const timeValid = reading.totalTime === '' || (Number.isFinite(Number(reading.totalTime)) && Number(reading.totalTime) > 0)
            return <tr key={reading.id}>
              <td className="trial-number">{index + 1}</td>
              <td><input aria-label={`Trial ${index + 1} pendulum length in metres`} className="table-number-input" type="number" min="0.01" step="0.01" value={reading.length} aria-invalid={!lengthValid} onChange={(event) => updateReading(reading.id, 'length', event.target.value)} /></td>
              <td><input aria-label={`Trial ${index + 1} number of oscillations`} className="table-number-input" type="number" min="1" step="1" value={reading.oscillations} aria-invalid={!oscillationsValid} onChange={(event) => updateReading(reading.id, 'oscillations', event.target.value)} /></td>
              <td><input aria-label={`Trial ${index + 1} total measured time in seconds`} className="table-number-input" type="number" min="0.01" step="0.01" value={reading.totalTime} aria-invalid={!timeValid} onChange={(event) => updateReading(reading.id, 'totalTime', event.target.value)} /></td>
              <td className={readingPeriod === null ? 'period-value is-empty' : 'period-value'}>{readingPeriod === null ? '—' : readingPeriod.toFixed(3)}</td>
              <td><button className="delete-reading-button" aria-label={`Delete trial ${index + 1}`} onClick={() => removeReading(reading.id)}><Icon name="x" size={15} /></button></td>
            </tr>
          })}
        </tbody></table></div>
        <p className="period-calculation-note">Period = total measured time ÷ number of oscillations. Enter a positive time and a whole-number count greater than zero.</p>
      </section>

      <section className="results-panel" aria-labelledby="results-title">
        <div className="pendulum-section-heading"><div><span className="panel-kicker">MEASURED DATA ONLY</span><h2 id="results-title">Results and graph</h2><p>{validReadings.length} valid {validReadings.length === 1 ? 'reading' : 'readings'} from your observation table.</p></div></div>
        <div className="results-graph-card"><div className="graph-card-heading"><div><b>Period vs pendulum length</b><span>Each point comes from a valid table reading.</span></div><span>T (s) against L (m)</span></div><ObservationGraph readings={validReadings} /></div>
        <div className="pendulum-relationship"><span className="relationship-icon"><Icon name="chart" size={17} /></span><p><b>What to look for:</b> a longer pendulum has a longer period. For small release angles, T = 2π√(L/g), so period increases with the square root of length. Compare your measured points with this relationship.</p></div>
      </section>

      <section className="pendulum-guide" aria-labelledby="guide-title"><div className="pendulum-section-heading"><div><span className="panel-kicker">PRACTICAL NOTES</span><h2 id="guide-title">Experiment instructions</h2></div></div>
        <div className="pendulum-guide-grid">
          <article className="pendulum-guide-card"><span className="panel-kicker">AIM</span><h3>What are we investigating?</h3><p>Investigate how the length of a simple pendulum affects its time period.</p></article>
          <article className="pendulum-guide-card"><span className="panel-kicker">APPARATUS</span><h3>Required apparatus</h3><ul>{experiment.equipment.map((equipment) => <li key={equipment.name}>{equipment.name}</li>)}</ul></article>
          <article className="pendulum-guide-card"><span className="panel-kicker">THEORY</span><h3>Scientific model</h3><p>{experiment.theory.summary}</p><b className="guide-formula">T = 2π √(L / g)</b><p>Here T is period in seconds, L is length in metres, and g is gravitational field strength. This is the small-angle model.</p></article>
          <article className="pendulum-guide-card"><span className="panel-kicker">PROCEDURE</span><h3>Step by step</h3><ol>{experiment.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}</ol></article>
        </div>
      </section>
      <footer className="pendulum-workspace-footer"><span>PHYSICS PRACTICAL · SIMPLE PENDULUM</span><button className="pendulum-back-button" onClick={onBack}>Return to experiment details <Icon name="arrow" size={15} /></button></footer>
    </div>
  )
}
