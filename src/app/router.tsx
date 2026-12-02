import { CalendarRange, FileText, Home, Package, ShoppingBag, User, Users } from 'lucide-react'
import { createBrowserRouter, Navigate, Outlet } from 'react-router'
import CodigoIngresoPage from '@/features/auth/CodigoIngresoPage'
import LoginPage from '@/features/auth/LoginPage'
import IntroPage from '@/features/auth/intro/IntroPage'
import RegistroClientePage from '@/features/auth/RegistroClientePage'
import RegistroNegocioPage from '@/features/auth/RegistroNegocioPage'
import RecuperarPage from '@/features/auth/RecuperarPage'
import VerificarCorreoPage from '@/features/auth/VerificarCorreoPage'
import RegistroPage from '@/features/auth/RegistroPage'
import RestablecerPage from '@/features/auth/RestablecerPage'
import CatalogItemFormPage from '@/features/business/catalogo/CatalogItemFormPage'
import CatalogoPage from '@/features/business/catalogo/CatalogoPage'
import ClienteFormPage from '@/features/business/clientes/ClienteFormPage'
import ClientesPage from '@/features/business/clientes/ClientesPage'
import DetalleClientePage from '@/features/business/clientes/DetalleClientePage'
import CuentasPorCobrarPage from '@/features/business/cobranza/CuentasPorCobrarPage'
import DetalleDeudaPage from '@/features/business/cobranza/DetalleDeudaPage'
import EstadoCuentaPage from '@/features/business/cobranza/EstadoCuentaPage'
import PagoRegistradoPage from '@/features/business/cobranza/PagoRegistradoPage'
import RegistrarPagoPage from '@/features/business/cobranza/RegistrarPagoPage'
import CompraClientePage from '@/features/business/compra/CompraClientePage'
import CompraItemsPage from '@/features/business/compra/CompraItemsPage'
import CompraModalidadPage from '@/features/business/compra/CompraModalidadPage'
import CompraRegistradaPage from '@/features/business/compra/CompraRegistradaPage'
import CompraSimulacionPage from '@/features/business/compra/CompraSimulacionPage'
import InicioPage from '@/features/business/InicioPage'
import PlanPagosPage from '@/features/business/PlanPagosPage'
import MiCuentaPage from '@/features/client/MiCuentaPage'
import MiEstadoCuentaPage from '@/features/client/MiEstadoCuentaPage'
import MiPlanPage from '@/features/client/MiPlanPage'
import MisComprasPage from '@/features/client/MisComprasPage'
import DetalleTiendaPage from '@/features/system-admin/DetalleTiendaPage'
import DetallePostulacionPage from '@/features/system-admin/DetallePostulacionPage'
import PostulacionesPage from '@/features/system-admin/PostulacionesPage'
import TiendasPage from '@/features/system-admin/TiendasPage'
import { RoleShell, type RouteHandle } from '@/shared/layouts/RoleShell'
import { RedirectHome, RequireAuth, RequireRole } from './guards'

const sinNav: RouteHandle = { hideNav: true }

function NegocioShell() {
  return (
    <RoleShell
      rol="negocio"
      tabs={[
        { to: '/negocio', label: 'Inicio', icon: Home, end: true },
        { to: '/negocio/clientes', label: 'Clientes', icon: Users, tambien: ['/negocio/cobros'] },
        { to: '/negocio/catalogo', label: 'Productos', icon: Package },
      ]}
    />
  )
}

function ClienteShell() {
  return (
    <RoleShell
      rol="cliente"
      tabs={[
        { to: '/cliente', label: 'Mi cuenta', icon: User, end: true },
        { to: '/cliente/compras', label: 'Compras', icon: ShoppingBag },
        { to: '/cliente/plan', label: 'Plan', icon: CalendarRange },
        { to: '/cliente/estado-cuenta', label: 'Estado', icon: FileText },
      ]}
    />
  )
}

export const router = createBrowserRouter([
  { path: '/', element: <IntroPage /> },
  { path: '/bienvenida', element: <Navigate to="/" replace /> },
  { path: '/login', element: <LoginPage /> },
  { path: '/login/codigo', element: <CodigoIngresoPage /> },
  { path: '/registro', element: <RegistroPage /> },
  { path: '/registro/cliente', element: <RegistroClientePage /> },
  { path: '/registro/verificar', element: <VerificarCorreoPage /> },
  { path: '/registro/negocio', element: <RegistroNegocioPage /> },
  { path: '/recuperar', element: <RecuperarPage /> },
  { path: '/restablecer', element: <RestablecerPage /> },
  {
    element: <RequireAuth />,
    children: [

      // Administrador del Sistema
      {
        path: 'sistema',
        element: <RequireRole rol="ADMIN_SISTEMA" />,
        children: [
          { index: true, element: <RedirectHome /> },
          { path: 'tiendas', element: <TiendasPage /> },
          { path: 'tiendas/:tiendaId', element: <DetalleTiendaPage /> },
          { path: 'postulaciones', element: <PostulacionesPage /> },
          { path: 'postulaciones/:postulacionId', element: <DetallePostulacionPage /> },
        ],
      },

      // Administrador del Negocio
      {
        path: 'negocio',
        element: <RequireRole rol="ADMIN_NEGOCIO" />,
        children: [
          {
            element: <NegocioShell />,
            children: [
              { index: true, element: <InicioPage /> },
              { path: 'catalogo', element: <CatalogoPage /> },
              { path: 'catalogo/nuevo', element: <CatalogItemFormPage />, handle: sinNav },
              { path: 'catalogo/:itemId/editar', element: <CatalogItemFormPage />, handle: sinNav },
              { path: 'clientes', element: <ClientesPage /> },
              { path: 'clientes/nuevo', element: <ClienteFormPage />, handle: sinNav },
              { path: 'clientes/:clienteId', element: <DetalleClientePage /> },
              { path: 'clientes/:clienteId/editar', element: <ClienteFormPage />, handle: sinNav },
              {
                path: 'compra',
                element: <Outlet />,
                handle: sinNav,
                children: [
                  { path: 'cliente', element: <CompraClientePage /> },
                  { path: 'items', element: <CompraItemsPage /> },
                  { path: 'modalidad', element: <CompraModalidadPage /> },
                  { path: 'simulacion', element: <CompraSimulacionPage /> },
                  { path: 'registrada/:compraId', element: <CompraRegistradaPage /> },
                ],
              },
              { path: 'compras/:compraId/plan', element: <PlanPagosPage /> },
              { path: 'cobros', element: <CuentasPorCobrarPage /> },
              { path: 'cobros/:clienteId', element: <DetalleDeudaPage /> },
              { path: 'cobros/:clienteId/estado-cuenta', element: <EstadoCuentaPage /> },
              { path: 'cobros/:clienteId/pago', element: <RegistrarPagoPage />, handle: sinNav },
              { path: 'pagos/:pagoId/registrado', element: <PagoRegistradoPage />, handle: sinNav },
            ],
          },
        ],
      },

      // Cliente (solo consulta)
      {
        path: 'cliente',
        element: <RequireRole rol="CLIENTE" />,
        children: [
          {
            element: <ClienteShell />,
            children: [
              { index: true, element: <MiCuentaPage /> },
              { path: 'compras', element: <MisComprasPage /> },
              { path: 'plan', element: <MiPlanPage /> },
              { path: 'estado-cuenta', element: <MiEstadoCuentaPage /> },
            ],
          },
        ],
      },

      { path: '*', element: <RedirectHome /> },
    ],
  },
])
