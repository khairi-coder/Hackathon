import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Icon'
import PendulumAssessment from './PendulumAssessment'
import { readStudentPendulumProgress, updateStudentPendulumProgress } from '../data/studentProgress'
import type { StudentProfile } from '../data/studentProfile'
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

function PendulumDiagram({ length, releaseAngle, currentAngle, elapsedSeconds }: {
  length: number
  releaseAngle: number
  currentAngle: number
  elapsedSeconds: number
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
    <svg className="pendulum-sim-svg" viewBox="0 0 500 355" role="img" aria-label={`Complete simple pendulum setup with retort stand, clamp, string, bob, metre rule and stopwatch. Pendulum length ${length.toFixed(2)} metres, current angle ${currentAngle.toFixed(1)} degrees`}>
      <defs>
        <pattern id="sim-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#477184" strokeOpacity=".12" strokeWidth="1" /></pattern>
        <radialGradient id="sim-bob" cx="34%" cy="27%"><stop stopColor="#d1ffff" /><stop offset=".42" stopColor="#68d9ed" /><stop offset="1" stopColor="#176587" /></radialGradient>
        <linearGradient id="sim-string" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#a4f4f7" /><stop offset="1" stopColor="#3a9db9" /></linearGradient>
      </defs>
      <rect width="500" height="355" rx="8" fill="#0a141b" />
      <rect width="500" height="355" rx="8" fill="url(#sim-grid)" />
      <path d="M80 326h345" stroke="#24404d" strokeWidth="2" />
      <path d="M161 326h113l-9 10h-95z" fill="#263d4a" stroke="#82acba" strokeWidth="2" />
      <rect x="202" y="28" width="11" height="299" rx="5" fill="#527a8b" stroke="#a2c5d0" strokeWidth="1.5" />
      <path d="M207 48h43v12h-43z" fill="#7196a3" stroke="#b4dbe4" strokeWidth="1.5" />
      <circle cx="242" cy="54" r="5" fill="#182b34" stroke="#a2c5d0" strokeWidth="1.5" />
      <rect x="342" y="49" width="15" height="265" rx="2" fill="#cbb773" stroke="#f0dfa5" strokeWidth="1.5" />
      {Array.from({ length: 14 }, (_, index) => <path key={index} d={`M342 ${61 + index * 18}h${index % 2 === 0 ? 10 : 6}`} stroke="#28343a" strokeWidth="1.2" />)}
      <circle cx="430" cy="132" r="28" fill="#13232c" stroke="#7eb4c2" strokeWidth="2" />
      <circle cx="430" cy="132" r="22" fill="#0a141a" stroke="#315866" strokeWidth="1" />
      <path d="M430 132v-12m0 12 10 6" stroke="#68d5df" strokeWidth="2" strokeLinecap="round" />
      <path d="M425 99h10v6h-10z" fill="#6a9eab" />
      <text x="430" y="138" textAnchor="middle" fill="#c9f6f5" fontSize="7">{elapsedSeconds.toFixed(0)}s</text>
      <text x="194" y="20" fill="#76939e" fontSize="9">RETORT STAND</text>
      <text x="218" y="75" fill="#76939e" fontSize="9">CLAMP</text>
      <text x="260" y="119" fill="#76939e" fontSize="9">STRING</text>
      <text x="265" y="210" fill="#76939e" fontSize="9">BOB</text>
      <text x="328" y="39" fill="#76939e" fontSize="9">METRE RULE</text>
      <text x="410" y="174" fill="#76939e" fontSize="9">STOPWATCH</text>
      <path d="M221 51h58M250 51V31" stroke="#91b8c4" strokeWidth="5" strokeLinecap="round" />
      <path d={arcPoints} fill="none" stroke="#3d8da0" strokeOpacity=".52" strokeWidth="2" strokeDasharray="5 6" />
      <path d={`M${pivotX} ${pivotY}L${bobX.toFixed(1)} ${bobY.toFixed(1)}`} stroke="url(#sim-string)" strokeWidth="3" strokeLinecap="round" />
      <circle cx={pivotX} cy={pivotY} r="8" fill="#15303a" stroke="#9ce9ee" strokeWidth="3" />
      <circle cx={bobX} cy={bobY} r="18" fill="url(#sim-bob)" stroke="#bdffff" strokeWidth="2" />
      <path d={`M${pivotX} ${pivotY + 28}a28 28 0 0 1 ${Math.sin(amplitude) * lengthPixels * .24} ${Math.cos(amplitude) * lengthPixels * .24 - 28}`} fill="none" stroke="#54bdcf" strokeOpacity=".62" strokeWidth="1.5" />
      <text x="268" y="43" fill="#84a6b2" fontSize="11">pivot</text>
      <text x="250" y="344" textAnchor="middle" fill="#627f8c" fontSize="10">FULL APPARATUS · SMALL-ANGLE MODEL</text>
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
    return <div className="pendulum-graph-empty"><Icon name="chart" size={24} /><b>Add a reading to see how the period changes with pendulum length.</b><span>Only valid readings you enter in the table appear here.</span></div>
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

function MobileReadingCard({ reading, index, onUpdate, onRemove }: {
  reading: Reading
  index: number
  onUpdate: (id: string, field: keyof Omit<Reading, 'id'>, value: string) => void
  onRemove: (id: string) => void
}) {
  const period = calculatePeriod(reading.totalTime, reading.oscillations)
  const fields: { field: keyof Omit<Reading, 'id'>; label: string; min: string; step: string }[] = [
    { field: 'length', label: 'Length (m)', min: '0.01', step: '0.01' },
    { field: 'oscillations', label: 'Complete swings', min: '1', step: '1' },
    { field: 'totalTime', label: 'Total time (s)', min: '0.01', step: '0.01' },
  ]
  return <article className="mobile-reading-card">
    <div className="mobile-reading-card-heading"><b>Trial {index + 1}</b><button className="delete-reading-button" aria-label={`Delete trial ${index + 1}`} onClick={() => onRemove(reading.id)}><Icon name="x" size={15} /></button></div>
    <div className="mobile-reading-inputs">{fields.map(({ field, label, min, step }) => <label key={field}>{label}<input className="table-number-input" type="number" min={min} step={step} value={reading[field]} aria-label={`Trial ${index + 1} ${label}`} onChange={(event) => onUpdate(reading.id, field, event.target.value)} /></label>)}</div>
    <div className="mobile-reading-period"><span>Calculated period</span><b className={period === null ? 'is-empty' : ''}>{period === null ? 'Enter valid time and swing count' : `${period.toFixed(3)} s`}</b></div>
  </article>
}

const walkthroughSteps = [
  {
    title: 'Change one thing: pendulum length',
    description: 'The question is: does a longer pendulum take more time to swing? Change the length, but keep the bob, release angle, and timing method the same. Pull the bob a little, then let go without pushing.',
  },
  {
    title: 'Record ten complete swings',
    description: 'Write down the length, count ten full back-and-forth swings, and record their total stopwatch time. Divide that total by ten to find the time for one swing, called the period.',
  },
  {
    title: 'Plot length against period',
    description: 'Put length on the bottom axis and period on the side axis. Each valid row from your table becomes one dot. A rising pattern means the longer pendulum takes more time for one swing.',
  },
]

function WalkthroughPendulumVisual() {
  return <svg className="walkthrough-pendulum-svg" viewBox="0 0 390 225" role="img" aria-label="Animated 2D drawing of a pendulum swinging beside a metre rule">
    <defs><linearGradient id="walk-bob" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#d8ffff" /><stop offset="1" stopColor="#2581a6" /></linearGradient></defs>
    <path d="M38 196h314" stroke="#284553" strokeWidth="2" />
    <path d="M90 196h116l-10 10H100z" fill="#254451" stroke="#80aebc" strokeWidth="2" />
    <path d="M145 37v158" stroke="#82aab7" strokeWidth="9" strokeLinecap="round" />
    <path d="M145 48h72v12h-72z" fill="#7295a2" stroke="#b4d3db" strokeWidth="2" />
    <path d="M285 40v147" stroke="#d2bd7d" strokeWidth="10" strokeLinecap="round" />
    {Array.from({ length: 9 }, (_, index) => <path key={index} d={`M280 ${51 + index * 16}h${index % 2 === 0 ? 13 : 8}`} stroke="#323638" strokeWidth="1.5" />)}
    <path d="M217 60a90 90 0 0 1 70 68" fill="none" stroke="#55bbc9" strokeDasharray="4 6" strokeWidth="2" />
    <g transform="translate(217 60)"><g className="walkthrough-swing-arm">
      <path d="M0 0v105" stroke="#84e6ed" strokeWidth="3" />
      <circle cy="116" r="16" fill="url(#walk-bob)" stroke="#c7ffff" strokeWidth="2" />
    </g></g>
    <circle cx="217" cy="60" r="6" fill="#b8f7f9" />
    <text x="96" y="220" fill="#9bb3bd" fontSize="11">Stand and clamp</text>
    <text x="267" y="30" fill="#d9c98e" fontSize="10">METRE RULE</text>
    <text x="206" y="190" fill="#91dce4" fontSize="10">bob</text>
    <path d="M214 76h30" stroke="#68dce5" strokeWidth="1" />
    <text x="245" y="80" fill="#8bd7df" fontSize="10">length L</text>
  </svg>
}

function WalkthroughExampleGraph() {
  const examplePoints = [
    { x: 74, y: 155, length: '0.40', period: '1.27' },
    { x: 181, y: 107, length: '0.80', period: '1.80' },
    { x: 288, y: 64, length: '1.20', period: '2.20' },
  ]
  return <div className="walkthrough-graph-wrap">
    <svg className="walkthrough-example-graph" viewBox="0 0 340 205" role="img" aria-label="Example graph showing pendulum period rising as pendulum length increases">
      {[0, 1, 2, 3].map((line) => <path key={`h${line}`} d={`M48 ${45 + line * 39}H315`} className="walkthrough-grid" />)}
      {[0, 1, 2].map((line) => <path key={`v${line}`} d={`M${74 + line * 107} 40V162`} className="walkthrough-grid vertical" />)}
      <path d="M48 40V162H315" className="walkthrough-axis" />
      <polyline points={examplePoints.map((point) => `${point.x},${point.y}`).join(' ')} className="walkthrough-example-line" />
      {examplePoints.map((point) => <g key={point.length}><circle cx={point.x} cy={point.y} r="5" className="walkthrough-example-point" /><text x={point.x} y="181" textAnchor="middle" className="walkthrough-tick">{point.length}</text><text x={point.x + 8} y={point.y - 8} className="walkthrough-point-label">{point.period} s</text></g>)}
      <text x="180" y="198" textAnchor="middle" className="walkthrough-axis-label">Length (m)</text>
      <text x="14" y="103" textAnchor="middle" transform="rotate(-90 14 103)" className="walkthrough-axis-label">Period (s)</text>
    </svg>
    <span className="walkthrough-example-caption">Practice example only · not added to your results</span>
  </div>
}

function PendulumWalkthrough() {
  const [step, setStep] = useState(0)
  const current = walkthroughSteps[step]
  return <section className="pendulum-walkthrough" aria-labelledby="walkthrough-title">
    <div className="walkthrough-header"><div><span className="panel-kicker">WATCH, RECORD, UNDERSTAND</span><h2 id="walkthrough-title">A short guided walkthrough</h2><p>Follow the experiment from the swinging bob to the graph, one step at a time.</p></div><span className="walkthrough-duration">3 STEPS</span></div>
    <div className="walkthrough-step-tabs" role="tablist" aria-label="Walkthrough steps">{walkthroughSteps.map((item, index) => <button key={item.title} role="tab" aria-selected={step === index} className={step === index ? 'is-active' : ''} onClick={() => setStep(index)}><span>{String(index + 1).padStart(2, '0')}</span>{index === 0 ? 'The setup' : index === 1 ? 'Record a trial' : 'Read the graph'}</button>)}</div>
    <div className="walkthrough-content" role="tabpanel" aria-live="polite">
      <div className="walkthrough-visual">{step === 0 && <WalkthroughPendulumVisual />}{step === 1 && <div className="walkthrough-solved-example"><span className="walkthrough-example-caption">SOLVED PRACTICE EXAMPLE · NOT YOUR DATA</span><div className="walkthrough-mini-table"><div><span>Length</span><b>0.50 m</b></div><div><span>Swings</span><b>10</b></div><div><span>Total time</span><b>14.2 s</b></div></div><div className="walkthrough-calculation"><span>Period = total time / number of swings</span><b>14.2 s / 10 = 1.42 s</b><p>One complete swing takes 1.42 seconds.</p></div></div>}{step === 2 && <WalkthroughExampleGraph />}</div>
      <div className="walkthrough-copy"><span className="walkthrough-step-count">STEP {step + 1} OF {walkthroughSteps.length}</span><h3>{current.title}</h3><p>{current.description}</p>{step === 0 && <p className="walkthrough-extra">One oscillation means the bob travels to the other side and returns to where it started. That full trip is one swing.</p>}{step === 1 && <p className="walkthrough-extra">In your table, type the time you actually measured. The app divides it by your swing count. The 14.2 second example above is only there to show the calculation.</p>}{step === 2 && <p className="walkthrough-extra">For example, 0.40 m and 1.27 s make one dot. Your graph stays empty until you add your own valid readings.</p>}</div>
    </div>
    <div className="walkthrough-controls"><span>{step + 1} / {walkthroughSteps.length}</span><div><button className="pendulum-secondary-button" disabled={step === 0} onClick={() => setStep((currentStep) => Math.max(0, currentStep - 1))}>Previous</button><button className="pendulum-primary-button" onClick={() => setStep((currentStep) => (currentStep + 1) % walkthroughSteps.length)}>{step === walkthroughSteps.length - 1 ? 'Watch again' : 'Next step'} <Icon name="arrow" size={14} /></button></div></div>
  </section>
}

const assemblyStations = [
  { id: 'support', title: 'Base and support', equipmentName: 'Retort stand', hint: 'The heavy base stands on the bench.' },
  { id: 'top', title: 'Top fixing point', equipmentName: 'Clamp', hint: 'Fix this at the top of the stand.' },
  { id: 'line', title: 'Hanging line', equipmentName: 'String', hint: 'Hang this from the clamp.' },
  { id: 'weight', title: 'End of the line', equipmentName: 'Pendulum bob', hint: 'Attach the bob to the free end.' },
  { id: 'measure', title: 'Beside the swing', equipmentName: 'Metre rule', hint: 'Place this beside the string to measure length.' },
  { id: 'timer', title: 'Timing station', equipmentName: 'Stopwatch', hint: 'Keep this ready to time repeated swings.' },
]

function PendulumAssembly({ apparatus, onComplete }: { apparatus: Experiment['equipment']; onComplete: () => void }) {
  const [selectedPart, setSelectedPart] = useState<string | null>(null)
  const [placedParts, setPlacedParts] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState('Choose an apparatus piece, then choose where it belongs in the setup.')
  const placedNames = Object.values(placedParts)
  const isComplete = assemblyStations.every((station) => placedParts[station.id] === station.equipmentName)

  const placePart = (stationId: string, expectedName: string) => {
    if (!selectedPart) {
      setFeedback('Choose an apparatus piece first, then choose its position.')
      return
    }
    if (selectedPart !== expectedName) {
      setFeedback(`That piece does not go at ${assemblyStations.find((station) => station.id === stationId)?.title.toLowerCase()}. Try another position.`)
      return
    }
    setPlacedParts((current) => ({ ...current, [stationId]: selectedPart }))
    setFeedback(`${selectedPart} is in the correct place. ${assemblyStations.length - placedNames.length - 1} piece${assemblyStations.length - placedNames.length - 1 === 1 ? '' : 's'} left.`)
    setSelectedPart(null)
  }

  return (
    <section className="pendulum-assembly" aria-labelledby="assembly-title">
      <div className="assembly-heading"><div><span className="panel-kicker">BEFORE THE PRACTICAL</span><h2 id="assembly-title">Build the pendulum setup</h2><p>Choose each apparatus piece, then place it where it belongs. This is the same arrangement you’ll use to take measurements.</p></div><span className="assembly-count">{placedNames.length} / {assemblyStations.length} placed</span></div>
      <div className="assembly-progress"><span style={{ width: `${(placedNames.length / assemblyStations.length) * 100}%` }} /></div>
      <p className="assembly-feedback" role="status">{feedback}</p>
      <div className="assembly-layout">
        <div className="assembly-parts" aria-label="Apparatus pieces to choose from"><h3><span>1</span> Choose an apparatus</h3><p className="assembly-column-help">Select one piece from this list.</p>{apparatus.map((item) => <button key={item.name} className={`assembly-part${selectedPart === item.name ? ' is-selected' : ''}${placedNames.includes(item.name) ? ' is-placed' : ''}`} disabled={placedNames.includes(item.name)} onClick={() => { setSelectedPart(item.name); setFeedback(`${item.name} selected. Now choose the matching position on the right.`) }}><Icon name={placedNames.includes(item.name) ? 'check' : 'flask'} size={16} /><span><b>{item.name}</b><small>{item.purpose}</small></span>{placedNames.includes(item.name) && <span className="placed-tag">PLACED</span>}</button>)}</div>
        <div className="assembly-stations" aria-label="Choose where the selected apparatus belongs"><h3><span>2</span> Choose where it goes</h3><p className="assembly-column-help">{selectedPart ? `Now place ${selectedPart} in the matching position.` : 'After choosing an apparatus on the left, select its matching position below.'}</p>{assemblyStations.map((station, index) => <button key={station.id} className={`assembly-station${placedParts[station.id] ? ' is-filled' : ''}`} onClick={() => placePart(station.id, station.equipmentName)} aria-label={`${station.title}: ${placedParts[station.id] ?? 'empty position'}`}><span className="station-number">{String(index + 1).padStart(2, '0')}</span><span><b>{station.title}</b><small>{placedParts[station.id] ? `${placedParts[station.id]} placed here` : station.hint}</small></span>{placedParts[station.id] && <Icon name="check" size={17} />}</button>)}</div>
      </div>
      <div className="assembly-bottom"><button className="dashboard-outline-button" onClick={() => { setPlacedParts({}); setSelectedPart(null); setFeedback('Setup cleared. Start again by choosing an apparatus piece.') }}>Clear arrangement</button><button className="dashboard-primary-button" disabled={!isComplete} onClick={onComplete}>Start the practical <Icon name="arrow" size={15} /></button></div>
    </section>
  )
}

function PendulumInvestigationGuide() {
  return <section className="investigation-guide" aria-label="How to carry out the pendulum investigation">
    <div><span className="panel-kicker">THE QUESTION</span><h3>Does a longer string make a slower swing?</h3><p>Change one thing at a time: the length from the pivot to the centre of the bob. Keep the bob, release angle, and timing method the same.</p></div>
    <div><span className="panel-kicker">WHY TIME TEN SWINGS?</span><h3>Reduce timing error</h3><p>Starting a stopwatch has a small reaction-time error. Timing 10 swings makes that error a smaller part of the total. Divide the total by 10 to estimate one period.</p></div>
    <div><span className="panel-kicker">READ YOUR GRAPH</span><h3>Look for a trend</h3><p>Each dot uses your entered length and measured period. If dots generally rise as length increases, your data supports the idea that a longer pendulum has a longer period.</p></div>
    <div><span className="panel-kicker">COMMON MISTAKE</span><h3>Measure the whole pendulum</h3><p>Length starts at the pivot and ends at the centre of the bob. Do not measure only the string or stop at the top of the bob.</p></div>
  </section>
}

export function PendulumPreparation() {
  const preparationLength = 0.5
  const preparationPeriod = 2 * Math.PI * Math.sqrt(preparationLength / GRAVITY)
  return <section className="pendulum-preparation" id="pendulum-preparation" aria-label="Simple Pendulum learning guide">
    <header className="pendulum-preparation-heading"><span className="panel-kicker">READ BEFORE YOU START</span><h2>Prepare for the Simple Pendulum practical</h2><p>Learn the idea and see how recording and graphing work before you enter the experiment.</p></header>
    <PendulumLesson length={preparationLength} predictedPeriod={preparationPeriod} />
    <PendulumWalkthrough />
    <PendulumInvestigationGuide />
  </section>
}

export default function SimplePendulumExperiment({ experiment, onBack, onFinish, student }: {
  experiment: Experiment
  onBack: () => void
  onFinish: () => void
  student: StudentProfile
}) {
  const [setupComplete, setSetupComplete] = useState(() => readStudentPendulumProgress(student).assemblyCompleted)
  const [length, setLength] = useState(0.8)
  const [releaseAngle, setReleaseAngle] = useState(10)
  const [isRunning, setIsRunning] = useState(false)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)
  const elapsedRef = useRef(0)
  const [readings, setReadings] = useState<Reading[]>(() => readStudentPendulumProgress(student).readings)
  const [assessmentComplete, setAssessmentComplete] = useState(() => Boolean(readStudentPendulumProgress(student).assessmentSubmittedAt))
  const [confirmClearReadings, setConfirmClearReadings] = useState(false)
  const period = 2 * Math.PI * Math.sqrt(length / GRAVITY)
  const currentAngle = releaseAngle * Math.cos((2 * Math.PI * elapsedSeconds) / period)
  const completedOscillations = Math.floor(elapsedSeconds / period)

  useEffect(() => {
    const saved = readStudentPendulumProgress(student)
    updateStudentPendulumProgress(student, { startedAt: saved.startedAt ?? new Date().toISOString() })
  }, [student])

  useEffect(() => {
    updateStudentPendulumProgress(student, { readings })
  }, [readings, student])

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
    setAssessmentComplete(false)
    const measuredTime = isRunning ? elapsedRef.current : elapsedSeconds
    const measuredOscillations = Math.floor(measuredTime / period)
    if (isRunning) {
      elapsedRef.current = measuredTime
      setElapsedSeconds(measuredTime)
      setIsRunning(false)
    }
    updateStudentPendulumProgress(student, { assessmentScore: null, assessmentSubmittedAt: null })
    setReadings((current) => [...current, {
      id: crypto.randomUUID(),
      length: length.toFixed(2),
      oscillations: measuredOscillations > 0 ? String(measuredOscillations) : '10',
      totalTime: measuredOscillations > 0 ? measuredTime.toFixed(2) : '',
    }])
  }

  const updateReading = (id: string, field: keyof Omit<Reading, 'id'>, value: string) => {
    setAssessmentComplete(false)
    updateStudentPendulumProgress(student, { assessmentScore: null, assessmentSubmittedAt: null })
    setReadings((current) => current.map((reading) => reading.id === id ? { ...reading, [field]: value } : reading))
  }

  const removeReading = (id: string) => {
    setAssessmentComplete(false)
    updateStudentPendulumProgress(student, { assessmentScore: null, assessmentSubmittedAt: null })
    setReadings((current) => current.filter((reading) => reading.id !== id))
  }

  const clearReadings = () => {
    setAssessmentComplete(false)
    setReadings([])
    updateStudentPendulumProgress(student, { readings: [], assessmentScore: null, assessmentSubmittedAt: null })
    setConfirmClearReadings(false)
  }

  const finishAssembly = () => {
    setSetupComplete(true)
    updateStudentPendulumProgress(student, { assemblyCompleted: true })
  }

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

  if (!setupComplete) {
    return <div className="simple-pendulum-workspace"><div className="pendulum-workspace-topline"><button className="pendulum-back-button" onClick={onBack}><Icon name="arrow" size={15} /> Back to Simple Pendulum details</button><span className="workspace-live"><i /> PRACTICAL SETUP</span></div><header className="pendulum-workspace-heading"><div><span className="panel-kicker">MECHANICS · PRACTICAL 01</span><h1>Let’s build your apparatus</h1><p>Put the equipment in position before starting the pendulum investigation.</p></div></header><PendulumAssembly apparatus={experiment.equipment} onComplete={finishAssembly} /></div>
  }

  return (
    <div className="simple-pendulum-workspace">
      <div className="pendulum-workspace-topline"><button className="pendulum-back-button" onClick={onBack}><Icon name="arrow" size={15} /> Back to Simple Pendulum details</button><span className="workspace-live"><i /> VIRTUAL PRACTICAL</span></div>
      <header className="pendulum-workspace-heading"><div><span className="panel-kicker">MECHANICS · PRACTICAL 01</span><h1>Simple Pendulum</h1><p>Investigate how pendulum length affects the time period of a swing.</p></div><span className={`simulation-status${isRunning ? ' is-running' : ''}`}><i /> {isRunning ? 'RUNNING' : 'PAUSED'}</span></header>


      <div className="pendulum-lab-grid">
        <section className="pendulum-simulation-panel" aria-label="Pendulum simulation">
          <div className="pendulum-panel-heading"><div><span className="panel-kicker">LIVE SIMULATION</span><h2>Pendulum motion</h2></div><span className={`simulation-clock${isRunning ? ' is-counting' : ''}`}><Icon name="clock" size={14} /><span>{isRunning ? 'ELAPSED TIME' : 'PAUSED TIME'}</span><b>{elapsedSeconds.toFixed(2)} s</b></span></div>
          <PendulumDiagram length={length} releaseAngle={releaseAngle} currentAngle={currentAngle} elapsedSeconds={elapsedSeconds} />
          <div className="apparatus-legend" aria-label="Visible apparatus in the setup">{experiment.equipment.map((item) => <span key={item.name}><i />{item.name}</span>)}</div>
          <div className="simulation-readouts"><div><span>INSTANT ANGLE</span><b>{currentAngle.toFixed(1)}°</b></div><div><span>MODEL PERIOD · L = {length.toFixed(2)} m</span><b>{period.toFixed(3)} s</b></div><div><span>FULL OSCILLATIONS</span><b>{completedOscillations}</b></div></div>
          <div className="simulation-controls"><button className="simulation-start-button" onClick={() => setIsRunning(true)} disabled={isRunning}><Icon name="play" size={15} /> Start</button><button onClick={pauseSimulation} disabled={!isRunning}><Icon name="activity" size={15} /> Pause</button><button onClick={resetSimulation}><Icon name="x" size={15} /> Reset</button></div>
          <p className="simulation-hint">Elapsed time counts while the pendulum runs. Click “Add row to table” to stop the timer and copy its time and completed swings into your reading.</p>
        </section>

        <aside className="pendulum-control-panel">
          <div className="pendulum-panel-heading"><div><span className="panel-kicker">SETUP VARIABLES</span><h2>Adjust the pendulum</h2></div><Icon name="settings" size={18} /></div>
          <label className="pendulum-range-control"><span><b>Pendulum length</b><strong>{length.toFixed(2)} m</strong></span><input type="range" min={MIN_LENGTH} max={MAX_LENGTH} step="0.05" value={length} disabled={isRunning} onChange={(event) => changeLength(Number(event.target.value))} /><small>Pivot to centre of bob · {MIN_LENGTH.toFixed(1)}–{MAX_LENGTH.toFixed(1)} m</small></label>
          <label className="pendulum-range-control"><span><b>Release angle</b><strong>{releaseAngle}°</strong></span><input type="range" min={MIN_ANGLE} max={MAX_ANGLE} step="1" value={releaseAngle} disabled={isRunning} onChange={(event) => changeAngle(Number(event.target.value))} /><small>Small angle keeps the model close to simple harmonic motion.</small></label>
          <div className="period-equation"><span>IDEAL PERIOD · SMALL-ANGLE MODEL</span><b>T = 2π √(L / g)</b><p>L = {length.toFixed(2)} m · g = {GRAVITY} m/s² · Predicted T = {period.toFixed(3)} s</p><small>Move the length slider to change the period. Release angle changes swing width, not this model period.</small></div>
          <div className="setup-reminder"><Icon name="spark" size={15} /><span>Release the bob from rest. Changing length changes the period; changing angle mainly changes the swing amplitude.</span></div>
        </aside>
      </div>

      <section className="observation-panel" aria-labelledby="observations-title">
        <div className="pendulum-section-heading"><div><span className="panel-kicker">YOUR MEASUREMENTS</span><h2 id="observations-title">Observation table</h2><p>Enter the time you measure for each trial. Period is calculated from your values.</p></div><div className="observation-actions"><button className="pendulum-secondary-button" onClick={() => exportReadings(readings)} disabled={readings.length === 0}><Icon name="chart" size={15} /> Export CSV</button>{readings.length > 0 && <button className="pendulum-clear-button" onClick={() => setConfirmClearReadings(true)}><Icon name="x" size={14} /> Clear my record</button>}</div></div>
        {confirmClearReadings && <div className="clear-record-confirmation" role="alert"><div><b>Clear all recorded readings?</b><p>This removes every trial from the table and clears the graph. You can’t undo this.</p></div><div><button className="pendulum-secondary-button" onClick={() => setConfirmClearReadings(false)}>Keep readings</button><button className="pendulum-clear-button is-confirm" onClick={clearReadings}>Clear record</button></div></div>}
        <div className="recording-guide-grid"><article className="recording-howto"><span className="panel-kicker">HOW TO RECORD A READING</span><ol><li><b>Set the pendulum length</b> with the length slider. Measure from the pivot to the centre of the bob.</li><li><b>Start the simulation</b> and count complete back-and-forth swings.</li><li><b>Measure the total time</b> for those swings with the simulation timer.</li><li><b>Click Add row to table.</b> PhysLab stops the timer and copies the current length, complete swings and elapsed time into the row. You can edit these values.</li><li><b>Repeat at a different length</b> so you can compare the periods.</li></ol></article><aside className="recording-example"><span className="panel-kicker">EXAMPLE ONLY · NOT SAVED</span><h3>One example reading</h3><div className="recording-example-values"><span>Length <b>0.50 m</b></span><span>Swings <b>10</b></span><span>Total time <b>14.2 s</b></span></div><div className="recording-period-rule"><b>Period = total time ÷ number of complete swings.</b><p>PhysLab calculates it automatically when you enter your reading.</p><strong>14.2 s ÷ 10 = 1.42 s</strong></div></aside></div>
        <div className="add-reading-toolbar"><div><b>Add a reading to the table</b><span>{isRunning ? 'The timer is counting. Click below to stop it and save the elapsed seconds and completed swings.' : elapsedSeconds > 0 ? `Timer paused at ${elapsedSeconds.toFixed(2)} seconds and ${completedOscillations} complete swings. Add these values to a trial or reset for another run.` : 'Start the simulation timer, then click below after your timed swings. Elapsed seconds and completed swings will be copied into the new trial row.'}</span></div><button className="pendulum-primary-button" onClick={addReading}><Icon name={isRunning ? 'activity' : 'spark'} size={15} /> {isRunning ? 'Stop and add reading' : 'Add row to table'}</button></div>
        <div className="observation-table-wrap observation-desktop-table"><table className="observation-table"><thead><tr><th>Trial</th><th>Length (m)</th><th>Oscillations</th><th>Total time (s)</th><th>Period (s)</th><th><span className="visually-hidden">Actions</span></th></tr></thead><tbody>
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
        <div className="observation-mobile-list">{readings.length === 0 ? <p className="mobile-reading-empty">No readings yet. Add a reading after measuring the pendulum.</p> : readings.map((reading, index) => <MobileReadingCard key={reading.id} reading={reading} index={index} onUpdate={updateReading} onRemove={removeReading} />)}</div>
        <p className="period-calculation-note">Period = total measured time ÷ number of oscillations. Enter a positive time and a whole-number count greater than zero.</p>
      </section>

      <section className="results-panel" aria-labelledby="results-title">
        <div className="pendulum-section-heading"><div><span className="panel-kicker">MEASURED DATA ONLY</span><h2 id="results-title">Results and graph</h2><p>{validReadings.length} valid {validReadings.length === 1 ? 'reading' : 'readings'} from your observation table.</p></div></div>
        <div className="results-graph-card"><div className="graph-card-heading"><div><b>Period vs pendulum length</b><span>Each point comes from a valid table reading.</span></div><span>T (s) against L (m)</span></div><ObservationGraph readings={validReadings} /></div>
        <div className="pendulum-relationship"><span className="relationship-icon"><Icon name="chart" size={17} /></span><p><b>What to look for:</b> a longer pendulum has a longer period. For small release angles, T = 2π√(L/g), so period increases with the square root of length. Compare your measured points with this relationship.</p></div>
      </section>

      <PendulumAssessment
        key={validReadings.map((reading) => `${reading.id}-${reading.length}-${reading.period}`).join('|')}
        readings={validReadings.map((reading) => ({
          id: reading.id,
          trial: readings.findIndex((original) => original.id === reading.id) + 1,
          length: reading.numericLength,
          oscillations: Number(reading.oscillations),
          totalTime: Number(reading.totalTime),
          period: reading.period,
        }))}
        onReturnToTable={() => document.getElementById('observations-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
        onAssessmentSubmit={(score) => { setAssessmentComplete(true); updateStudentPendulumProgress(student, { assessmentScore: score, assessmentSubmittedAt: new Date().toISOString() }) }}
      />

      <footer className="pendulum-workspace-footer"><span>PHYSICS PRACTICAL · SIMPLE PENDULUM</span>{assessmentComplete ? <button className="pendulum-primary-button finish-practical-button" onClick={onFinish}><Icon name="check" size={15} /> Finish Practical</button> : <button className="pendulum-back-button" onClick={onBack}>Return to experiment details <Icon name="arrow" size={15} /></button>}</footer>
    </div>
  )
}
