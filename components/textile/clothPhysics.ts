export const columns = 32
export const rows = 40
export const height = rows / columns
export type Grip = {
  kind: 'hover' | 'press' | 'drag'
  x: number
  y: number
  dx: number
  dy: number
}

const step = 1 / columns
const count = (columns + 1) * (rows + 1)
const stride = (columns + 1) * 3

// Les fibres en biais cèdent plus que les fils de chaîne et de trame.
function buildSeams(rest: Float32Array) {
  const links: number[] = []
  function connect(a: number, b: number, stiffness: number) {
    const length = Math.hypot(rest[a] - rest[b], rest[a + 1] - rest[b + 1], rest[a + 2] - rest[b + 2])
    links.push(a, b, length, stiffness)
  }
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const i = row * stride + column * 3
      if (column < columns) connect(i, i + 3, .9)
      if (row < rows) connect(i, i + stride, .9)
      if (row < rows && column < columns) {
        connect(i, i + stride + 3, .38)
        connect(i + 3, i + stride, .38)
      }
      if (column + 2 <= columns) connect(i, i + 6, .16)
      if (row + 2 <= rows) connect(i, i + 2 * stride, .16)
    }
  }
  return new Float32Array(links)
}

function initialShape() {
  const points = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const x = (i % (columns + 1)) * step - .5
    const y = height / 2 - Math.floor(i / (columns + 1)) * step
    const lip = Math.exp(-8 * (.5 - x + height / 2 + y))
    const grain = Math.sin(x * 16 + Math.cos(y * 6)) * Math.cos(11 * y - 3 * x)
    points[i * 3] = x + .004 * Math.sin(y * 14) - .016 * lip
    points[i * 3 + 1] = y + .004 * Math.cos(x * 13 + y * 4) + .019 * lip
    points[i * 3 + 2] = .009 + grain * .005 + .004 * Math.cos(x * 25 + y * 9) + .065 * lip
  }
  return points
}

function constrain(points: Float32Array, seams: Float32Array, reverse: boolean) {
  for (let n = 0; n < seams.length; n += 4) {
    const link = reverse ? seams.length - n - 4 : n
    const a = seams[link], b = seams[link + 1]
    const x = points[b] - points[a]
    const y = points[b + 1] - points[a + 1]
    const z = points[b + 2] - points[a + 2]
    const length = Math.sqrt(x * x + y * y + z * z)
    if (length < .00001) continue
    const force = .5 * (1 - seams[link + 2] / length) * seams[link + 3]
    points[a] += x * force
    points[b] -= x * force
    points[a + 1] += y * force
    points[b + 1] -= y * force
    points[a + 2] += z * force
    points[b + 2] -= z * force
  }
}

// Le patron est immuable et commun. Seules les positions évoluent par coupon.
const rest = initialShape()
const seams = buildSeams(rest)

export function createCloth() {
  const points = rest.slice()
  const previous = rest.slice()

  // Intégration de Verlet à pas fixe pour que la tension reste stable à 60 et 120 Hz.
  function advance(grip: Grip | null, opening: number) {
    const pull = grip?.kind === 'drag' ? Math.hypot(grip.dx, grip.dy) : 0
    const strength = Math.min(1, pull * 4)
    for (let i = 0; i < rest.length; i += 3) {
      const x = rest[i], y = rest[i + 1]
      let dx = 0, dy = 0, z = rest[i + 2], spring = .047
      if (grip) {
        const a = x - grip.x, b = y - grip.y
        const squared = a * a + b * b
        const pinch = Math.exp(-squared * 80)
        if (grip.kind === 'hover') {
          z += .056 * Math.exp(-squared * 20)
        } else if (grip.kind === 'press') {
          const gather = Math.exp(-squared * 24)
          dx = -.14 * a * gather
          dy = -.14 * b * gather
          z += .05 * (gather - pinch) * (1 + .6 * Math.sin(37 * a + 15 * b)) - .014 * pinch
          spring += .22 * gather
        } else if (pull > 0) {
          const along = (a * grip.dx + b * grip.dy) / pull
          const across = (a * grip.dy - b * grip.dx) / pull
          const tension = Math.exp(-4 * squared)
          // La partie poussée se comprime en plis alors que le bord tiré se tend.
          const ridge = Math.sin(42 * across + 6 * Math.sin(along * 2.4))
          const fold = .5 + .5 * Math.sin(along * 35 + 2.6 * ridge)
          const follow = .18 + .59 * tension + .23 * pinch
          dx = grip.dx * follow
          dy = grip.dy * follow
          z += strength * tension * (.065 + .048 * ridge + .077 * fold * Math.max(0, 1 - pinch))
          z += .07 * pinch * strength
          spring += .29 * pinch
        }
      }
      if (opening > 0) {
        const curl = opening * Math.pow(.5 + x, 2)
        dx -= curl * .085
        z += curl * (.14 + .045 * Math.cos(y * 8))
      }
      for (let axis = 0; axis < 3; axis++) {
        const j = i + axis
        const target = axis === 0 ? x + dx : axis === 1 ? y + dy : z
        const current = points[j]
        points[j] += (current - previous[j]) * .72 + (target - current) * spring
        previous[j] = current
      }
    }
    constrain(points, seams, false)
    constrain(points, seams, true)
    for (let i = 2; i < points.length; i += 3) points[i] = Math.max(.001, points[i])
  }

  function settle() {
    points.set(rest)
    previous.set(rest)
  }

  return { points, advance, settle }
}
