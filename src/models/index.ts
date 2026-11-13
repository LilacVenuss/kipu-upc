/** Monto decimal con 2 decimales, siempre como string para no perder precisión. Ej: "123.45" */
export type Money = string
/** Tasa en porcentaje con al menos 7 decimales, como string. Ej: "2.5000000" = 2.5 % */
export type Rate = string
/** Fecha ISO sin hora. Ej: "2026-09-29" */
export type ISODate = string

export type Rol = 'ADMIN_SISTEMA' | 'ADMIN_NEGOCIO' | 'CLIENTE'

export interface Sesion {
  usuarioId: string
  nombre: string
  rol: Rol
  token: string
  tiendaId?: string
}

export interface Credenciales {
  usuario: string
  password: string
  /** Token del captcha (Cloudflare Turnstile); cada token sirve una sola vez */
  captcha?: string
  /** Solo si el mismo DNI tiene cuenta de negocio y de cliente con esa contraseña */
  rol?: Rol
}

/** Cuenta de cliente creada por el propio cliente. Las tiendas lo registran después con su DNI. */
export interface RegistroClienteInput {
  dni: string
  nombres: string
  apellidos: string
  fechaNacimiento: ISODate
  correo: string
  celular: string
  password: string
  captcha?: string
}

/* ---------- Tiendas ---------- */

export type EstadoTienda = 'ACTIVA' | 'INACTIVA'

export interface Tienda {
  id: string
  nombre: string
  rubro: string
  ruc?: string
  /** Correo del responsable (avisos de la plataforma) */
  correo?: string
  ciudad?: string
  distrito?: string
  direccion?: string
  telefono?: string
  estado: EstadoTienda
  adminUsuario: string
}

export type TiendaInput = Omit<Tienda, 'id' | 'estado' | 'adminUsuario'>

/* ---------- Postulaciones (solicitudes de registro de negocio) ---------- */

export interface Postulacion {
  id: string
  /** Fecha en que se envió la solicitud */
  fecha: ISODate
  nombres: string
  apellidos: string
  dni: string
  correo: string
  celular: string
  negocio: string
  ruc?: string
  rubro: string
  ciudad: string
  distrito: string
  direccion: string
}

export type PostulacionInput = Omit<Postulacion, 'id' | 'fecha'> & { password: string; captcha?: string }

/* ---------- Productos y servicios ---------- */

export type ModalidadCredito = 'AL_CORTE' | 'EN_MESES'
export type EstadoItem = 'ACTIVO' | 'INACTIVO'
export type TipoItem = 'PRODUCTO' | 'SERVICIO'

interface ItemBase {
  id: string
  imagenUrl?: string
  nombre: string
  descripcion?: string
  proveedor?: string
  precioContado: Money
  precioCredito: Money
  modalidades: ModalidadCredito[]
  estado: EstadoItem
}

export interface Producto extends ItemBase {
  tipo: 'PRODUCTO'
  marca?: string
  unidadMedida: string
  stock: number
}

export interface Servicio extends ItemBase {
  tipo: 'SERVICIO'
}

export type ItemCatalogo = Producto | Servicio
export type ItemCatalogoInput = Omit<Producto, 'id'> | Omit<Servicio, 'id'>

/* ---------- Clientes ---------- */

export type Moneda = 'PEN'
export type TipoTasa = 'NOMINAL' | 'EFECTIVA'
export type PeriodoTasa = 'ANUAL' | 'MENSUAL'
export type Capitalizacion = 'DIARIA' | 'MENSUAL'

export interface CondicionesFinancieras {
  moneda: Moneda
  tipoTasa: TipoTasa
  periodoTasa: PeriodoTasa
  /** Solo aplica a tasa nominal */
  capitalizacion?: Capitalizacion
  tasa: Rate
  /** La tasa moratoria también puede ser nominal o efectiva, con su propio período */
  tipoTasaMoratoria: TipoTasa
  periodoTasaMoratoria: PeriodoTasa
  /** Solo aplica a tasa moratoria nominal */
  capitalizacionMoratoria?: Capitalizacion
  tasaMoratoria: Rate
  limiteCredito: Money
  maxMeses: number
  /** Día del mes (1–28) */
  diaCorte: number
  /** Día del mes (1–28) */
  diaPago: number
}

export type EstadoCliente = 'AL_DIA' | 'CON_DEUDA' | 'EN_MORA'

export interface Cliente {
  id: string
  /** Nombre completo para mostrar: nombres + apellidos */
  nombre: string
  nombres: string
  apellidos: string
  fechaNacimiento: ISODate
  documento: string
  telefono?: string
  direccion?: string
  condiciones: CondicionesFinancieras
  deuda: Money
  creditoDisponible: Money
  estado: EstadoCliente
  /** Al día y ya terminó de pagar al menos una deuda en esta tienda (se marca con estrella) */
  cumplido: boolean
}

export type ClienteInput = Pick<Cliente, 'nombres' | 'apellidos' | 'fechaNacimiento' | 'documento' | 'telefono' | 'direccion' | 'condiciones'>

/* ---------- Compras ---------- */

export interface CompraItem {
  itemId: string
  nombre: string
  tipo: TipoItem
  cantidad: number
  precioCredito: Money
  subtotal: Money
}

export interface CompraDraft {
  clienteId: string
  /** Cliente registrado dentro de la compra: no existe hasta registrar la compra (entonces se ignora `clienteId`) */
  clienteNuevo?: ClienteInput
  fecha: ISODate
  items: CompraItem[]
  modalidad: ModalidadCredito
  plazoMeses?: number
}

export type EstadoCuota = 'PENDIENTE' | 'PROXIMA' | 'VENCIDA' | 'PAGADA'

export interface Cuota {
  numero: number
  fechaVencimiento: ISODate
  cuota: Money
  interes: Money
  amortizacion: Money
  saldo: Money
  estado: EstadoCuota
}

export interface Simulacion {
  moneda: Moneda
  modalidad: ModalidadCredito
  capital: Money
  tipoTasa: TipoTasa
  periodoTasa: PeriodoTasa
  tasa: Rate
  plazo: number
  fechaCompra: ISODate
  fechaCorte: ISODate
  fechaPago: ISODate
  /** Días comerciales (30/360) entre la compra y la fecha de pago */
  periodoGracia: number
  /** En meses: interés de ese período, capitalizado antes de calcular las cuotas */
  interesPrevio: Money
  /** Interés total de la compra */
  interes: Money
  /** Total a pagar: capital + interés */
  total: Money
  cuota: Money
  cronograma: Cuota[]
}

export type EstadoCompra = 'VIGENTE' | 'PAGADA'

export interface Compra {
  id: string
  clienteId: string
  /** Nombre de la tienda: solo en las consultas del cliente, que puede deber a varias */
  tienda?: string
  fecha: ISODate
  items: CompraItem[]
  total: Money
  moneda: Moneda
  modalidad: ModalidadCredito
  plazo?: number
  estado: EstadoCompra
}

export interface PlanPagos {
  compra: Compra
  resumen: Simulacion
}

/* ---------- Deuda, estado de cuenta y pagos ---------- */

export interface DesgloseDeuda {
  clienteId: string
  moneda: Moneda
  capital: Money
  interesCompensatorio: Money
  interesMoratorio: Money
  diasMora: number
  total: Money
}

export interface CuentaPorCobrar {
  cliente: Pick<Cliente, 'id' | 'nombre' | 'documento' | 'estado'>
  moneda: Moneda
  total: Money
  diasMora: number
}

export interface EstadoCuenta {
  cliente: Pick<Cliente, 'id' | 'nombre' | 'documento'>
  moneda: Moneda
  fechaCorte: ISODate
  fechaPago: ISODate
  compras: Compra[]
  totalCompras: Money
  intereses: Money
  mora: Money
  total: Money
}

export type ConceptoPago = 'MORA' | 'INTERES' | 'CAPITAL'

export interface LineaPago {
  concepto: ConceptoPago
  monto: Money
}

export interface PagoPreview {
  clienteId: string
  moneda: Moneda
  /** Siempre en el orden Mora → Interés compensatorio → Capital */
  orden: LineaPago[]
  total: Money
}

export interface Pago {
  id: string
  clienteId: string
  clienteNombre: string
  fecha: ISODate
  moneda: Moneda
  aplicado: LineaPago[]
  total: Money
}

/* ---------- Resúmenes ---------- */

export interface ProximoPago {
  clienteId: string
  cliente: string
  /** Cuota que vence */
  monto: Money
  fecha: ISODate
}

export interface ResumenNegocio {
  /** Tienda de la sesión, para el saludo del inicio */
  tienda: Pick<Tienda, 'nombre' | 'rubro'>
  moneda: Moneda
  porCobrar: Money
  clientesEnMora: number
  comprasHoy: number
  /** Próxima cuota de cada cliente (hoy o después), de la más cercana a la más lejana */
  proximosPagos: ProximoPago[]
}

/** Lo que el cliente tiene con una tienda que lo registró con su DNI. */
export interface CuentaEnTienda {
  cliente: Cliente
  tienda: Pick<Tienda, 'nombre' | 'rubro' | 'direccion' | 'distrito' | 'ciudad' | 'telefono'>
  proximoPago?: ISODate
}

export interface ResumenCliente {
  /** Una por cada tienda que registró al cliente; vacío si ninguna lo hizo aún */
  cuentas: CuentaEnTienda[]
}

export type EstadoCuentaTienda = EstadoCuenta & { tienda: string }

/* ---------- Errores ---------- */

export class ApiError extends Error {
  readonly code: string
  readonly fieldErrors?: Record<string, string>
  constructor(code: string, message: string, fieldErrors?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.fieldErrors = fieldErrors
  }
}
