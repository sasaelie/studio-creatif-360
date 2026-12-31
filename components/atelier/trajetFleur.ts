import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { reperesFleur, type Repere } from './reperesFleur'

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin)

function courbe(a: Repere, b: Repere) {
  const inflexion = (b.y - a.y) * .44
  return `M${a.x},${a.y} C${a.x},${a.y + inflexion} ${b.x},${b.y - inflexion} ${b.x},${b.y}`
}

function animer(accueil: HTMLElement, fleur: HTMLElement, points: Repere[]) {
  const [depart] = points
  const arrivee = points[points.length - 1]
  const motif = fleur.querySelector('svg')
  if (!motif) throw new Error('Dessin de la fleur absent')
  gsap.set(fleur, {
    xPercent: -50, yPercent: -50, x: depart.x, y: depart.y, scale: depart.echelle,
    '--envol': depart.profondeur,
  })
  const fil = gsap.timeline({ paused: true, defaults: { ease: 'none' } })
  // Emprunter du temps aux segments voisins sans décaler le reste du récit.
  const durees = points.slice(1).map((p, i) => Math.max(1, p.y - points[i].y))
  durees.forEach((duree, i) => {
    const manque = Math.abs(points[i + 1].x - points[i].x) * .24 - duree
    if (manque <= 0) return
    for (const voisin of [i - 1, i + 1]) {
      if (!durees[voisin]) continue
      const emprunt = Math.min(durees[voisin] * .38, manque / 2)
      durees[voisin] -= emprunt
      durees[i] += emprunt
    }
  })
  points.slice(1).forEach((point, index) => {
    const precedent = points[index]
    const duree = durees[index]
    const debut = fil.duration()
    fil.to(fleur, {
      duration: duree, motionPath: { path: courbe(precedent, point) }, scale: point.echelle,
      '--envol': point.profondeur,
    }, debut)
    fil.to(motif, {
      duration: duree, rotation: '+=' + Math.min(115, duree * .53),
      rotationY: point === arrivee ? 0 : index % 2 ? -32 : 32,
      rotationX: point === arrivee ? 0 : index % 2 ? 10 : -12,
    }, debut)
  })
  const trajet = ScrollTrigger.create({
    trigger: accueil, animation: fil, start: 'top top',
    end: () => '+=' + Math.max(arrivee.y - depart.y, arrivee.y - innerHeight * .34),
    scrub: .48,
  })
  fil.progress(trajet.progress)
  accueil.setAttribute('data-trajet', '')
}

export function suivreLeFil(accueil: HTMLElement, fleur: HTMLElement) {
  let contexte: gsap.Context | undefined
  let frame = 0
  function retirer() {
    contexte?.revert()
    accueil.removeAttribute('data-trajet')
  }
  function tracer() {
    frame = 0
    retirer()
    if (!accueil.isConnected || !fleur.offsetWidth) return
    try {
      const points = reperesFleur(accueil, fleur.offsetWidth)
      contexte = gsap.context(() => animer(accueil, fleur, points), accueil)
    } catch (error) {
      console.error('[trajetFleur.ts > tracer] Trajet indisponible, fleur fixe', error)
    }
  }
  function replanifier() {
    if (!frame) frame = requestAnimationFrame(tracer)
  }
  const dimensions = new ResizeObserver(replanifier)
  // Une réservation ouverte sous le coupon ne doit pas relancer le trajet.
  dimensions.observe(accueil.firstElementChild ?? accueil)
  const ateliers = accueil.querySelector('#couture')
  if (ateliers) dimensions.observe(ateliers)
  window.addEventListener('pageshow', replanifier)
  replanifier()
  return () => {
    cancelAnimationFrame(frame)
    dimensions.disconnect()
    window.removeEventListener('pageshow', replanifier)
    retirer()
  }
}
