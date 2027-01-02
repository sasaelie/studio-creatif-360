import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function feuilleter(article: HTMLElement) {
  const context = gsap.context(() => {
    const cover = article.querySelector<HTMLElement>('[data-cover]')!
    // Le papier, le titre et la pièce restent indépendants. Aucun écran épinglé.
    // Garder le point de vue fixe pour que la pièce s'approche progressivement.
    gsap.set('[data-model]', { transformPerspective: 1400, transformOrigin: '50% 59%' })
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: cover, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    })
      .to('[data-light]', { xPercent: 12, yPercent: 8 }, 0)
      .to('[data-type]', { y: () => cover.offsetHeight * .42, scale: .93 }, 0)
      .to('[data-model]', {
        xPercent: -1.6, yPercent: 3, z: 65, rotationY: -15, rotationX: 6, '--envol': 1,
      }, 0)
      .to('[data-foreground] p', { yPercent: -28, opacity: 0, duration: .18 }, 0)

    const progress = (trigger: string | Element) => ({ trigger, start: 'top bottom', end: 'bottom top', scrub: true })
    gsap.fromTo('[data-print]', { yPercent: 9, rotation: 4, rotationY: -12 }, {
      yPercent: -7, rotation: -3, rotationY: 6, ease: 'none', scrollTrigger: progress('#details'),
    })
    gsap.fromTo('[data-back]', { yPercent: -4, rotation: -3 }, {
      yPercent: 4, rotation: 2, ease: 'none', scrollTrigger: progress('[data-volume]'),
    })
    article.querySelectorAll('[data-look]').forEach((photo, i) => {
      const shift = i % 2 ? 6 : -3
      const angle = i % 2 ? 11 : -11
      const image = photo.querySelector('img')
      if (!image) return
      gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: progress(photo) })
        .fromTo(photo, { yPercent: shift }, { yPercent: -shift }, 0)
        .fromTo(image, { transformPerspective: 950, rotationY: angle, yPercent: 3 },
          { rotationY: -angle, yPercent: -3, z: 30 }, 0)
    })
    gsap.fromTo('[data-outline] path', { strokeDasharray: 1, strokeDashoffset: 1 }, {
      strokeDashoffset: 0, ease: 'none', stagger: .08,
      scrollTrigger: { ...progress('[aria-labelledby="titre-essayage"]'), end: 'center 65%' },
    })
  }, article)
  return () => context.revert()
}
