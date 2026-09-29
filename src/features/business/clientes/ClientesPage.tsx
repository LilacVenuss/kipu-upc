import { UserPlus, Users } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useClientes } from '@/services/queries'
import { Avatar } from '@/shared/components/KipuLogo'
import { ListItem } from '@/shared/components/ListItem'
import { Money } from '@/shared/components/Money'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { ButtonLink, Fab } from '@/shared/ui/Button'
import { SearchField } from '@/shared/ui/inputs'

export default function ClientesPage() {
  const [q, setQ] = useState('')
  const query = useClientes(useDeferredValue(q))

  return (
    <ScreenLayout title="Clientes" large header={<SearchField value={q} onChange={setQ} placeholder="Nombre o documento" label="Buscar cliente" />}>
      <QueryView query={query}>
        {(clientes) =>
          clientes.length === 0 ? (
            <EmptyState
              icon={Users}
              title={q ? 'Sin resultados' : 'Sin clientes'}
              action={
                !q && (
                  <ButtonLink to="/negocio/clientes/nuevo" icon={UserPlus} variant="secondary">
                    Registrar cliente
                  </ButtonLink>
                )
              }
            />
          ) : (
            <ul className="space-y-3 pb-20">
              {clientes.map((c, i) => (
                <ListItem
                  key={c.id}
                  index={i}
                  to={`/negocio/clientes/${c.id}`}
                  leading={<Avatar name={c.nombre} />}
                  title={c.nombre}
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
      <Fab to="/negocio/clientes/nuevo" label="Registrar" icon={UserPlus} />
    </ScreenLayout>
  )
}
