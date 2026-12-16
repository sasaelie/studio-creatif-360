import {
  DynamicDrawUsage, Mesh, OrthographicCamera, PlaneGeometry, Scene, Texture, WebGLRenderer,
} from 'three'
import { columns, height, rows } from './clothPhysics'
import { makeFabric, makeShadow } from './clothMaterial'

function createLayer(image: HTMLImageElement, weave: Texture) {
  const geometry = new PlaneGeometry(1, height, columns, rows)
  const position = geometry.getAttribute('position')
  if ('setUsage' in position) position.setUsage(DynamicDrawUsage)
  const photo = new Texture(image)
  photo.needsUpdate = true
  const fabric = makeFabric(photo, weave)
  const shadow = makeShadow()
  const projection = new Mesh(geometry, shadow)
  const coupon = new Mesh(geometry, fabric)
  // Les ombres doivent passer sur le tissu du dessous, dans l'ordre des liens HTML.
  fabric.transparent = true
  fabric.depthWrite = false
  fabric.forceSinglePass = true
  shadow.forceSinglePass = true
  let baseOrder = 0

  function place(link: HTMLAnchorElement, bounds: DOMRect, index: number) {
    const box = link.getBoundingClientRect()
    const style = getComputedStyle(link)
    const rotation = new DOMMatrixReadOnly(style.transform)
    const width = parseFloat(style.width)
    baseOrder = 2 * (Number(style.getPropertyValue('--layer') || 1) * 10 + index)
    for (const mesh of [coupon, projection]) {
      mesh.position.set(box.left + box.width / 2 - bounds.left, bounds.bottom - box.top - box.height / 2, 0)
      mesh.rotation.z = -Math.atan2(rotation.b, rotation.a)
      mesh.scale.set(width, parseFloat(style.height) / height, width)
    }
  }

  function prepare(progress: number, lifted: boolean) {
    projection.renderOrder = lifted ? 1000 : baseOrder
    coupon.renderOrder = projection.renderOrder + 1
    fabric.uniforms.progress.value = progress
  }

  function update(points: Float32Array) {
    position.array.set(points)
    position.needsUpdate = true
    geometry.computeVertexNormals()
  }

  function dispose() {
    geometry.dispose()
    photo.dispose()
    fabric.dispose()
    shadow.dispose()
  }
  return { coupon, projection, place, prepare, update, dispose }
}

export function createRenderer(canvas: HTMLCanvasElement, context: WebGL2RenderingContext,
  prints: HTMLImageElement[], satin: HTMLImageElement) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const camera = new OrthographicCamera(0, 1, 1, 0, .1, 1800)
  camera.position.z = 900
  const scene = new Scene()
  const weave = new Texture(satin)
  weave.needsUpdate = true
  const layers = prints.map(print => createLayer(print, weave))
  for (const layer of layers) scene.add(layer.projection, layer.coupon)

  function resize(links: HTMLAnchorElement[]) {
    const bounds = canvas.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    // Un seul tampon, plafonné à 1,5 Mpx pour l'ensemble du plateau.
    const density = Math.min(2.5, Math.max(1.5, devicePixelRatio), Math.sqrt(1500000 / (bounds.width * bounds.height)))
    renderer.setSize(Math.round(bounds.width * density), Math.round(bounds.height * density), false)
    camera.right = bounds.width
    camera.top = bounds.height
    camera.updateProjectionMatrix()
    layers.forEach((layer, i) => layer.place(links[i], bounds, i))
  }

  function draw(progress: number, active: number) {
    layers.forEach((layer, i) => layer.prepare(progress, i === active))
    camera.position.y = (progress - .5) * 6
    renderer.render(scene, camera)
  }

  function dispose() {
    for (const layer of layers) layer.dispose()
    weave.dispose()
    renderer.dispose()
  }

  return { layers, draw, resize, dispose }
}
