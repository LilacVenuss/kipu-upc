import { Star, Users } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useClientes } from '@/services/queries'
import { Avatar } from '@/shared/components/KipuLogo'
import { ListItem } from '@/shared/components/ListItem'
import { Money } from '@/shared/components/Money'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { SearchField } from '@/shared/ui/inputs'

export default function ClientesPage() {
  const [q, setQ] = useState('')
  const query = useClientes(useDeferredValue(q))

  return (
    <ScreenLayout title="Clientes" large header={<SearchField value={q} onChange={setQ} placeholder="Nombre o DNI" label="Buscar cliente" />}>
      <QueryView query={query}>
        {(clientes) =>
          clientes.length === 0 ? (
            <EmptyState icon={Users} title={q ? 'Sin resultados' : 'Sin clientes'} />
          ) : (
            <ul className="space-y-3">
              {clientes.map((c, i) => (
                <ListItem
                  key={c.id}
                  index={i}
                  to={`/negocio/clientes/${c.id}`}
                  leading={<Avatar name={c.nombre} />}
                  title={
                    <span className="flex items-center gap-1.5">
                      <span className="truncate">{c.nombre}</span>
                      {c.cumplido && <Star className="size-4.5 shrink-0 fill-[#F59E0B] text-[#F59E0B]" role="img" aria-label="Pagó su deuda y está al día" />}
                    </span>
                  }
                  subtitle={<span className="num">{c.documento}</span>}
                  trailing={
                    <>
                      <Money value={c.deuda} moneda={c.condiciones.moneda} />
                      <StatusChip estado={c.estado} />
                    </>
                  }
                />
              ))}
            </ul>
          )
        }
      </QueryView>
    </ScreenLayout>
  )
}
