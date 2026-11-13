import { keepPreviousData, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useSessionStore } from '@/app/stores/session'
import type { ClienteInput, CompraDraft, Credenciales, EstadoItem, EstadoTienda, ItemCatalogoInput, PostulacionInput, RegistroClienteInput, TiendaInput } from '@/models'
import type { CatalogoFiltro } from './contracts'
import { api } from './index'

/** Las claves incluyen la tienda (o el usuario) de la sesión para aislar la cache. */
function useScope() {
  const s = useSessionStore((st) => st.sesion)
  return s?.tiendaId ?? s?.usuarioId ?? 'anon'
}

export const keys = {
  tiendas: ['tiendas'] as const,
  postulaciones: ['postulaciones'] as const,
  catalogo: (scope: string) => ['catalogo', scope] as const,
  clientes: (scope: string) => ['clientes', scope] as const,
  deuda: (scope: string) => ['deuda', scope] as const,
  plan: (scope: string) => ['plan', scope] as const,
  inicio: (scope: string) => ['inicio', scope] as const,
  miCuenta: (scope: string) => ['mi-cuenta', scope] as const,
}

/* ---------- Admin Sistema ---------- */

/** Público: crear la cuenta de cliente. */
export const useRegistrarCliente = () => useMutation({ mutationFn: (v: RegistroClienteInput) => api.auth.registrarCliente(v) })

/** Público: enviar la solicitud de registro de negocio. */
export const useEnviarPostulacion = () => useMutation({ mutationFn: (v: PostulacionInput) => api.postulaciones.enviar(v) })

export const usePostulaciones = () => useQuery({ queryKey: [...keys.postulaciones, 'list'], queryFn: () => api.postulaciones.list() })

export const usePostulacion = (id: string) => useQuery({ queryKey: [...keys.postulaciones, id], queryFn: () => api.postulaciones.get(id) })

export function useAceptarPostulacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.postulaciones.aceptar(id),
    // Solo la lista: la solicitud atendida ya no existe y su detalle fallaría al refrescarse
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: [...keys.postulaciones, 'list'] }), qc.invalidateQueries({ queryKey: keys.tiendas })]),
  })
}

export function useDenegarPostulacion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, motivo }: { id: string; motivo: string }) => api.postulaciones.denegar(id, motivo),
    onSuccess: () => qc.invalidateQueries({ queryKey: [...keys.postulaciones, 'list'] }),
  })
}

export const useTiendas = (q: string) =>
  useQuery({ queryKey: [...keys.tiendas, 'list', q], queryFn: () => api.tiendas.list(q), placeholderData: keepPreviousData })

export const useTienda = (id: string) => useQuery({ queryKey: [...keys.tiendas, id], queryFn: () => api.tiendas.get(id) })

export function useActualizarTienda(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (v: { tienda: TiendaInput; credenciales?: Credenciales }) => {
      const t = await api.tiendas.update(id, v.tienda)
      return v.credenciales ? api.tiendas.setCredenciales(id, v.credenciales) : t
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.tiendas }),
  })
}

export function useEstadoTienda(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (estado: EstadoTienda) => api.tiendas.setEstado(id, estado),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.tiendas }),
  })
}

/* ---------- Catálogo ---------- */

export function useCatalogo(filtro: CatalogoFiltro) {
  const scope = useScope()
  return useQuery({
    queryKey: [...keys.catalogo(scope), filtro],
    queryFn: () => api.catalogo.list(filtro),
    placeholderData: keepPreviousData,
  })
}

export function useItem(id: string | undefined) {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.catalogo(scope), 'item', id], queryFn: () => api.catalogo.get(id!), enabled: !!id })
}

export function useGuardarItem(id: string | undefined) {
  const qc = useQueryClient()
  const scope = useScope()
  return useMutation({
    mutationFn: (item: ItemCatalogoInput) => (id ? api.catalogo.update(id, item) : api.catalogo.create(item)),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.catalogo(scope) }),
  })
}

export function useEstadoItem() {
  const qc = useQueryClient()
  const scope = useScope()
  return useMutation({
    mutationFn: (v: { id: string; estado: EstadoItem }) => api.catalogo.setEstado(v.id, v.estado),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.catalogo(scope) }),
  })
}

export function useEliminarItem() {
  const qc = useQueryClient()
  const scope = useScope()
  return useMutation({
    mutationFn: (id: string) => api.catalogo.remove(id),
    onSuccess: (_, id) => {
      // El detalle del ítem ya no existe: se descarta sin volver a pedirlo
      qc.removeQueries({ queryKey: [...keys.catalogo(scope), 'item', id] })
      qc.invalidateQueries({ queryKey: keys.catalogo(scope) })
    },
  })
}

/* ---------- Clientes ---------- */

export function useClientes(q: string) {
  const scope = useScope()
  return useQuery({
    queryKey: [...keys.clientes(scope), 'list', q],
    queryFn: () => api.clientes.list(q),
    placeholderData: keepPreviousData,
  })
}

export function useCliente(id: string | undefined) {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.clientes(scope), id], queryFn: () => api.clientes.get(id!), enabled: !!id })
}

export function useComprasCliente(id: string) {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.clientes(scope), id, 'compras'], queryFn: () => api.clientes.listCompras(id) })
}

export function useGuardarCliente(id: string | undefined) {
  const qc = useQueryClient()
  const scope = useScope()
  return useMutation({
    mutationFn: (c: ClienteInput) => (id ? api.clientes.update(id, c) : api.clientes.create(c)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.clientes(scope) })
      qc.invalidateQueries({ queryKey: keys.deuda(scope) })
    },
  })
}

/* ---------- Compras ---------- */

export function useSimular() {
  return useMutation({ mutationFn: (d: CompraDraft) => api.compras.simular(d) })
}

function invalidarOperacion(qc: QueryClient, scope: string) {
  for (const k of [keys.clientes(scope), keys.deuda(scope), keys.plan(scope), keys.inicio(scope), keys.catalogo(scope)]) {
    qc.invalidateQueries({ queryKey: k })
  }
}

export function useRegistrarCompra() {
  const qc = useQueryClient()
  const scope = useScope()
  return useMutation({ mutationFn: (d: CompraDraft) => api.compras.registrar(d), onSuccess: () => invalidarOperacion(qc, scope) })
}

export function usePlan(compraId: string) {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.plan(scope), compraId], queryFn: () => api.compras.getPlan(compraId) })
}

/* ---------- Cobranza ---------- */

export function useCuentasPorCobrar() {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.deuda(scope), 'lista'], queryFn: () => api.cobranza.listCuentasPorCobrar() })
}

export function useDeuda(clienteId: string) {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.deuda(scope), clienteId], queryFn: () => api.cobranza.getDeuda(clienteId) })
}

export function useEstadoCuenta(clienteId: string) {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.deuda(scope), clienteId, 'estado'], queryFn: () => api.cobranza.getEstadoCuenta(clienteId) })
}

export function usePreviewPago(clienteId: string) {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.deuda(scope), clienteId, 'preview'], queryFn: () => api.cobranza.previewPago(clienteId) })
}

export function useRegistrarPago() {
  const qc = useQueryClient()
  const scope = useScope()
  return useMutation({
    mutationFn: (clienteId: string) => api.cobranza.registrarPago(clienteId),
    onSuccess: () => invalidarOperacion(qc, scope),
  })
}

export function usePago(pagoId: string) {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.deuda(scope), 'pago', pagoId], queryFn: () => api.cobranza.getPago(pagoId) })
}

export function useResumenNegocio() {
  const scope = useScope()
  return useQuery({ queryKey: keys.inicio(scope), queryFn: () => api.inicio.resumen() })
}

/* ---------- Cliente ---------- */

export function useMiResumen() {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.miCuenta(scope), 'resumen'], queryFn: () => api.miCuenta.resumen() })
}

export function useMisCompras() {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.miCuenta(scope), 'compras'], queryFn: () => api.miCuenta.compras() })
}

export function useMisPlanes() {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.miCuenta(scope), 'planes'], queryFn: () => api.miCuenta.planes() })
}

export function useMiEstadoCuenta() {
  const scope = useScope()
  return useQuery({ queryKey: [...keys.miCuenta(scope), 'estado'], queryFn: () => api.miCuenta.estadoCuenta() })
}
