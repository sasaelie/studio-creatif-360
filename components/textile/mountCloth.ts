import type { createRenderer } from './clothRenderer'

async function readPrint(link: HTMLAnchorElement) {
  const image = link.querySelector('img')
  if (!image) throw new Error('Visuel absent pour ' + link.pathname)
  // Les dimensions corrigées par srcset ne donnent pas la taille réelle requise par WebGL.
  const print = new Image()
  print.src = image.currentSrc || image.src
  await print.decode()
  return print
}

export function mountCloth(table: HTMLElement, board: HTMLDivElement, canvas: HTMLCanvasElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let version = 0
  let renderer: ReturnType<typeof createRenderer> | undefined
  let stop: (() => void) | undefined
  let nearby = false

  function reset() {
    version++
    stop?.()
    stop = undefined
    renderer?.dispose()
    renderer = undefined
  }

  async function load() {
    if (reduced.matches || !nearby || renderer) return
    const request = ++version
    const links = Array.from(board.querySelectorAll<HTMLAnchorElement>('a[data-piece]'))
    if (!links.length) {
      console.warn('[mountCloth.ts > load] Plateau sans coupon, nombre de liens reçu', links.length)
      return
    }
    try {
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
      if (!context) {
        console.warn('[mountCloth.ts > load] WebGL2 indisponible, illustration statique', context)
        return
      }
      const satin = new Image()
      satin.src = '/satin-atelier.webp'
      const [module, motion, prints] = await Promise.all([
        import('./clothRenderer'), import('./animateTable'), Promise.all(links.map(readPrint)), satin.decode(),
      ])
      if (version !== request || context.isContextLost()) return
      renderer = module.createRenderer(canvas, context, prints, satin)
      stop = motion.animateTable(table, board, links, renderer)
      const fault = context.getError()
      if (fault !== context.NO_ERROR) throw new Error('Initialisation WebGL impossible, code ' + fault)
    } catch (error) {
      if (version !== request) return
      reset()
      console.error('[mountCloth.ts > load] Rendu 3D indisponible, illustration statique', error)
    }
  }

  function onMotionChange() {
    reset()
    if (!reduced.matches) void load()
  }

  function onLoss(event: Event) {
    event.preventDefault()
    console.warn('[mountCloth.ts > onLoss] Retour à la fiche imprimée après', event.type)
    reset()
  }

  // L’image et son lien sont utilisables pendant le téléchargement du moteur 3D.
  const approach = new IntersectionObserver(entries => {
    nearby = entries[0].isIntersecting
    if (nearby) void load()
  }, { rootMargin: '120px' })
  approach.observe(board)
  reduced.addEventListener('change', onMotionChange)
  canvas.addEventListener('webglcontextlost', onLoss)
  canvas.addEventListener('webglcontextrestored', load)
  return () => {
    approach.disconnect()
    reduced.removeEventListener('change', onMotionChange)
    canvas.removeEventListener('webglcontextlost', onLoss)
    canvas.removeEventListener('webglcontextrestored', load)
    reset()
  }
}
