import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function feuilleter(article: HTMLElement) {
  const context = gsap.context(() => {
    const cover = article.querySelector<HTMLElement>('[data-cover]')!
    // Le papier, le titre et la veste restent indépendants. Aucun écran épinglé.
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: cover, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
    })
      .to('[data-light]', { xPercent: 12, yPercent: 8 }, 0)
      .to('[data-type]', { y: () => cover.offsetHeight * .42, scale: .93 }, 0)
      .to('[data-model]', { yPercent: 4, scale: 1.08, transformOrigin: '50% 59%' }, 0)
      .to('[data-foreground] p', { yPercent: -95, opacity: 0, duration: .22 }, 0)

    const progress = (trigger: string) => ({ trigger, start: 'top bottom', end: 'bottom top', scrub: true })
    gsap.fromTo('[data-print]', { yPercent: 9, rotation: 4, rotationY: -12 }, {
      yPercent: -7, rotation: -3, rotationY: 6, ease: 'none', scrollTrigger: progress('#details'),
    })
    gsap.fromTo('[data-back]', { yPercent: -4, rotation: -3 }, {
      yPercent: 4, rotation: 2, ease: 'none', scrollTrigger: progress('[aria-labelledby="titre-manche"]'),
    })
    article.querySelectorAll('[data-look]').forEach((photo, i) => {
      const shift = i % 2 ? 6 : -3
      gsap.fromTo(photo, { yPercent: shift }, {
        yPercent: -shift, ease: 'none',
        scrollTrigger: { trigger: photo, start: 'top bottom', end: 'bottom top', scrub: true },
      })
    })
    gsap.fromTo('[data-outline] path', { strokeDasharray: 1, strokeDashoffset: 1 }, {
      strokeDashoffset: 0, ease: 'none', stagger: .08,
      scrollTrigger: { ...progress('[aria-labelledby="titre-essayage"]'), end: 'center 65%' },
    })
  }, article)
  return () => context.revert()
}
