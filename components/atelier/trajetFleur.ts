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
  // Le temps de vol reste positif même lorsque la fleur remonte au-dessus de la barrette.
  points.slice(1).forEach((point, index) => {
    const precedent = points[index]
    const duree = point.instant - precedent.instant
    fil.to(fleur, {
      duration: duree, motionPath: { path: courbe(precedent, point) }, scale: point.echelle,
      ease: index === 0 ? 'sine.out' : index === 1 ? 'sine.in' : 'sine.inOut',
      '--envol': point.profondeur,
    }, precedent.instant)
    fil.to(motif, {
      duration: duree, rotation: point.instant * 190,
      rotationY: point === arrivee ? 0 : index % 2 ? -30 : 16,
      rotationX: point === arrivee ? 0 : index % 2 ? 10 : -12,
    }, precedent.instant)
  })
  const trajet = ScrollTrigger.create({
    trigger: accueil, animation: fil, start: 'top top',
    end: () => '+=' + Math.max(arrivee.y - depart.y, arrivee.y - innerHeight * .34),
    scrub: .62,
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
