import type { IconName } from '../components/Icon'

export type Difficulty = 'Beginner' | 'Intermediate'
export type ExperimentStatus = 'In progress' | 'Completed' | 'Not started'

export type Experiment = {
  id: string
  name: string
  topic: string
  description: string
  learningObjectives: string[]
  theory: {
    summary: string
    keyConcepts: string[]
  }
  equipment: { name: string; purpose: string }[]
  instructions: string[]
  difficulty: Difficulty
  duration: string
  status: ExperimentStatus
  progress: number
  icon: IconName
  accent: 'blue' | 'cyan' | 'violet' | 'amber'
}

export type Activity = {
  id: string
  experimentId: string
  action: 'Completed' | 'Continued' | 'Started' | 'Opened'
  when: string
  detail: string
}

// Sample dashboard content lives here so a future API can replace one data source.
export const experiments: Experiment[] = [
  {
    id: 'simple-pendulum',
    name: 'Simple Pendulum',
    topic: 'Mechanics',
    description: 'Investigate how pendulum length changes its period by measuring repeated swings.',
    learningObjectives: ['Measure the time period of a pendulum.', 'Compare pendulum periods at different string lengths.', 'Use repeated readings to improve a measurement.'],
    theory: {
      summary: 'For small swings, a simple pendulum moves periodically. Its period depends mainly on its length and the local gravitational field.',
      keyConcepts: ['Time period: T = 2 pi sqrt(L/g)', 'One oscillation is one complete back-and-forth swing.', 'Keep the release angle small for the simple model.'],
    },
    equipment: [
      { name: 'Retort stand', purpose: 'Supports the pendulum setup and keeps the pivot in a fixed position.' },
      { name: 'Clamp', purpose: 'Holds the string securely at the top of the stand.' },
      { name: 'String', purpose: 'Suspends the bob and sets the pendulum length.' },
      { name: 'Pendulum bob', purpose: 'Provides the mass that swings during each oscillation.' },
      { name: 'Metre rule', purpose: 'Measures the pendulum length from the pivot to the centre of the bob.' },
      { name: 'Stopwatch', purpose: 'Measures the time for a set number of oscillations.' },
    ],
    instructions: ['Set the length L to 0.50 m, measuring from the pivot to the centre of the bob; this is the length used in the formula.', 'Pull the bob to a small angle and release it without pushing so the small-angle model applies.', 'Time 10 complete oscillations, starting and stopping as the bob passes the same point in the same direction.', 'Repeat the timing at this length, then change only the length and repeat for two more settings.', 'Divide each total time by its oscillation count to find the period, then compare measured periods with the model.'],
    difficulty: 'Beginner',
    duration: '12 min',
    status: 'In progress',
    progress: 65,
    icon: 'target',
    accent: 'blue',
  },
  {
    id: 'ohms-law',
    name: 'Ohm’s Law',
    topic: 'Electricity',
    description: 'Measure current and voltage in a simple circuit to test the relationship between them.',
    learningObjectives: ['Measure voltage and current in a circuit.', 'Calculate resistance from experimental readings.', 'Describe the pattern between voltage and current.'],
    theory: {
      summary: 'Ohm’s law describes the relationship between voltage, current, and resistance for an ohmic conductor when its physical conditions stay steady.',
      keyConcepts: ['Ohm’s law: V = I R', 'Resistance is measured in ohms (ohm symbol).', 'A straight voltage-current graph indicates constant resistance.'],
    },
    equipment: [
      { name: 'Low-voltage DC supply', purpose: 'Provides a controlled potential difference to the circuit.' },
      { name: 'Resistor', purpose: 'Provides the component whose resistance is being investigated.' },
      { name: 'Ammeter', purpose: 'Measures the current flowing through the circuit.' },
      { name: 'Voltmeter', purpose: 'Measures the potential difference across the resistor.' },
      { name: 'Connecting leads', purpose: 'Join the circuit components so current can flow.' },
    ],
    instructions: ['Connect the resistor and ammeter in series with the supply.', 'Connect the voltmeter across the resistor.', 'Set a low supply voltage and record voltage and current.', 'Increase the voltage in small steps, recording each pair of readings.', 'Calculate resistance for each reading and compare the values.'],
    difficulty: 'Beginner',
    duration: '15 min',
    status: 'Completed',
    progress: 100,
    icon: 'spark',
    accent: 'violet',
  },
  {
    id: 'hookes-law',
    name: 'Hooke’s Law',
    topic: 'Mechanics',
    description: 'Add loads to a spring and observe how extension relates to applied force.',
    learningObjectives: ['Measure the extension of a spring under load.', 'Relate applied force to extension.', 'Estimate the spring constant from measurements.'],
    theory: {
      summary: 'Within its elastic limit, a spring’s extension is proportional to the applied force. The proportionality constant is the spring constant.',
      keyConcepts: ['Hooke’s law: F = k x', 'Extension is the change from the spring’s unloaded length.', 'The spring returns to its original length while it stays within its elastic limit.'],
    },
    equipment: [
      { name: 'Spring stand', purpose: 'Supports the spring while loads are added.' },
      { name: 'Spring', purpose: 'The elastic object whose extension is measured.' },
      { name: 'Mass set', purpose: 'Applies known forces to the spring.' },
      { name: 'Ruler', purpose: 'Measures the spring length and its extension.' },
    ],
    instructions: ['Record the spring’s unloaded length.', 'Add the first small load and wait for the spring to settle.', 'Measure and record the new length.', 'Repeat with increasing loads, staying within the elastic limit.', 'Calculate extension and compare it with the applied force.'],
    difficulty: 'Beginner',
    duration: '12 min',
    status: 'Not started',
    progress: 0,
    icon: 'activity',
    accent: 'cyan',
  },
  {
    id: 'motion-acceleration',
    name: 'Motion and Acceleration',
    topic: 'Mechanics',
    description: 'Compare distance and time to see how an object’s motion changes as it accelerates.',
    learningObjectives: ['Read position and time measurements.', 'Calculate average velocity over an interval.', 'Explain acceleration as a change in velocity over time.'],
    theory: {
      summary: 'Acceleration describes how quickly velocity changes. Position and time measurements can be used to work out an object’s motion.',
      keyConcepts: ['Average velocity = change in position / elapsed time.', 'Acceleration = change in velocity / elapsed time.', 'The gradient of a velocity-time graph represents acceleration.'],
    },
    equipment: [
      { name: 'Low-friction track', purpose: 'Provides a path for the cart with reduced friction.' },
      { name: 'Dynamics cart', purpose: 'The moving object whose motion is measured.' },
      { name: 'Motion sensor', purpose: 'Records the cart position over time.' },
      { name: 'Timer', purpose: 'Provides the time intervals for motion measurements.' },
    ],
    instructions: ['Place the cart at the marked starting position.', 'Release it from rest without an extra push.', 'Record its position at regular time intervals.', 'Repeat the run and compare the readings.', 'Use the data to describe how the cart’s velocity changes.'],
    difficulty: 'Intermediate',
    duration: '15 min',
    status: 'Not started',
    progress: 0,
    icon: 'chart',
    accent: 'blue',
  },
  {
    id: 'refraction-light',
    name: 'Refraction of Light',
    topic: 'Waves & optics',
    description: 'Trace a light ray across a boundary and observe how its direction changes.',
    learningObjectives: ['Identify the incident ray and refracted ray.', 'Measure angles from the normal to a surface.', 'Describe how a material affects the direction of light.'],
    theory: {
      summary: 'Refraction occurs when light changes speed as it enters a different material. The change in speed can change the ray’s direction.',
      keyConcepts: ['Measure angles from the normal, a line perpendicular to the boundary.', 'Snell’s law: n1 sin(theta1) = n2 sin(theta2).', 'Light bends toward the normal when it enters a slower optical medium.'],
    },
    equipment: [
      { name: 'Ray box', purpose: 'Produces a narrow light ray that is easy to trace.' },
      { name: 'Transparent block', purpose: 'Changes the light ray’s speed and direction.' },
      { name: 'Angle guide', purpose: 'Measures the incident and refracted angles.' },
      { name: 'Ruler', purpose: 'Helps draw and mark the ray path.' },
    ],
    instructions: ['Place the transparent block on the angle guide.', 'Aim a narrow ray at the block boundary.', 'Measure the angle of incidence from the normal.', 'Trace and measure the refracted ray inside the block.', 'Repeat for several incident angles and compare the results.'],
    difficulty: 'Beginner',
    duration: '10 min',
    status: 'Not started',
    progress: 0,
    icon: 'spark',
    accent: 'violet',
  },
]

export const recentActivities: Activity[] = [
  {
    id: 'activity-1',
    experimentId: 'simple-pendulum',
    action: 'Continued',
    when: 'Today · 10:42 AM',
    detail: 'You’re 65% through this practical.',
  },
  {
    id: 'activity-2',
    experimentId: 'ohms-law',
    action: 'Completed',
    when: 'Yesterday · 4:18 PM',
    detail: 'Your final resistance calculation is saved.',
  },
  {
    id: 'activity-3',
    experimentId: 'hookes-law',
    action: 'Opened',
    when: 'Monday · 1:06 PM',
    detail: 'A new practical is ready when you are.',
  },
]

export const learningProgress = [
  { topic: 'Mechanics', value: 72, color: 'blue' },
  { topic: 'Electricity', value: 48, color: 'violet' },
  { topic: 'Waves & optics', value: 26, color: 'cyan' },
]
