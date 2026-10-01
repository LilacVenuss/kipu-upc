import { Check } from 'lucide-react'

/** Destello de 4 puntas, como en el mockup. */
function Destello({ className, style }: { className: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={`exito-destello absolute fill-kipu-emerald ${className}`} style={style} aria-hidden>
      <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4.6 12 0Z" />
    </svg>
  )
}

/**
 * Celebración de compra registrada (mockup del usuario): el robot llega con un rebote,
 * hace un gesto de aprobación y queda con el pulgar arriba mientras aparece el check.
 * Las tres poses se intercambian con CSS (`exito-*` en index.css).
 */
export function ExitoRobot() {
  return (
    <div className="relative mt-4 mb-2 h-[300px] w-[260px]" aria-hidden>
      {/* Check con destellos sobre la cabeza */}
      <span className="exito-check absolute top-0 left-1/2 z-10 -ml-9 flex size-18 items-center justify-center rounded-full bg-kipu-green text-white shadow-[0_10px_24px_rgb(0_184_107/0.35)]">
        <Check className="size-10" strokeWidth={3} />
      </span>
      <Destello className="top-14 left-7 size-5" style={{ '--d': '1650ms' } as React.CSSProperties} />
      <Destello className="top-2 right-10 size-4" style={{ '--d': '1750ms' } as React.CSSProperties} />
      <Destello className="top-24 right-4 size-3.5" style={{ '--d': '1850ms' } as React.CSSProperties} />

      {/* Sombra en el piso: se encoge cuando el robot sube */}
      <span className="exito-sombra absolute bottom-0 left-1/2 -ml-[70px] h-5 w-[140px] rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_184_107/0.28),rgb(0_184_107/0))]" />

      <div className="absolute inset-x-0 top-[72px] bottom-4">
        <img src="/exito-robot-1.webp" alt="" width={280} height={300} className="exito-pose-1 absolute inset-0 m-auto h-full w-auto" />
        <img src="/exito-robot-2.webp" alt="" width={280} height={300} className="exito-pose-2 absolute inset-0 m-auto h-full w-auto" />
        <img src="/exito-robot-3.webp" alt="" width={280} height={300} className="exito-pose-3 absolute inset-0 m-auto h-full w-auto" />
      </div>
    </div>
  )
}
