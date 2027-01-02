'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Heart } from 'lucide-react'
import { validEntryId, type InterestProject } from '@/lib/interest-projects'
import { enregistrerInteret } from './interet'
import styles from './InteretAtelier.module.css'

type Etat = 'initial' | 'pret' | 'envoi' | 'confirme' | 'erreur'
const memoire = new Map<string, string>()
const confirme = 'oui'

function lire(cle: string) {
  try {
    return localStorage.getItem(cle) ?? memoire.get(cle)
  } catch {
    return memoire.get(cle)
  }
}

function garder(cle: string, valeur: string) {
  memoire.set(cle, valeur)
  try {
    localStorage.setItem(cle, valeur)
  } catch {
    // Navigation privée ou stockage saturé. Le geste reste mémorisé sur cette page.
  }
}

function preparer(cle: string) {
  // Un nouvel essai réutilise la même référence si la réponse du serveur s'est perdue.
  const courant = lire(cle)
  if (courant === confirme) return confirme
  const tentative = validEntryId(courant) ? courant : crypto.randomUUID()
  garder(cle, tentative)
  return tentative
}

async function signaler(cle: string, projet: InterestProject) {
  // Partager la référence entre onglets sans garder un verrou pendant l'appel réseau.
  let tentative: string
  try {
    tentative = navigator.locks ? await navigator.locks.request(cle, () => preparer(cle)) : preparer(cle)
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error
    tentative = preparer(cle)
  }
  if (tentative === confirme) return true
  if (!await enregistrerInteret(projet, tentative)) return false
  garder(cle, confirme)
  return true
}

export default function InteretAtelier({ projet }: { projet: InterestProject }) {
  const cle = 'studio.interet.' + projet
  const aide = useId()
  const [etat, afficher] = useState<Etat>('initial')
  const enCours = useRef(false)

  useEffect(() => {
    function actualiser() {
      if (lire(cle) === confirme) afficher('confirme')
    }
    afficher(lire(cle) === confirme ? 'confirme' : 'pret')
    window.addEventListener('storage', actualiser)
    window.addEventListener('pageshow', actualiser)
    return () => {
      window.removeEventListener('storage', actualiser)
      window.removeEventListener('pageshow', actualiser)
    }
  }, [cle])

  async function choisir() {
    if (enCours.current || etat === 'confirme') return
    enCours.current = true
    afficher('envoi')
    try {
      const ok = await signaler(cle, projet)
      afficher(ok || lire(cle) === confirme ? 'confirme' : 'erreur')
    } catch (error) {
      console.warn('[InteretAtelier.tsx > choisir] Confirmation indisponible', error instanceof Error ? error.name : typeof error)
      afficher(lire(cle) === confirme ? 'confirme' : 'erreur')
    } finally {
      enCours.current = false
    }
  }

  const fait = etat === 'confirme'
  return <div className={styles.interet}>
    <button className={styles.bouton} type="button" onClick={choisir} aria-describedby={aide}
      data-confirme={fait} disabled={etat === 'initial' || etat === 'envoi' || fait}>
      <Heart size={20} strokeWidth={1.7} aria-hidden="true" fill={fait ? 'currentColor' : 'none'} />
      {fait ? 'Merci !' : etat === 'envoi' ? 'Enregistrement…' : etat === 'erreur' ? 'Réessayer' :
        <span>À venir <span aria-hidden="true">·</span> Ça m’intéresse</span>}
    </button>
    <div id={aide} role={etat === 'erreur' ? 'alert' : 'status'} className={styles.aide}>
      {fait ? 'Votre intérêt est enregistré. Les réservations ouvriront plus tard.' :
        etat === 'erreur' ? 'Impossible de confirmer votre choix. Vous pouvez réessayer.' :
        'Un clic signale votre intérêt au Studio, sans réservation.'}
    </div>
    <noscript>Activez JavaScript pour signaler votre intérêt.</noscript>
  </div>
}
