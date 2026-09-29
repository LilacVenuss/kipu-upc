import { LogOut, Plus, Store } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useLogout } from '@/app/useLogout'
import { useTiendas } from '@/services/queries'
import { Avatar, KipuLogo } from '@/shared/components/KipuLogo'
import { ListItem } from '@/shared/components/ListItem'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { ButtonLink, IconButton } from '@/shared/ui/Button'
import { SearchField } from '@/shared/ui/inputs'

export default function TiendasPage() {
  const [q, setQ] = useState('')
  const query = useTiendas(useDeferredValue(q))
  const logout = useLogout()

  return (
    <ScreenLayout
      title="Tiendas"
      large
      actions={
        <>
          <KipuLogo className="h-7" />
          <IconButton icon={LogOut} label="Cerrar sesión" onClick={logout} />
        </>
      }
      header={<SearchField value={q} onChange={setQ} placeholder="Buscar tienda o rubro" label="Buscar tienda" />}
      footer={
        <ButtonLink to="/sistema/tiendas/nueva" icon={Plus}>
          Registrar tienda
        </ButtonLink>
      }
    >
      <QueryView query={query}>
        {(tiendas) =>
          tiendas.length === 0 ? (
            <EmptyState icon={Store} title={q ? 'Sin resultados' : 'Sin tiendas'} />
          ) : (
            <ul className="space-y-3">
              {tiendas.map((t, i) => (
                <ListItem
                  key={t.id}
                  index={i}
                  to={`/sistema/tiendas/${t.id}`}
                  leading={<Avatar name={t.nombre} />}
                  title={t.nombre}
                  subtitle={t.rubro}
                  trailing={<StatusChip estado={t.estado} />}
                />
              ))}
            </ul>
          )
        }
      </QueryView>
    </ScreenLayout>
  )
}
