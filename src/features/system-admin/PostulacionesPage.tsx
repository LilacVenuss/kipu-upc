import { ClipboardCheck, MapPin } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import type { Postulacion } from '@/models'
import { usePostulaciones } from '@/services/queries'
import { ArrowCircle } from '@/shared/components/ArrowCircle'
import { Avatar } from '@/shared/components/KipuLogo'
import { EmptyState, QueryView } from '@/shared/components/States'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { RubroIcon } from './rubros'

function PostulacionCard({ postulacion: p, index }: { postulacion: Postulacion; index: number }) {
  return (
    <li className="rise" style={{ '--i': index } as CSSProperties}>
      <Link
        to={`/sistema/postulaciones/${p.id}`}
        aria-label={`${p.negocio}, ${p.rubro}, ${p.distrito}, ${p.ciudad}. Ver detalles`}
        className="pressable flex items-center gap-3.5 rounded-card bg-surface p-3.5 shadow-card"
      >
        <Avatar name={p.negocio} className="size-16 rounded-2xl text-lg" />
        <div className="min-w-0 flex-1 space-y-1">
          <span className="block truncate text-[17px] font-bold text-kipu-dark">{p.negocio}</span>
          <div className="flex items-center gap-1.5 text-sm font-medium text-kipu-dark/85">
            <RubroIcon rubro={p.rubro} />
            <span className="truncate">{p.rubro}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[13px] text-muted">
            <MapPin className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
            <span className="truncate">
              {p.distrito}, {p.ciudad}
            </span>
          </div>
        </div>
        <ArrowCircle />
      </Link>
    </li>
  )
}

/** Solicitudes de registro de negocio pendientes de revisión. */
export default function PostulacionesPage() {
  const query = usePostulaciones()
  const total = query.data?.length

  return (
    <ScreenLayout
      title="Verificar postulaciones"
      back="/sistema/tiendas"
      header={
        total !== undefined && (
          <p className="px-1 text-sm text-muted">
            {total} {total === 1 ? 'solicitud pendiente' : 'solicitudes pendientes'}
          </p>
        )
      }
    >
      <QueryView query={query}>
        {(postulaciones) =>
          postulaciones.length === 0 ? (
            <EmptyState icon={ClipboardCheck} title="Sin postulaciones por revisar" />
          ) : (
            <ul className="space-y-3">
              {postulaciones.map((p, i) => (
                <PostulacionCard key={p.id} postulacion={p} index={i} />
              ))}
            </ul>
          )
        }
      </QueryView>
    </ScreenLayout>
  )
}
