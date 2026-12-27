import { useState } from 'react'
import { Icon } from './Icon'
import './PendulumAssessment.css'

export type PendulumAssessmentReading = {
  id: string
  trial: number
  length: number
  oscillations: number
  totalTime: number
  period: number
}

type PlotPoint = { readingId: string; length: number; periodSquared: number }

const graphWidth = 440
const graphHeight = 260
const graphLeft = 57
const graphRight = 418
const graphTop = 22
const graphBottom = 208

function tolerance(value: number) {
  return Math.max(0.02, Math.abs(value) * 0.02)
}

function isClose(answer: number, expected: number) {
  return Number.isFinite(answer) && Math.abs(answer - expected) <= tolerance(expected)
}

function PendulumGraphTask({ readings, studentPoints, submitted, plotAnswers, onAnswerChange, onPlot, onRemovePoint }: {
  readings: PendulumAssessmentReading[]
  studentPoints: PlotPoint[]
  submitted: boolean
  plotAnswers: Record<string, string>
  onAnswerChange: (readingId: string, value: string) => void
  onPlot: (reading: PendulumAssessmentReading) => void
  onRemovePoint: (readingId: string) => void
}) {
  const xMaximum = Math.max(0.3, ...readings.map((reading) => reading.length)) * 1.12
  const yMaximum = Math.max(0.5, ...readings.map((reading) => reading.period ** 2)) * 1.12
  const expectedPoints = readings.map((reading) => ({ length: reading.length, periodSquared: reading.period ** 2, trial: reading.trial }))
  const getX = (length: number) => graphLeft + (length / xMaximum) * (graphRight - graphLeft)
  const getY = (periodSquared: number) => graphBottom - (periodSquared / yMaximum) * (graphBottom - graphTop)

  return <div className="assessment-graph-wrap">
    <p className="assessment-graph-instruction">For each trial, calculate T squared by multiplying its period by itself. Enter that answer and choose “Plot this point”. PhysLab places it using the trial’s length. Length goes along the bottom; T squared goes up the side.</p>
    <svg className="assessment-plot" viewBox={`0 0 ${graphWidth} ${graphHeight}`} role="img" aria-label="Graph of period squared against pendulum length. Points are placed using the trial controls below.">
      {Array.from({ length: 5 }, (_, index) => {
        const y = graphTop + (index / 4) * (graphBottom - graphTop)
        const value = yMaximum * (1 - index / 4)
        return <g key={`y${index}`}><path d={`M${graphLeft} ${y}H${graphRight}`} className="assessment-grid-line" /><text x={graphLeft - 8} y={y + 3} textAnchor="end" className="assessment-axis-tick">{value.toFixed(1)}</text></g>
      })}
      {Array.from({ length: 5 }, (_, index) => {
        const x = graphLeft + (index / 4) * (graphRight - graphLeft)
        const value = xMaximum * (index / 4)
        return <g key={`x${index}`}><path d={`M${x} ${graphTop}V${graphBottom}`} className="assessment-grid-line vertical" /><text x={x} y={graphBottom + 17} textAnchor="middle" className="assessment-axis-tick">{value.toFixed(2)}</text></g>
      })}
      <path d={`M${graphLeft} ${graphTop}V${graphBottom}H${graphRight}`} className="assessment-axis" />
      {studentPoints.map((point) => <g key={point.readingId}><circle cx={getX(point.length)} cy={getY(point.periodSquared)} r="5" className="assessment-student-point" /><title>{`Your point: ${point.length.toFixed(2)} metres, ${point.periodSquared.toFixed(2)} seconds squared`}</title></g>)}
      {submitted && expectedPoints.map((point) => <g key={`answer-${point.trial}`}><circle cx={getX(point.length)} cy={getY(point.periodSquared)} r="8" className="assessment-correct-point" /><title>{`Trial ${point.trial}: ${point.length.toFixed(2)} metres, ${point.periodSquared.toFixed(3)} seconds squared`}</title></g>)}
      <text x={(graphLeft + graphRight) / 2} y="251" textAnchor="middle" className="assessment-axis-label">Pendulum length, L (m)</text>
      <text x="15" y={(graphTop + graphBottom) / 2} textAnchor="middle" transform={`rotate(-90 15 ${(graphTop + graphBottom) / 2})`} className="assessment-axis-label">Period squared, T² (s²)</text>
    </svg>
    <div className="assessment-plot-count">Points placed: {studentPoints.length} of {readings.length}</div>
    <div className="assessment-plot-entry-list">{readings.map((reading) => {
      const plotted = studentPoints.find((point) => point.readingId === reading.id)
      return <div className="assessment-plot-entry" key={reading.id}>
        <div><b>Trial {reading.trial}</b><span>Length {reading.length.toFixed(2)} m · Period {reading.period.toFixed(3)} s</span></div>
        <label>T² (s²)<input type="number" min="0" step="0.01" value={plotAnswers[reading.id] ?? ''} disabled={submitted || Boolean(plotted)} onChange={(event) => onAnswerChange(reading.id, event.target.value)} placeholder="Period × period" /></label>
        {plotted ? <button type="button" className="pendulum-secondary-button" disabled={submitted} onClick={() => onRemovePoint(reading.id)}>Remove point</button> : <button type="button" className="pendulum-primary-button" disabled={submitted || !Number.isFinite(Number(plotAnswers[reading.id])) || Number(plotAnswers[reading.id]) <= 0} onClick={() => onPlot(reading)}>Plot this point</button>}
      </div>
    })}</div>
  </div>
}

export default function PendulumAssessment({ readings, onReturnToTable, onAssessmentSubmit }: {
  readings: PendulumAssessmentReading[]
  onReturnToTable: () => void
  onAssessmentSubmit: (score: number) => void
}) {
  const [started, setStarted] = useState(false)
  const [selectedReadingId, setSelectedReadingId] = useState(readings[0]?.id ?? '')
  const [periodAnswer, setPeriodAnswer] = useState('')
  const [studentPoints, setStudentPoints] = useState<PlotPoint[]>([])
  const [plotAnswers, setPlotAnswers] = useState<Record<string, string>>({})
  const [trendAnswer, setTrendAnswer] = useState('')
  const [shortPeriodAnswer, setShortPeriodAnswer] = useState('')
  const [longPeriodAnswer, setLongPeriodAnswer] = useState('')
  const [explanation, setExplanation] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const uniqueLengths = new Set(readings.map((reading) => reading.length.toFixed(4))).size
  const canStart = readings.length >= 2 && uniqueLengths >= 2
  const selectedReading = readings.find((reading) => reading.id === selectedReadingId) ?? readings[0]
  const byLength = [...readings].sort((a, b) => a.length - b.length)
  const shortest = byLength[0]
  const longest = byLength[byLength.length - 1]
  const observedDifference = longest && shortest ? longest.period - shortest.period : 0
  const trendTolerance = shortest ? tolerance(shortest.period) + tolerance(longest.period) : 0.04
  const expectedTrend = observedDifference > trendTolerance ? 'increases' : observedDifference < -trendTolerance ? 'decreases' : 'stays similar'

  const expectedPlotMatches = () => {
    const yMaximum = Math.max(0.5, ...readings.map((reading) => reading.period ** 2)) * 1.12
    let matches = 0
    for (const reading of readings) {
      const expectedPeriodSquared = reading.period ** 2
      const point = studentPoints.find((candidate) => candidate.readingId === reading.id)
      if (point && Math.abs(point.periodSquared - expectedPeriodSquared) <= yMaximum * 0.055) {
        matches += 1
      }
    }
    return matches
  }

  const correctPeriod = selectedReading ? isClose(Number(periodAnswer), selectedReading.period) : false
  const correctShortPeriod = shortest ? isClose(Number(shortPeriodAnswer), shortest.period) : false
  const correctLongPeriod = longest ? isClose(Number(longPeriodAnswer), longest.period) : false
  const correctTrend = trendAnswer === expectedTrend
  const explanationNumbers = (explanation.match(/\d+(?:\.\d+)?/g) ?? []).map(Number)
  const mentionsShortReading = shortest && explanationNumbers.some((value) => isClose(value, shortest.length) || isClose(value, shortest.period))
  const mentionsLongReading = longest && explanationNumbers.some((value) => isClose(value, longest.length) || isClose(value, longest.period))
  const explainsDirection = expectedTrend === 'increases'
    ? /increase|longer|rise|greater/i.test(explanation)
    : expectedTrend === 'decreases'
      ? /decrease|shorter|fall|less/i.test(explanation)
      : /similar|same|little change|steady/i.test(explanation)
  const explanationComplete = explanation.trim().length >= 25 && Boolean(mentionsShortReading) && Boolean(mentionsLongReading) && explainsDirection
  const graphMatches = expectedPlotMatches()
  const taskThreeScore = Number(correctTrend) + Number(correctShortPeriod) + Number(correctLongPeriod) + Number(explanationComplete)
  const totalPoints = 1 + readings.length + 4
  const earnedPoints = Number(correctPeriod) + graphMatches + taskThreeScore
  const score = Math.round((earnedPoints / totalPoints) * 100)
  const canSubmit = Number(periodAnswer) > 0 && studentPoints.length === readings.length && Boolean(trendAnswer)
    && Number(shortPeriodAnswer) > 0 && Number(longPeriodAnswer) > 0 && explanation.trim().length >= 25

  const beginAssessment = () => {
    if (!canStart) return
    setSelectedReadingId(readings[0].id)
    setStarted(true)
  }

  const retryAssessment = () => {
    setPeriodAnswer('')
    setStudentPoints([])
    setPlotAnswers({})
    setTrendAnswer('')
    setShortPeriodAnswer('')
    setLongPeriodAnswer('')
    setExplanation('')
    setSubmitted(false)
    setStarted(true)
  }

  return <section className="pendulum-assessment" aria-labelledby="assessment-title">
    <div className="assessment-heading"><div><span className="panel-kicker">POST-EXPERIMENT CHECK</span><h2 id="assessment-title">Test Your Understanding</h2><p>Use your own observation table to calculate, plot, and explain what you found.</p></div>{submitted && <span className="assessment-score-badge">SCORE <b>{score}%</b></span>}</div>
    {!canStart && <div className="assessment-insufficient"><Icon name="target" size={20} /><div><b>Record at least two valid readings at different lengths first.</b><p>A valid reading needs a length, a positive stopwatch time, and a whole-number count of oscillations. Then the assessment can use your actual data.</p><button className="pendulum-secondary-button" onClick={onReturnToTable}>Go to observation table <Icon name="arrow" size={14} /></button></div></div>}
    {canStart && !started && <div className="assessment-start-card"><p>You have {readings.length} valid readings at {uniqueLengths} different lengths. The questions below will use those readings.</p><button className="pendulum-primary-button" onClick={beginAssessment}>Finish experiment and start test <Icon name="arrow" size={15} /></button></div>}
    {canStart && started && <>
      <div className="assessment-task"><div className="assessment-task-heading"><span>01</span><div><h3>Calculate one period</h3><p>Use one of your recorded trials. Period = total time divided by number of oscillations.</p></div></div>
        <label className="assessment-field">Choose a recorded trial<select value={selectedReading?.id ?? ''} disabled={submitted} onChange={(event) => { setSelectedReadingId(event.target.value); setPeriodAnswer('') }}>{readings.map((reading) => <option key={reading.id} value={reading.id}>Trial {reading.trial}: L = {reading.length.toFixed(2)} m</option>)}</select></label>
        {selectedReading && <p className="assessment-given-data">Your reading: {selectedReading.totalTime.toFixed(2)} s for {selectedReading.oscillations} oscillations.</p>}
        <label className="assessment-field">Your period answer (seconds)<input type="number" min="0" step="0.01" value={periodAnswer} disabled={submitted} onChange={(event) => setPeriodAnswer(event.target.value)} placeholder="Enter your calculated period" /></label>
      </div>
      <div className="assessment-task"><div className="assessment-task-heading"><span>02</span><div><h3>Plot T² against length</h3><p>Plot one point for every valid reading. T² means period multiplied by itself.</p></div></div>
        <PendulumGraphTask readings={readings} studentPoints={studentPoints} submitted={submitted} plotAnswers={plotAnswers} onAnswerChange={(readingId, value) => setPlotAnswers((current) => ({ ...current, [readingId]: value }))} onPlot={(reading) => { const value = Number(plotAnswers[reading.id]); if (Number.isFinite(value) && value > 0) setStudentPoints((current) => [...current.filter((point) => point.readingId !== reading.id), { readingId: reading.id, length: reading.length, periodSquared: value }]) }} onRemovePoint={(readingId) => setStudentPoints((current) => current.filter((point) => point.readingId !== readingId))} />
      </div>
      <div className="assessment-task"><div className="assessment-task-heading"><span>03</span><div><h3>Explain your evidence</h3><p>Compare the shortest and longest pendulum in your table, then explain the pattern you see.</p></div></div>
        {shortest && longest && <div className="assessment-comparison"><p><b>Shortest:</b> Trial {shortest.trial}, {shortest.length.toFixed(2)} m, total time {shortest.totalTime.toFixed(2)} s for {shortest.oscillations} swings.</p><p><b>Longest:</b> Trial {longest.trial}, {longest.length.toFixed(2)} m, total time {longest.totalTime.toFixed(2)} s for {longest.oscillations} swings.</p></div>}
        <label className="assessment-field">As length increases, the period in my readings...<select value={trendAnswer} disabled={submitted} onChange={(event) => setTrendAnswer(event.target.value)}><option value="">Choose a relationship</option><option value="increases">increases</option><option value="decreases">decreases</option><option value="stays similar">stays about the same</option></select></label>
        <div className="assessment-period-pair"><label className="assessment-field">Shortest trial period (s)<input type="number" min="0" step="0.01" value={shortPeriodAnswer} disabled={submitted} onChange={(event) => setShortPeriodAnswer(event.target.value)} /></label><label className="assessment-field">Longest trial period (s)<input type="number" min="0" step="0.01" value={longPeriodAnswer} disabled={submitted} onChange={(event) => setLongPeriodAnswer(event.target.value)} /></label></div>
        <label className="assessment-field">Explain the relationship using at least two readings<textarea rows={3} value={explanation} disabled={submitted} onChange={(event) => setExplanation(event.target.value)} placeholder="For example: At 0.40 m the period was 1.27 s, while at 1.20 m it was 2.20 s. This suggests..." /></label>
      </div>
      {!submitted && <button className="pendulum-primary-button assessment-submit" disabled={!canSubmit} onClick={() => { setSubmitted(true); onAssessmentSubmit(score) }}>Submit assessment <Icon name="check" size={15} /></button>}
      {submitted && <div className="assessment-feedback" role="status"><div className="assessment-feedback-top"><Icon name={score >= 70 ? 'check' : 'activity'} size={20} /><div><b>{score >= 70 ? 'Assessment submitted' : 'Keep practicing and try again'}</b><span>You earned {earnedPoints} of {totalPoints} points.</span></div><strong>{score}%</strong></div>
        <div className="assessment-worked-solutions"><h3>Worked answers from your readings</h3><article><b>1. Period calculation</b><p>{selectedReading?.totalTime.toFixed(2)} s / {selectedReading?.oscillations} swings = <strong>{selectedReading?.period.toFixed(3)} s</strong>. Your answer {correctPeriod ? 'is within the accepted tolerance.' : `was outside the accepted tolerance of ${tolerance(selectedReading?.period ?? 0).toFixed(2)} s.`}</p></article>
          <article><b>2. T² plot points</b><p>{graphMatches} of {readings.length} points were placed close to the correct coordinates. Correct points use L on the horizontal axis and T² on the vertical axis.</p><ul>{readings.map((reading) => <li key={reading.id}>Trial {reading.trial}: {reading.length.toFixed(2)} m, period {reading.period.toFixed(3)} s, T² = {(reading.period ** 2).toFixed(3)} s².</li>)}</ul></article>
          <article><b>3. Relationship and evidence</b><p>From your shortest to longest reading, the measured period {expectedTrend}. Trial {shortest?.trial} is {shortest?.length.toFixed(2)} m with a period of {shortest?.period.toFixed(3)} s; Trial {longest?.trial} is {longest?.length.toFixed(2)} m with a period of {longest?.period.toFixed(3)} s.</p><p>{correctTrend && correctShortPeriod && correctLongPeriod && explanationComplete ? 'Your selected trend, periods, and written evidence match the recorded readings.' : 'Check that your trend, both period values, and written explanation all refer to these two readings.'}</p></article>
        </div><button className="pendulum-secondary-button assessment-retry" onClick={retryAssessment}>Retry assessment</button></div>}
    </>}
  </section>
}
