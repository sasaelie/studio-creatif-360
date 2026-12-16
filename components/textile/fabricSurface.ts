import { fabricDrape } from './fabricDrape'

// Une seule maille partagée par les cinq imprimés. Le pli s’amortit vers les bords.
const width = 72
const rows = 90
const vertexSource = `#version 300 es
precision highp float;
uniform vec2 pin;
uniform float pressure;
uniform float ratio;
uniform float fall;
out vec2 uv;
out vec3 normal;
${fabricDrape}

vec3 surface(vec2 p) {
  vec2 d = p - pin;
  float r2 = dot(d,d);
  float nearEdge = min(min(p.x,1.-p.x),min(p.y,ratio-p.y));
  float pull = pressure * exp(-6.3*r2) * smoothstep(0.,.12,nearEdge);
  // Les plis suivent le biais du tissu et se resserrent au point de pression.
  float along = .84*d.x + .54*d.y;
  float across = .84*d.y - .54*d.x;
  float ridge = sin(55.*across + 3.2*sin(7.*along) + 35.*along*across);
  float crease = sin(38.*along - 19.*across + 2.1*ridge);
  float pinch = exp(-110.*r2);
  float z = pull * ((1.-pinch)*(.022 + .009*ridge + .005*crease) - .020*pinch);
  vec2 gather = d * (.19 + .27*pinch) + vec2(-.54,.84)*.007*ridge;
  vec3 held = vec3(p - pull*gather, z);
  return fall > 0. ? drape(held, p/vec2(1.,ratio)) : held;
}
void main() {
  uv = vec2(gl_VertexID % ${width+1}, gl_VertexID / ${width+1}) / vec2(${width}, ${rows});
  vec2 p = uv * vec2(1.,ratio);
  vec3 point = surface(p);
  vec3 du = surface(p + vec2(.002,0.)) - point;
  vec3 dv = surface(p + vec2(0.,.002)) - point;
  normal = normalize(cross(du,dv));
  gl_Position = vec4(2.*point.x-1., 1.-2.*point.y/ratio, -point.z, 1.);
}`

const fragmentSource = `#version 300 es
precision highp float;
uniform sampler2D printInk;
uniform float ratio;
uniform float radius;
in vec2 uv;
in vec3 normal;
out vec4 color;
void main() {
  vec3 n = normalize(normal);
  vec2 edge = min(uv, 1.-uv)*vec2(1.,ratio);
  if (length(max(radius-edge,0.)) > radius) discard;
  // Le coton diffuse la lumière. Seuls les creux assombrissent l'imprimé.
  if (n.z < 0.) n = -n;
  vec3 light = normalize(vec3(-.65,-.48,1.));
  float shade = clamp(1. + .43*(dot(n,light)-light.z), .54, 1.);
  vec3 ink = texture(printInk,uv).rgb;
  color = vec4(ink*shade,1.);
}`

function gridIndices() {
  const indices = new Uint16Array(width * rows * 6)
  let offset = 0
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < width; column++) {
      const top = row * (width + 1) + column
      const bottom = top + width + 1
      indices.set([top, top + 1, bottom, bottom, top + 1, bottom + 1], offset)
      offset += 6
    }
  }
  return indices
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw Error('Shader indisponible pour le type ' + type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  return shader
}

export function createSurface() {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true })
  if (!gl) throw Error('WebGL2 indisponible')
  const program = gl.createProgram()
  const texture = gl.createTexture()
  if (!program || !texture) throw Error('Programme ou texture indisponible')
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
    const shader = compile(gl, type, source)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const reason = gl.getProgramInfoLog(program)
    gl.deleteProgram(program)
    gl.deleteTexture(texture)
    throw Error('Assemblage du tissu impossible ' + reason)
  }
  gl.useProgram(program)
  // Deux triangles voisins réutilisent leurs sommets pendant la chute.
  const indices = gl.createBuffer()
  if (!indices) throw Error('Maillage du tissu indisponible')
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, gridIndices(), gl.STATIC_DRAW)
  gl.enable(gl.DEPTH_TEST)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const pressure = gl.getUniformLocation(program, 'pressure')
  const pin = gl.getUniformLocation(program, 'pin')
  const ratio = gl.getUniformLocation(program, 'ratio')
  const radius = gl.getUniformLocation(program, 'radius')
  const fall = gl.getUniformLocation(program, 'fall')

  function attach(frame: HTMLElement, x: number, y: number) {
    const image = frame.querySelector('img')
    if (!image?.naturalWidth || !gl || gl.isContextLost()) return false
    const aspect = frame.offsetHeight / frame.offsetWidth
    canvas.width = Math.min(720, Math.round(frame.offsetWidth * Math.min(devicePixelRatio, 2.5)))
    canvas.height = Math.round(canvas.width * aspect)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
    const error = gl.getError()
    if (error !== gl.NO_ERROR) throw Error('Texture indisponible, code ' + error)
    gl.uniform1f(ratio, aspect)
    gl.uniform1f(radius, parseFloat(getComputedStyle(frame).borderTopLeftRadius) / frame.offsetWidth)
    gl.uniform2f(pin, x, y * aspect)
    frame.appendChild(canvas)
    return true
  }
  function draw(strength: number, progress = 0) {
    if (!gl || !canvas.isConnected) return
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniform1f(pressure, strength)
    gl.uniform1f(fall, progress)
    gl.drawElements(gl.TRIANGLES, width * rows * 6, gl.UNSIGNED_SHORT, 0)
  }
  function detach() { canvas.remove() }
  function dispose() {
    detach()
    gl?.deleteProgram(program)
    gl?.deleteTexture(texture)
    gl?.deleteBuffer(indices)
  }
  canvas.addEventListener('webglcontextlost', () => {
    detach()
    console.warn('[fabricSurface.ts > createSurface] Perte du contexte graphique', 'webgl2')
  })
  return { attach, draw, detach, dispose }
}
