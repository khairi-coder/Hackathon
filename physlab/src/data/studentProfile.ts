export type StudentProfile = {
  name: string
  grade: string
}

export const STUDENT_PROFILE_STORAGE_KEY = 'physlab.studentProfile'

export function getStudentProfile(): StudentProfile | null {
  try {
    const savedProfile = window.localStorage.getItem(STUDENT_PROFILE_STORAGE_KEY)
    if (!savedProfile) return null
    const profile: unknown = JSON.parse(savedProfile)
    if (typeof profile !== 'object' || profile === null) return null
    const value = profile as Record<string, unknown>
    if (typeof value.name !== 'string' || typeof value.grade !== 'string') return null
    return { name: value.name, grade: value.grade }
  } catch {
    return null
  }
}
