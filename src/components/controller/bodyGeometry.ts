import Delaunator from 'delaunator'
import * as THREE from 'three'
import type { Outline } from '../../core/controllerLayout'

type P = [number, number]

/** Thickness profile of one side of the body (front: +z, back: -z). */
export interface SideProfile {
  /** Height in the flat interior at (x, y). */
  thickness(x: number, y: number): number
  /** Radius of the rounded edge (distance from the outline over which height ramps up). */
  edge: number
}

function outlineShape(outline: Outline): THREE.Shape {
  const start: P = [0, outline[0][1]]
  const shape = new THREE.Shape()
  shape.moveTo(...start)
  for (const s of outline) shape.bezierCurveTo(s[0], s[1], s[2], s[3], s[4], s[5])
  const starts = [start, ...outline.map((s) => [s[4], s[5]] as P)]
  for (let i = outline.length - 1; i >= 0; i--) {
    const s = outline[i]
    shape.bezierCurveTo(-s[2], s[3], -s[0], s[1], -starts[i][0], starts[i][1])
  }
  return shape
}

function inside(poly: P[], x: number, y: number): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]
    const [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

function distance(poly: P[], x: number, y: number): number {
  let best = Infinity
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j]
    const [bx, by] = poly[i]
    const dx = bx - ax
    const dy = by - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy))
  }
  return best
}

/** Quarter-circle ramp: vertical at the outline, flat after `r`. */
const ramp = (d: number, r: number) => (d >= r ? 1 : Math.sqrt(Math.max(0, 1 - (1 - d / r) ** 2)))

export interface BodyGeometries {
  front: THREE.BufferGeometry
  back: THREE.BufferGeometry
}

/**
 * Sculpted "pillow" body: points inside the outline (outline samples, offset
 * rings for a smooth rounded edge, and an interior grid) are Delaunay
 * triangulated, then lifted by the distance to the outline. Front and back
 * shells share the rim, which reads as a real parting line.
 */
export function buildBody(outline: Outline, front: SideProfile, back: SideProfile): BodyGeometries {
  const poly = outlineShape(outline)
    .getSpacedPoints(360)
    .slice(0, -1)
    .map((v) => [v.x, v.y] as P)

  const pts: P[] = [...poly]
  const dist: number[] = poly.map(() => 0)

  // Offset rings densify the rounded edge.
  const rings = [0.012, 0.035, 0.07, 0.115, 0.17, 0.24, 0.32, 0.41]
  const n = poly.length
  for (const off of rings) {
    for (let i = 0; i < n; i += off < 0.1 ? 1 : 2) {
      const [px, py] = poly[i]
      const [ax, ay] = poly[(i - 1 + n) % n]
      const [bx, by] = poly[(i + 1) % n]
      let nx = -(by - ay)
      let ny = bx - ax
      const len = Math.hypot(nx, ny) || 1
      nx /= len
      ny /= len
      if (!inside(poly, px + nx * 0.005, py + ny * 0.005)) {
        nx = -nx
        ny = -ny
      }
      const x = px + nx * off
      const y = py + ny * off
      const d = distance(poly, x, y)
      if (inside(poly, x, y) && d > off * 0.8) {
        pts.push([x, y])
        dist.push(d)
      }
    }
  }

  // Interior grid.
  const step = 0.075
  for (let y = -2.4; y <= 1.3; y += step) {
    for (let x = -3; x <= 3; x += step) {
      const jx = x + ((Math.round(y / step) % 2) * step) / 2
      if (!inside(poly, jx, y)) continue
      const d = distance(poly, jx, y)
      if (d < 0.46) continue
      pts.push([jx, y])
      dist.push(d)
    }
  }

  const tri = Delaunator.from(pts)
  const index: number[] = []
  for (let t = 0; t < tri.triangles.length; t += 3) {
    const [a, b, c] = [tri.triangles[t], tri.triangles[t + 1], tri.triangles[t + 2]]
    const cx = (pts[a][0] + pts[b][0] + pts[c][0]) / 3
    const cy = (pts[a][1] + pts[b][1] + pts[c][1]) / 3
    if (!inside(poly, cx, cy)) continue
    // Normalise to counter-clockwise (normal +z) so the front shell faces the camera.
    const area = (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[c][0] - pts[a][0]) * (pts[b][1] - pts[a][1])
    if (area > 0) index.push(a, b, c)
    else index.push(a, c, b)
  }

  const surface = (side: SideProfile, sign: 1 | -1) => {
    const pos = new Float32Array(pts.length * 3)
    pts.forEach(([x, y], i) => {
      pos[i * 3] = x
      pos[i * 3 + 1] = y
      pos[i * 3 + 2] = sign * side.thickness(x, y) * ramp(dist[i], side.edge)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    // Back shell faces -z: reverse the winding.
    const idx = index.slice()
    if (sign === -1) for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }

  return { front: surface(front, 1), back: surface(back, -1) }
}

export const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
