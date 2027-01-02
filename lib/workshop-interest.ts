import 'server-only'
import { studioScope } from './studio-scope'
import { studioClient } from './studio-supabase'
import { interestProjects, isInterestProject, type InterestProject } from './interest-projects'

export async function readInterestTotals(token: string): Promise<Record<InterestProject, number>> {
  const { data, error } = await studioClient(token)
    .rpc('studio_interest_totals', { p_scope: studioScope() })
    .abortSignal(AbortSignal.timeout(8000))
  if (error || !Array.isArray(data)) {
    console.error('[workshop-interest.ts > readInterestTotals] Lecture impossible', error?.code || 'format')
    throw new Error('Statistiques indisponibles.')
  }

  const totals = Object.fromEntries(Object.keys(interestProjects).map(project => [project, 0])) as Record<InterestProject, number>
  for (const row of data) {
    const project: unknown = row?.project
    if (!isInterestProject(project) || !Number.isSafeInteger(row.total) || row.total < 1 || totals[project]) {
      throw new Error('Statistiques incohérentes.')
    }
    totals[project] = row.total
  }
  return totals
}
