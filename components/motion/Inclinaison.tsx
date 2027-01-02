'use client'

import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { mouvementsAutorises, suivreInclinaison } from './suivreInclinaison'
import styles from './Inclinaison.module.css'

type Options = { cibles?: string; reflet?: boolean; compact?: boolean }
type Etat = 'invisible' | 'proposer' | 'attendre' | 'actif' | 'refus'
type Capteur = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<PermissionState> }

// Le choix suit la navigation interne, sans stocker ni transmettre de mesures.
let choix: 'actif' | 'proposer' | 'refus' = 'proposer'

export default function Inclinaison({ cibles, reflet, compact }: Options) {
  const repere = useRef<HTMLDivElement>(null)
  const controle = useRef<ReturnType<typeof suivreInclinaison>>()
  const [etat, afficher] = useState<Etat>('invisible')

  useEffect(() => {
    const zone = repere.current?.closest<HTMLElement>('[data-relief]')
    if (!zone) return
    const media = matchMedia(mouvementsAutorises)
    const capteur = window.DeviceOrientationEvent as Capteur | undefined
    // Certains navigateurs tactiles déclarent zéro point de contact.
    const tactile = navigator.maxTouchPoints > 0 || matchMedia('(pointer: coarse)').matches
    const mobile = window.isSecureContext && tactile && capteur

    function synchroniser() {
      controle.current?.arreter()
      controle.current = undefined
      afficher('invisible')
      if (!media.matches || !zone) return
      controle.current = suivreInclinaison(zone, cibles, reflet)
      if (!mobile) return
      if (typeof mobile.requestPermission !== 'function') {
        controle.current.capteur(true)
      } else {
        if (choix !== 'refus') afficher(choix)
        if (choix === 'actif') controle.current.capteur(true)
      }
    }
    synchroniser()
    media.addEventListener('change', synchroniser)
    return () => {
      media.removeEventListener('change', synchroniser)
      controle.current?.arreter()
      controle.current = undefined
    }
  }, [cibles, reflet])

  async function basculer() {
    const courant = controle.current
    if (!courant || etat === 'attendre') return
    if (etat === 'actif') {
      courant.capteur(false)
      choix = 'proposer'
      afficher(choix)
      return
    }
    afficher('attendre')
    try {
      // Safari demande un geste explicite, avant toute opération asynchrone.
      const reponse = await (window.DeviceOrientationEvent as Capteur).requestPermission?.()
      if (controle.current !== courant) return
      choix = reponse === 'granted' ? 'actif' : 'refus'
      if (choix === 'actif') courant.capteur(true)
      afficher(choix)
    } catch (error) {
      if (controle.current !== courant) return
      console.warn('[Inclinaison.tsx > basculer] Capteur indisponible', error instanceof Error ? error.name : 'erreur')
      afficher('refus')
    }
  }

  const libelle = etat === 'actif' ? 'Désactiver l’inclinaison' : 'Activer l’inclinaison'
  return <div ref={repere} className={compact ? styles.compact : styles.commande} hidden={etat === 'invisible'}>
    {etat === 'refus'
      ? <span role="status" className={compact ? 'sr-only' : undefined}>L’effet reste visible au défilement.</span>
      : etat !== 'invisible' && <button type="button" onClick={basculer} aria-label={libelle} title={libelle}
        data-actif={etat === 'actif'} disabled={etat === 'attendre'}>
        <Sparkles aria-hidden="true" size={16} strokeWidth={1.7} />
        {!compact && libelle}
      </button>}
  </div>
}
