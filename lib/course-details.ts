export const descriptionLimit = 2000
export const materialsLimit = 1000

export type CourseDetails = {
  description?: string
  materials?: string
}

function validText(value: unknown, limit: number) {
  return value === undefined || (typeof value === 'string' && value.length <= 2 * limit && Array.from(value).length <= limit &&
    !/[\x00-\x09\x0b-\x1f\x7f-\x9f]/.test(value))
}

export function validCourseDetails(row: CourseDetails) {
  return validText(row.description, descriptionLimit) && validText(row.materials, materialsLimit)
}

export function readCourseDetails(data: FormData): CourseDetails | null {
  const details: CourseDetails = {}
  for (const name of ['description', 'materials'] as const) {
    const values = data.getAll(name)
    // Un ancien formulaire omet la rubrique. Seule une chaîne vide peut l’effacer.
    if (!values.length) continue
    if (values.length !== 1 || typeof values[0] !== 'string') return null
    const text = values[0].replace(/\r\n?/g, '\n')
    if (!validText(text, name === 'description' ? descriptionLimit : materialsLimit)) return null
    details[name] = text.trim()
  }
  return details
}
