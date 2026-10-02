import { PackageOpen, Plus } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { TipoItem } from '@/models'
import { useCatalogo } from '@/services/queries'
import { ListItem } from '@/shared/components/ListItem'
import { Money } from '@/shared/components/Money'
import { EmptyState, QueryView } from '@/shared/components/States'
import { StatusChip } from '@/shared/components/StatusChip'
import { ScreenLayout } from '@/shared/layouts/ScreenLayout'
import { ButtonLink, Fab } from '@/shared/ui/Button'
import { SearchField, SegmentedControl } from '@/shared/ui/inputs'
import { ItemThumb } from './ItemThumb'
import { estadoStock } from './stock'

export default function CatalogoPage() {
  const [params, setParams] = useSearchParams()
  const tipo: TipoItem = params.get('tipo') === 'SERVICIO' ? 'SERVICIO' : 'PRODUCTO'
  const [q, setQ] = useState('')
  const query = useCatalogo({ tipo, q: useDeferredValue(q) })
  const nuevo = `/negocio/catalogo/nuevo?tipo=${tipo}`

  return (
    <ScreenLayout
      title="Productos"
      large
      header={
        <div className="space-y-3">
          <SegmentedControl
            label="Tipo"
            value={tipo}
            onChange={(t) => setParams({ tipo: t }, { replace: true })}
            options={[
              { value: 'PRODUCTO', label: 'Productos' },
              { value: 'SERVICIO', label: 'Servicios' },
            ]}
          />
          <SearchField value={q} onChange={setQ} placeholder={tipo === 'PRODUCTO' ? 'Buscar producto' : 'Buscar servicio'} />
        </div>
      }
    >
      <QueryView query={query}>
        {(items) =>
          items.length === 0 ? (
            <EmptyState
              icon={PackageOpen}
              title={q ? 'Sin resultados' : tipo === 'PRODUCTO' ? 'Sin productos' : 'Sin servicios'}
              action={
                !q && (
                  <ButtonLink to={nuevo} icon={Plus} variant="secondary">
                    {tipo === 'PRODUCTO' ? 'Registrar producto' : 'Registrar servicio'}
                  </ButtonLink>
                )
              }
            />
          ) : (
            <ul className="space-y-3 pb-20">
              {items.map((it, i) => (
                <ListItem
                  key={it.id}
                  index={i}
                  to={`/negocio/catalogo/${it.id}/editar`}
                  leading={<ItemThumb item={it} />}
                  title={it.nombre}
                  subtitle={it.tipo === 'PRODUCTO' ? `Stock ${it.stock} · ${it.unidadMedida}` : it.descripcion || 'Servicio'}
                  trailing={
                    <>
                      <Money value={it.precioCredito} moneda="PEN" />
                      {it.estado === 'INACTIVO' ? (
                        <StatusChip estado="INACTIVO" />
                      ) : (
                        it.tipo === 'PRODUCTO' && estadoStock(it.stock) && <StatusChip estado={estadoStock(it.stock)!} />
                      )}
                    </>
                  }
                />
              ))}
            </ul>
          )
        }
      </QueryView>
      <Fab to={nuevo} label={tipo === 'PRODUCTO' ? 'Registrar producto' : 'Registrar servicio'} icon={Plus} />
    </ScreenLayout>
  )
}
