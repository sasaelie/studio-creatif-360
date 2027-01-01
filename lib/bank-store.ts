import 'server-only'
import { site } from '@/data/site'
import { studioScope } from './studio-scope'
import { studioClient, studioConfigured } from './studio-supabase'
import { validateBank, type BankDetails } from './bank-values'
import { validRequest } from './ticket'

// Transition pour les ateliers déjà configurés avant l’ajout de l’éditeur.
// Une lecture refusée ou interrompue ne doit jamais rétablir un ancien compte.
function legacyBank() {
  const iban = process.env.STUDIO_BANK_IBAN
  return iban ? validateBank({ beneficiary: site.legalName, iban }) : null
}

function readDetails(value: BankDetails) {
  if (value?.iban === null && value.beneficiary === null) return legacyBank()
  const details = validateBank(value)
  if (!details) throw new Error('Coordonnées bancaires invalides.')
  return details
}

export async function readBankRecord(token: string) {
  const { data, error } = await studioClient(token).rpc('studio_admin_bank', { p_scope: studioScope() })
  if (error || !validRequest(data?.revision)) {
    console.error('[bank-store.ts > readBankRecord] Fiche inaccessible, code reçu', error?.code ?? 'révision absente')
    throw new Error('Lecture du compte impossible.')
  }
  const details = readDetails(data)
  return { details, revision: data.revision as string, legacy: data.iban === null && Boolean(details) }
}

export async function saveBankRecord(token: string, values: BankDetails, revision: string) {
  const details = validateBank(values)
  if (!details || !validRequest(revision)) throw new Error('Compte ou révision invalide.')
  const { data, error } = await studioClient(token).rpc('studio_save_bank', {
    p_scope: studioScope(), p_iban: details.iban, p_beneficiary: details.beneficiary, p_revision: revision,
  })
  if (error || typeof data !== 'boolean') {
    console.error('[bank-store.ts > saveBankRecord] Écriture non confirmée, code reçu', error?.code ?? typeof data)
    throw new Error('Écriture du compte impossible.')
  }
  return data ? 'saved' : 'conflict'
}

// Le calendrier ne reçoit que la disponibilité du mode de paiement.
export async function bankEnabled() {
  if (!studioConfigured()) return false
  try {
    const { data, error } = await studioClient().rpc('studio_bank_enabled', { p_scope: studioScope() })
    if (error || typeof data !== 'boolean') {
      console.error('[bank-store.ts > bankEnabled] État indisponible, code reçu', error?.code ?? typeof data)
      return false
    }
    return data || Boolean(legacyBank())
  } catch (error) {
    console.error('[bank-store.ts > bankEnabled] Service indisponible, type reçu', error instanceof Error ? error.name : typeof error)
    return false
  }
}

export async function participantBank(workshop: string | null, request: string | null) {
  if (!studioConfigured()) return null
  try {
    const { data, error } = await studioClient().rpc('studio_bank_details', {
      p_scope: studioScope(), p_workshop: workshop, p_request: request,
    })
    if (error) {
      console.error('[bank-store.ts > participantBank] Lecture indisponible, code reçu', error.code)
      return null
    }
    return data === null ? null : readDetails(data)
  } catch (error) {
    console.error('[bank-store.ts > participantBank] Service indisponible, type reçu', error instanceof Error ? error.name : typeof error)
    return null
  }
}
