'use client'

import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import { mouvementsAutorises, suivreInclinaison } from './suivreInclinaison'
import styles from './Inclinaison.module.css'

type Options = { cibles?: string; reflet?: boolean; compact?: boolean }
type Etat = 'invisible' | 'proposer' | 'attendre' | 'refus'
type Capteur = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<PermissionState> }

const libelle = 'Activer l’inclinaison'
const cleRefus = 'studio.inclinaison.refus'
let choix: 'granted' | 'denied' | undefined

function refusDansCetOnglet() {
  try {
    return choix === 'denied' || sessionStorage.getItem(cleRefus) === '1'
  } catch {
    return choix === 'denied'
  }
}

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
    let delai: number | undefined

    function arreter() {
      window.clearTimeout(delai)
      controle.current?.arreter()
      controle.current = undefined
    }

    function synchroniser() {
      arreter()
      afficher('invisible')
      if (!media.matches || !zone) return
      controle.current = suivreInclinaison(zone, cibles, reflet)
      if (!mobile || refusDansCetOnglet()) return
      // Une méthode de permission peut exister même quand les mesures arrivent déjà.
      if (typeof mobile.requestPermission === 'function' && !choix) {
        delai = window.setTimeout(() => afficher('proposer'), 1200)
      }
      controle.current.capteur(() => {
        window.clearTimeout(delai)
        afficher('invisible')
      })
    }
    synchroniser()
    media.addEventListener('change', synchroniser)
    return () => {
      media.removeEventListener('change', synchroniser)
      arreter()
    }
  }, [cibles, reflet])

  async function autoriser() {
    const courant = controle.current
    if (!courant || etat !== 'proposer') return
    afficher('attendre')
    try {
      // Safari demande un geste explicite, avant toute opération asynchrone.
      const reponse = await (window.DeviceOrientationEvent as Capteur).requestPermission?.()
      if (controle.current !== courant) return
      if (reponse === 'granted') {
        choix = 'granted'
        courant.capteur()
        afficher('invisible')
      } else {
        choix = 'denied'
        courant.suspendreCapteur()
        try { sessionStorage.setItem(cleRefus, '1') } catch { /* Le refus reste en mémoire. */ }
        afficher('refus')
      }
    } catch (error) {
      if (controle.current !== courant) return
      console.warn('[Inclinaison.tsx > autoriser] Capteur indisponible', error instanceof Error ? error.name : 'erreur')
      afficher('refus')
    }
  }

  return <div ref={repere} className={compact ? styles.compact : styles.commande} hidden={etat === 'invisible'}>
    {etat === 'refus'
      ? <span role="status" className={compact ? 'sr-only' : undefined}>L’effet reste visible au défilement.</span>
      : etat !== 'invisible' && <button type="button" onClick={autoriser} aria-label={libelle} title={libelle}
        disabled={etat === 'attendre'}>
        <Sparkles aria-hidden="true" size={16} strokeWidth={1.7} />
        {!compact && libelle}
      </button>}
  </div>
}
