import {
  DynamicDrawUsage, Mesh, OrthographicCamera, PlaneGeometry, Scene, Texture, WebGLRenderer,
} from 'three'
import { columns, height, marginScale, rows } from './clothPhysics'
import { makeFabric, makeShadow } from './clothMaterial'

export function createRenderer(canvas: HTMLCanvasElement, context: WebGL2RenderingContext,
  image: HTMLImageElement, satin: HTMLImageElement, points: Float32Array) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  const w = marginScale / 2
  const camera = new OrthographicCamera(-w, w, w * height, -w * height, .1, 5)
  camera.position.z = 2
  const scene = new Scene()
  const geometry = new PlaneGeometry(1, height, columns, rows)
  const position = geometry.getAttribute('position')
  if ('setUsage' in position) position.setUsage(DynamicDrawUsage)
  const photo = new Texture(image)
  const weave = new Texture(satin)
  photo.needsUpdate = weave.needsUpdate = true
  const fabric = makeFabric(photo, weave)
  const shadow = makeShadow()
  const projection = new Mesh(geometry, shadow)
  projection.renderOrder = -1
  const coupon = new Mesh(geometry, fabric)
  scene.add(projection, coupon)

  function resize(width: number) {
    // Le plafond borne le coût du suréchantillonnage sur les écrans à forte densité.
    const density = Math.max(1.5, Math.min(devicePixelRatio, 2.5))
    const pixels = Math.min(1152, Math.ceil(width * marginScale * density))
    if (pixels > 0) renderer.setSize(pixels, Math.round(pixels * height), false)
  }

  function draw(progress: number) {
    position.array.set(points)
    position.needsUpdate = true
    geometry.computeVertexNormals()
    fabric.uniforms.progress.value = progress
    camera.position.y = (progress - .5) * .027
    renderer.render(scene, camera)
  }

  function dispose() {
    geometry.dispose()
    photo.dispose()
    weave.dispose()
    fabric.dispose()
    shadow.dispose()
    renderer.dispose()
  }

  return { draw, resize, dispose }
}
