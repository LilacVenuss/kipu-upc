/**
 * Primitivas isométricas en SVG para las ilustraciones 3D de bienvenida.
 * Coordenadas del mundo: i (derecha-abajo), j (izquierda-abajo), k (altura).
 */
import type { ReactNode } from 'react'

export interface Faces {
  top: string
  left: string
  right: string
}

/** Origen de pantalla común a todas las escenas (viewBox 390×844). */
const ox = 195
const oy = 290

export function iso(i: number, j: number, k = 0): [number, number] {
  return [ox + (i - j) * 0.866, oy + (i + j) * 0.5 - k]
}

const pts = (list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

/** Caja con cara superior, frontal-izquierda (+j) y frontal-derecha (+i). */
export function Box({ i, j, k = 0, w, d, h, c, stroke }: { i: number; j: number; k?: number; w: number; d: number; h: number; c: Faces; stroke?: string }) {
  const s = stroke ? { stroke, strokeWidth: 0.6, strokeLinejoin: 'round' as const } : {}
  return (
    <g {...s}>
      <polygon points={pts([iso(i, j + d, k), iso(i + w, j + d, k), iso(i + w, j + d, k + h), iso(i, j + d, k + h)])} fill={c.left} />
      <polygon points={pts([iso(i + w, j, k), iso(i + w, j + d, k), iso(i + w, j + d, k + h), iso(i + w, j, k + h)])} fill={c.right} />
      <polygon points={pts([iso(i, j, k + h), iso(i + w, j, k + h), iso(i + w, j + d, k + h), iso(i, j + d, k + h)])} fill={c.top} />
    </g>
  )
}

/** Rectángulo sobre el plano frontal j = const (cara izquierda). */
export function FrontRect({ i, j, k, w, h, fill }: { i: number; j: number; k: number; w: number; h: number; fill: string }) {
  return <polygon points={pts([iso(i, j, k), iso(i + w, j, k), iso(i + w, j, k + h), iso(i, j, k + h)])} fill={fill} />
}

/** Rectángulo sobre el plano lateral i = const (cara derecha). */
export function SideRect({ i, j, k, d, h, fill }: { i: number; j: number; k: number; d: number; h: number; fill: string }) {
  return <polygon points={pts([iso(i, j, k), iso(i, j + d, k), iso(i, j + d, k + h), iso(i, j, k + h)])} fill={fill} />
}

/** Contenido 2D (texto, iconos) pegado al plano frontal j = const. */
export function OnFront({ i, j, k, children }: { i: number; j: number; k: number; children: ReactNode }) {
  const [x, y] = iso(i, j, k)
  return <g transform={`matrix(0.866 0.5 0 1 ${x.toFixed(1)} ${y.toFixed(1)})`}>{children}</g>
}

/** Cilindro vertical. */
export function Cyl({ i, j, k = 0, r, h, side, top }: { i: number; j: number; k?: number; r: number; h: number; side: string; top: string }) {
  const [bx, by] = iso(i, j, k)
  const [, ty] = iso(i, j, k + h)
  const rx = r * 1.2247
  const ry = r * 0.7071
  return (
    <g>
      <ellipse cx={bx} cy={by} rx={rx} ry={ry} fill={side} />
      <rect x={bx - rx} y={ty} width={rx * 2} height={by - ty} fill={side} />
      <ellipse cx={bx} cy={ty} rx={rx} ry={ry} fill={top} />
    </g>
  )
}

/** Esfera con sombreado radial (usa un gradiente definido por la escena). */
export function Ball({ i, j, k, r, fill }: { i: number; j: number; k: number; r: number; fill: string }) {
  const [x, y] = iso(i, j, k)
  return <circle cx={x} cy={y - r} r={r} fill={fill} />
}

/** Sombra suave en el suelo. */
export function Shadow({ i, j, k = 0, r, opacity = 0.14 }: { i: number; j: number; k?: number; r: number; opacity?: number }) {
  const [x, y] = iso(i, j, k)
  return <ellipse cx={x} cy={y} rx={r * 1.3} ry={r * 0.72} fill="#064E3B" opacity={opacity} />
}

/** Gradiente radial para esferas: brillo arriba-izquierda. */
export function SphereGradient({ id, light, base, dark }: { id: string; light: string; base: string; dark: string }) {
  return (
    <radialGradient id={id} cx="0.35" cy="0.3" r="0.75">
      <stop offset="0" stopColor={light} />
      <stop offset="0.55" stopColor={base} />
      <stop offset="1" stopColor={dark} />
    </radialGradient>
  )
}

export const PLATFORM: Faces = { top: '#E6FAF0', left: '#BFF3DA', right: '#9BE7C4' }
export const WHITE: Faces = { top: '#FFFFFF', left: '#F4F8F5', right: '#DCE6E0' }
export const WOOD: Faces = { top: '#EDC78F', left: '#D8A061', right: '#B9824A' }
export const DARK: Faces = { top: '#0E6B52', left: '#064E3B', right: '#043A2C' }
export const EMERALD: Faces = { top: '#5BF0AE', left: '#16E085', right: '#00B86B' }
