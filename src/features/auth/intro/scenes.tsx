/**
 * Cuatro escenas isométricas (3D) para la bienvenida.
 * viewBox 390×844 con `slice`: cubren toda la pantalla; el contenido vive en la mitad superior.
 */
import type { ReactNode } from 'react'
import { Ball, Box, Cyl, DARK, EMERALD, FrontRect, iso, OnFront, PLATFORM, Shadow, SideRect, SphereGradient, WHITE, WOOD } from './iso'

function Frame({ id, sky, children }: { id: string; sky: [string, string]; children: ReactNode }) {
  return (
    <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="0.62" stopColor={sky[1]} />
          <stop offset="1" stopColor="#FAFCF8" />
        </linearGradient>
        <SphereGradient id={`${id}-orange`} light="#FFD29A" base="#FF9F43" dark="#E07212" />
        <SphereGradient id={`${id}-red`} light="#FFB3A7" base="#F0564A" dark="#B8322B" />
        <SphereGradient id={`${id}-lime`} light="#D9FFB0" base="#8BDB4C" dark="#4E9E22" />
        <SphereGradient id={`${id}-leaf`} light="#8BF5C6" base="#16E085" dark="#00925A" />
        <SphereGradient id={`${id}-yellow`} light="#FFF3B0" base="#FFD84A" dark="#D9A21B" />
      </defs>
      <rect width="390" height="844" fill={`url(#${id}-sky)`} />
      {/* Nudos decorativos flotando */}
      <g className="intro-float" opacity=".55">
        <circle cx="52" cy="92" r="7" fill="#A7F3D0" />
        <circle cx="334" cy="70" r="5" fill="#16E085" />
        <circle cx="318" cy="150" r="9" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="3" />
      </g>
      <Box i={-100} j={-100} k={-16} w={200} d={200} h={16} c={PLATFORM} />
      {children}
    </svg>
  )
}

const line = (a: [number, number], b: [number, number]) => ({ x1: a[0], y1: a[1], x2: b[0], y2: b[1] })

/* ---------- 1. Bodega de barrio ---------- */

export function SceneBodega() {
  const id = 's1'
  return (
    <Frame id={id} sky={['#CFF6E4', '#EFFBF5']}>
      {/* Edificio */}
      <Box i={-80} j={-85} w={130} d={75} h={115} c={WHITE} />
      <Box i={-84} j={-89} k={115} w={138} d={83} h={8} c={{ top: '#8BEBC0', left: '#0E6B52', right: '#064E3B' }} />
      <SideRect i={50} j={-72} k={30} d={45} h={38} fill="#BDF5DA" />
      <SideRect i={50} j={-72} k={48} d={45} h={2} fill="#FFFFFF" />
      {/* Vitrina */}
      <FrontRect i={-70} j={-10} k={20} w={52} h={44} fill="#A7F3D0" />
      <FrontRect i={-70} j={-10} k={40} w={52} h={3} fill="#5BD69B" />
      {[-66, -55, -44, -33].map((x, n) => (
        <FrontRect key={x} i={x} j={-10} k={43} w={8} h={12 - (n % 2) * 3} fill={['#FF9F43', '#F0564A', '#16E085', '#FFD84A'][n]} />
      ))}
      {/* Puerta */}
      <FrontRect i={-4} j={-10} k={0} w={30} h={64} fill="#0E6B52" />
      <FrontRect i={1} j={-10} k={34} w={20} h={24} fill="#A7F3D0" />
      {/* Letrero */}
      <FrontRect i={-62} j={-10} k={92} w={96} h={20} fill="#064E3B" />
      <OnFront i={-62} j={-10} k={96}>
        <text x="16" y="-2" fontSize="14" fontWeight="800" letterSpacing="2" fill="#16E085" fontFamily="Plus Jakarta Sans Variable, sans-serif">
          BODEGA
        </text>
      </OnFront>
      {/* Toldo a rayas */}
      {Array.from({ length: 6 }, (_, n) => (
        <Box key={n} i={-84 + n * 23} j={-10} k={78} w={23} d={24} h={7} c={n % 2 ? WHITE : EMERALD} />
      ))}
      {/* Árbol */}
      <Shadow i={-72} j={60} r={20} />
      <Cyl i={-72} j={60} r={4} h={34} side="#9A6B3F" top="#B98250" />
      <Ball i={-72} j={60} k={30} r={26} fill={`url(#${id}-leaf)`} />
      <Ball i={-58} j={58} k={22} r={15} fill={`url(#${id}-leaf)`} />
      {/* Cajas con fruta */}
      <Shadow i={77} j={10} r={24} opacity={0.1} />
      <Box i={62} j={-5} w={30} d={30} h={22} c={WOOD} />
      {[
        [70, 3],
        [82, 3],
        [70, 15],
        [82, 15],
      ].map(([a, b]) => (
        <Ball key={`${a}${b}`} i={a} j={b} k={22} r={6.5} fill={`url(#${id}-orange)`} />
      ))}
      <Box i={62} j={32} w={30} d={30} h={22} c={WOOD} />
      {[
        [70, 40],
        [82, 40],
        [70, 52],
        [82, 52],
      ].map(([a, b]) => (
        <Ball key={`${a}${b}`} i={a} j={b} k={22} r={6.5} fill={`url(#${id}-red)`} />
      ))}
    </Frame>
  )
}

/* ---------- 2. Frutería / mercado ---------- */

export function SceneFruteria() {
  const id = 's2'
  const crates: [number, string][] = [
    [-62, 'orange'],
    [-18, 'red'],
    [26, 'lime'],
  ]
  return (
    <Frame id={id} sky={['#D9F8EA', '#F2FCF7']}>
      {/* Postes traseros */}
      <Box i={-72} j={-24} w={6} d={6} h={125} c={DARK} />
      <Box i={66} j={-24} w={6} d={6} h={125} c={DARK} />
      {/* Mostrador */}
      <Shadow i={0} j={10} r={70} opacity={0.08} />
      <Box i={-70} j={-20} w={140} d={50} h={45} c={WOOD} />
      <FrontRect i={-70} j={30} k={30} w={140} h={6} fill="#16E085" />
      {/* Cajones con fruta */}
      {crates.map(([x, fruit]) => (
        <g key={x}>
          <Box i={x} j={-12} k={45} w={38} d={34} h={14} c={WOOD} />
          {[
            [8, 8],
            [20, 8],
            [30, 8],
            [8, 20],
            [20, 20],
            [30, 20],
            [14, 28],
            [26, 28],
          ].map(([a, b]) => (
            <Ball key={`${a}${b}`} i={x + a} j={-12 + b} k={59} r={6} fill={`url(#${id}-${fruit})`} />
          ))}
        </g>
      ))}
      {/* Postes delanteros */}
      <Box i={-72} j={26} w={6} d={6} h={125} c={DARK} />
      <Box i={66} j={26} w={6} d={6} h={125} c={DARK} />
      {/* Toldo */}
      {Array.from({ length: 6 }, (_, n) => (
        <Box key={n} i={-78 + n * 26} j={-30} k={125} w={26} d={68} h={8} c={n % 2 ? WHITE : EMERALD} />
      ))}
      {/* Balanza */}
      <Shadow i={85} j={60} r={16} />
      <Box i={74} j={48} w={24} d={24} h={22} c={WHITE} />
      <Cyl i={86} j={60} k={22} r={13} h={3} side="#00B86B" top="#5BF0AE" />
      {/* Canasta con plátanos */}
      <Shadow i={-70} j={70} r={20} />
      <Cyl i={-70} j={70} r={16} h={16} side="#C98F52" top="#EDC78F" />
      {[-6, 0, 6].map((o) => {
        const [x, y] = iso(-70 + o, 70 - o, 22)
        return <ellipse key={o} cx={x} cy={y} rx="14" ry="5" transform={`rotate(-25 ${x} ${y})`} fill={`url(#${id}-yellow)`} />
      })}
    </Frame>
  )
}

/* ---------- 3. Servicios (peluquería) ---------- */

export function SceneServicios() {
  const id = 's3'
  const [sx, sy] = iso(70, -40, 150)
  return (
    <Frame id={id} sky={['#D2F5E6', '#F0FBF6']}>
      {/* Pared con espejo */}
      <Box i={-90} j={-95} w={180} d={10} h={135} c={WHITE} />
      <FrontRect i={-46} j={-85} k={36} w={78} h={78} fill="#064E3B" />
      <FrontRect i={-42} j={-85} k={40} w={70} h={70} fill={`url(#${id}-mirror)`} />
      <defs>
        <linearGradient id={`${id}-mirror`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F4FFFA" />
          <stop offset="1" stopColor="#B8F0D6" />
        </linearGradient>
      </defs>
      {/* Repisa con frascos */}
      <Box i={42} j={-85} k={62} w={44} d={14} h={5} c={WOOD} />
      <Cyl i={52} j={-78} k={67} r={4.5} h={18} side="#00B86B" top="#5BF0AE" />
      <Cyl i={64} j={-78} k={67} r={4.5} h={13} side="#DCE6E0" top="#FFFFFF" />
      <Cyl i={76} j={-78} k={67} r={4.5} h={20} side="#064E3B" top="#0E6B52" />
      {/* Silla */}
      <Shadow i={0} j={10} r={26} />
      <Cyl i={0} j={10} r={14} h={6} side="#043A2C" top="#0E6B52" />
      <Cyl i={0} j={10} k={6} r={3.5} h={20} side="#9FB3A9" top="#C9D6CF" />
      <Box i={-18} j={-6} k={26} w={36} d={32} h={10} c={EMERALD} />
      <Box i={-18} j={-10} k={26} w={36} d={6} h={46} c={EMERALD} />
      <Box i={-22} j={-6} k={36} w={4} d={30} h={10} c={DARK} />
      <Box i={18} j={-6} k={36} w={4} d={30} h={10} c={DARK} />
      {/* Planta */}
      <Shadow i={-76} j={62} r={16} />
      <Cyl i={-76} j={62} r={12} h={20} side="#D8A061" top="#EDC78F" />
      <Ball i={-76} j={62} k={18} r={20} fill={`url(#${id}-leaf)`} />
      {/* Tijeras flotantes */}
      <g transform={`translate(${sx} ${sy}) rotate(-20)`}>
        <g className="intro-float">
          <circle r="30" fill="#FFFFFF" opacity=".85" />
          <g stroke="#064E3B" strokeWidth="4" strokeLinecap="round" fill="none">
            <circle cx="-9" cy="10" r="6" />
            <circle cx="9" cy="10" r="6" />
            <path d="M-5 5 L10 -16 M5 5 L-10 -16" />
          </g>
        </g>
      </g>
    </Frame>
  )
}

/* ---------- 4. Cuentas claras (cuaderno → app) ---------- */

export function SceneCuentas() {
  const id = 's4'
  const [cx, cy] = iso(70, -60, 165)
  return (
    <Frame id={id} sky={['#CBF4E1', '#EEFAF4']}>
      {/* Cuaderno */}
      <Shadow i={-58} j={20} r={34} opacity={0.1} />
      <Box i={-88} j={-2} w={60} d={46} h={9} c={WHITE} />
      <g stroke="#BFD9CC" strokeWidth="1.2">
        {[8, 16, 24, 32, 40].map((j) => (
          <line key={j} {...line(iso(-82, -2 + j, 9), iso(-34, -2 + j, 9))} />
        ))}
      </g>
      <line {...line(iso(-78, -2, 9), iso(-78, 44, 9))} stroke="#F0564A" strokeWidth="1.4" />
      {/* Teléfono */}
      <Shadow i={25} j={-30} r={40} opacity={0.12} />
      <Box i={-12} j={-44} w={74} d={14} h={158} c={DARK} />
      <FrontRect i={-7} j={-30} k={8} w={64} h={142} fill="#F6FFFA" />
      <OnFront i={-7} j={-30} k={150}>
        <rect x="8" y="10" width="30" height="6" rx="3" fill="#064E3B" opacity=".85" />
        <rect x="8" y="22" width="44" height="14" rx="4" fill="#ECFDF5" />
        {/* Barras con nudos */}
        <g strokeLinecap="round">
          <path d="M16 124 V98" stroke="#A7F3D0" strokeWidth="8" />
          <path d="M32 124 V80" stroke="#00B86B" strokeWidth="8" />
          <path d="M48 124 V58" stroke="#16E085" strokeWidth="8" />
        </g>
        <circle cx="16" cy="104" r="5" fill="#064E3B" />
        <circle cx="32" cy="88" r="5" fill="#064E3B" />
        <circle cx="48" cy="68" r="5" fill="#064E3B" />
      </OnFront>
      {/* Monedas */}
      <Shadow i={78} j={-40} r={18} />
      {[0, 6, 12, 18].map((k) => (
        <Cyl key={k} i={78} j={-40} k={k} r={13} h={5} side="#D9A21B" top="#FCD767" />
      ))}
      <Shadow i={92} j={-8} r={14} />
      {[0, 6].map((k) => (
        <Cyl key={k} i={92} j={-8} k={k} r={13} h={5} side="#D9A21B" top="#FCD767" />
      ))}
      {/* Check flotante */}
      <g transform={`translate(${cx} ${cy})`}>
        <g className="intro-float">
          <circle r="22" fill="#16E085" />
          <path d="M-9 0 L-2 7 L10 -7" stroke="#064E3B" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </g>
    </Frame>
  )
}

export const SCENES = [SceneBodega, SceneFruteria, SceneServicios, SceneCuentas]
