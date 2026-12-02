/**
 * Contratos que el frontend espera consumir.
 * No son endpoints: la implementación mock y la futura implementación HTTP cumplen estas interfaces.
 * La tienda y el cliente se resuelven desde la sesión, nunca se envían desde la UI.
 */
import type {
  CatalogoFiltro,
} from './filters'
import type {
  Cliente,
  ClienteInput,
  Compra,
  CompraDraft,
  Credenciales,
  CuentaPorCobrar,
  DesgloseDeuda,
  EstadoCuenta,
  EstadoCuentaTienda,
  EstadoItem,
  EstadoTienda,
  ItemCatalogo,
  Postulacion,
  PostulacionInput,
  ItemCatalogoInput,
  Pago,
  PagoPreview,
  PlanPagos,
  RegistroClienteInput,
  ResumenCliente,
  ResumenNegocio,
  Sesion,
  Simulacion,
  Tienda,
  TiendaInput,
} from '@/models'

export type { CatalogoFiltro }

export interface AuthService {
  /**
   * Primer paso del ingreso: nunca devuelve sesión. Con DNI y contraseña correctos envía un código al correo y falla con
   * CODIGO_ENVIADO (`fieldErrors.correo`: correo enmascarado). Falla con ELEGIR_ROL si el DNI tiene cuenta de negocio y
   * de cliente con esa contraseña y no se indicó `rol`.
   */
  login(credenciales: Credenciales): Promise<never>
  /** Segundo paso: con el código del correo abre la sesión. CODIGO_INVALIDO (quedan intentos) o CODIGO_VENCIDO (volver a ingresar). */
  verificarIngreso(dni: string, codigo: string): Promise<Sesion>
  /** Otro código para el mismo intento de ingreso (uno por minuto); devuelve el correo enmascarado. */
  reenviarCodigoIngreso(dni: string): Promise<{ correo: string }>
  /**
   * Público. Un DNI solo puede tener una cuenta de cliente (sí puede ser además admin de una tienda).
   * Envía un código de 6 dígitos al correo; no puede ingresar hasta confirmarlo (login falla con CORREO_SIN_CONFIRMAR).
   * Devuelve el correo enmascarado.
   */
  registrarCliente(input: RegistroClienteInput): Promise<{ correo: string }>
  /** Público. Confirma el correo de la cuenta de ese DNI con el código recibido. */
  verificarCorreo(dni: string, codigo: string): Promise<void>
  /** Público. Envía otro código (máx. uno por minuto); devuelve el correo enmascarado. */
  reenviarCodigo(dni: string): Promise<{ correo: string }>
  /** Público. Envía el enlace para cambiar la contraseña al correo de ese DNI; devuelve el correo enmascarado (r***a@gmail.com). */
  recuperar(dni: string, redirectTo: string, captcha?: string): Promise<{ correo: string }>
  /** Con la sesión que abre el enlace de recuperación: fija la nueva contraseña (vale para todos sus roles). */
  cambiarPassword(password: string): Promise<void>
  logout(): Promise<void>
}

/** Solicitudes de registro de negocio: se envían sin sesión y las revisa el Admin Sistema. */
export interface PostulacionesService {
  /** Público (sin sesión). Falla si el DNI ya tiene cuenta o una solicitud pendiente. */
  enviar(input: PostulacionInput): Promise<void>
  list(): Promise<Postulacion[]>
  get(id: string): Promise<Postulacion>
  /** Crea la tienda y el acceso del responsable (ingresa con su DNI) y quita la solicitud. */
  aceptar(id: string): Promise<Tienda>
  /** Quita la solicitud y avisa al responsable por correo con el motivo (10 a 500 caracteres). */
  denegar(id: string, motivo: string): Promise<void>
}

export interface TiendasService {
  list(q?: string): Promise<Tienda[]>
  get(id: string): Promise<Tienda>
  create(tienda: TiendaInput, credenciales: Credenciales): Promise<Tienda>
  update(id: string, tienda: TiendaInput): Promise<Tienda>
  setEstado(id: string, estado: EstadoTienda): Promise<Tienda>
  setCredenciales(id: string, credenciales: Credenciales): Promise<Tienda>
}

export interface CatalogoService {
  list(filtro: CatalogoFiltro): Promise<ItemCatalogo[]>
  get(id: string): Promise<ItemCatalogo>
  create(item: ItemCatalogoInput): Promise<ItemCatalogo>
  update(id: string, item: ItemCatalogoInput): Promise<ItemCatalogo>
  setEstado(id: string, estado: EstadoItem): Promise<ItemCatalogo>
  /** Las compras ya registradas conservan el nombre y precio del ítem. */
  remove(id: string): Promise<void>
}

export interface ClientesService {
  list(q?: string): Promise<Cliente[]>
  get(id: string): Promise<Cliente>
  create(cliente: ClienteInput): Promise<Cliente>
  update(id: string, cliente: ClienteInput): Promise<Cliente>
  listCompras(clienteId: string): Promise<Compra[]>
}

export interface ComprasService {
  /** El cálculo (método francés, conversión de tasas, gracia) vive en la lógica de negocio. */
  simular(draft: CompraDraft): Promise<Simulacion>
  registrar(draft: CompraDraft): Promise<Compra>
  getPlan(compraId: string): Promise<PlanPagos>
}

export interface CobranzaService {
  listCuentasPorCobrar(): Promise<CuentaPorCobrar[]>
  getDeuda(clienteId: string): Promise<DesgloseDeuda>
  getEstadoCuenta(clienteId: string): Promise<EstadoCuenta>
  previewPago(clienteId: string): Promise<PagoPreview>
  /** Pago total: no existen pagos parciales. */
  registrarPago(clienteId: string): Promise<Pago>
  getPago(pagoId: string): Promise<Pago>
}

export interface InicioService {
  resumen(): Promise<ResumenNegocio>
}

/** Consultas del rol Cliente: todo lo que las tiendas registraron con su DNI. */
export interface MiCuentaService {
  resumen(): Promise<ResumenCliente>
  compras(): Promise<Compra[]>
  planes(): Promise<PlanPagos[]>
  /** Uno por tienda */
  estadoCuenta(): Promise<EstadoCuentaTienda[]>
}

export interface Api {
  auth: AuthService
  tiendas: TiendasService
  postulaciones: PostulacionesService
  catalogo: CatalogoService
  clientes: ClientesService
  compras: ComprasService
  cobranza: CobranzaService
  inicio: InicioService
  miCuenta: MiCuentaService
}
