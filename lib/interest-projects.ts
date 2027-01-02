export const interestProjects = {
  anniversaire: 'Anniversaire entre amis',
  kimono: 'Veste kimono',
  training: 'Training large stylisé',
  djellaba: 'Djellaba',
} as const

export type InterestProject = keyof typeof interestProjects

export function isInterestProject(value: unknown): value is InterestProject {
  return typeof value === 'string' && Object.hasOwn(interestProjects, value)
}

export function validEntryId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(value)
}
