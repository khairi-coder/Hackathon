import type { StudentProfile } from './studentProfile'

export type SavedPendulumReading = {
  id: string
  length: string
  oscillations: string
  totalTime: string
}

export type StudentPendulumProgress = {
  equipmentPassed: boolean
  equipmentAttempts: number
  equipmentBestScore: number
  equipmentLatestScore: number | null
  assemblyCompleted: boolean
  readings: SavedPendulumReading[]
  assessmentScore: number | null
  assessmentSubmittedAt: string | null
  startedAt: string | null
  updatedAt: string | null
}

const PROGRESS_EVENT = 'physlab:student-progress'
const ANONYMOUS_STUDENT_KEY = 'physlab.anonymousStudentId'

const emptyProgress: StudentPendulumProgress = {
  equipmentPassed: false,
  equipmentAttempts: 0,
  equipmentBestScore: 0,
  equipmentLatestScore: null,
  assemblyCompleted: false,
  readings: [],
  assessmentScore: null,
  assessmentSubmittedAt: null,
  startedAt: null,
  updatedAt: null,
}

function studentIdentity(student: StudentProfile) {
  const name = student.name.trim().toLowerCase()
  const grade = student.grade.trim().toLowerCase()
  if (name || grade) return `${name}:${grade}`
  let anonymousId = window.localStorage.getItem(ANONYMOUS_STUDENT_KEY)
  if (!anonymousId) {
    anonymousId = window.crypto.randomUUID()
    window.localStorage.setItem(ANONYMOUS_STUDENT_KEY, anonymousId)
  }
  return `anonymous:${anonymousId}`
}

export function getStudentPendulumProgressKey(student: StudentProfile) {
  return `physlab.studentProgress.simplePendulum:${studentIdentity(student)}`
}

function isSavedReading(value: unknown): value is SavedPendulumReading {
  if (!value || typeof value !== 'object') return false
  const reading = value as Record<string, unknown>
  return typeof reading.id === 'string'
    && typeof reading.length === 'string'
    && typeof reading.oscillations === 'string'
    && typeof reading.totalTime === 'string'
}

export function readStudentPendulumProgress(student: StudentProfile): StudentPendulumProgress {
  try {
    const saved = window.localStorage.getItem(getStudentPendulumProgressKey(student))
    if (!saved) return { ...emptyProgress }
    const parsed: unknown = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object') return { ...emptyProgress }
    const value = parsed as Partial<StudentPendulumProgress>
    return {
      equipmentPassed: value.equipmentPassed === true,
      equipmentAttempts: typeof value.equipmentAttempts === 'number' ? value.equipmentAttempts : 0,
      equipmentBestScore: typeof value.equipmentBestScore === 'number' ? value.equipmentBestScore : 0,
      equipmentLatestScore: typeof value.equipmentLatestScore === 'number' ? value.equipmentLatestScore : null,
      assemblyCompleted: value.assemblyCompleted === true,
      readings: Array.isArray(value.readings) ? value.readings.filter(isSavedReading) : [],
      assessmentScore: typeof value.assessmentScore === 'number' ? value.assessmentScore : null,
      assessmentSubmittedAt: typeof value.assessmentSubmittedAt === 'string' ? value.assessmentSubmittedAt : null,
      startedAt: typeof value.startedAt === 'string' ? value.startedAt : null,
      updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : null,
    }
  } catch {
    return { ...emptyProgress }
  }
}

export function updateStudentPendulumProgress(student: StudentProfile, update: Partial<StudentPendulumProgress>) {
  const key = getStudentPendulumProgressKey(student)
  const current = readStudentPendulumProgress(student)
  const next = { ...current, ...update, updatedAt: new Date().toISOString() }
  window.localStorage.setItem(key, JSON.stringify(next))
  window.dispatchEvent(new CustomEvent(PROGRESS_EVENT, { detail: { key } }))
  return next
}

export function resetStudentSavedProgress(student: StudentProfile) {
  const progressKey = getStudentPendulumProgressKey(student)
  const equipmentKey = `physlab.simplePendulumEquipmentPassed:${student.name.trim().toLowerCase()}:${student.grade.trim().toLowerCase()}`
  window.localStorage.removeItem(progressKey)
  window.localStorage.removeItem(equipmentKey)
  if (!student.name.trim() && !student.grade.trim()) window.localStorage.removeItem(ANONYMOUS_STUDENT_KEY)
  window.dispatchEvent(new CustomEvent(PROGRESS_EVENT, { detail: { key: progressKey, reset: true } }))
}

export function subscribeToStudentProgress(onChange: () => void) {
  const handleCustomEvent = () => onChange()
  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key?.startsWith('physlab.studentProgress.simplePendulum:')) onChange()
  }
  window.addEventListener(PROGRESS_EVENT, handleCustomEvent)
  window.addEventListener('storage', handleStorageEvent)
  return () => {
    window.removeEventListener(PROGRESS_EVENT, handleCustomEvent)
    window.removeEventListener('storage', handleStorageEvent)
  }
}
