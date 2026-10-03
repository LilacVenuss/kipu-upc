import type { Cliente, Compra, CondicionesFinancieras, Cuota, ItemCatalogo, Pago, PostulacionInput, Postulacion, Rol, Tienda } from '@/models'

/** Estructuras internas del mock. No forman parte del contrato. */

export interface MockUsuario {
  id: string
  usuario: string
  password: string
  nombre: string
  rol: Rol
  /** Solo ADMIN_NEGOCIO. El CLIENTE ve los registros de todas las tiendas con su DNI (`usuario`). */
  tiendaId?: string
  /** Datos de contacto del registro (cliente) o de la postulación (admin de negocio) */
  correo?: string
  celular?: string
  fechaNacimiento?: string
}

export interface MockCargos {
  /** Interés moratorio acumulado pendiente */
  mora: string
  diasMora: number
}

export type MockCliente = Omit<Cliente, 'deuda' | 'creditoDisponible' | 'estado' | 'cumplido'> & {
  tiendaId: string
  cargos: MockCargos
}

export type MockItem = ItemCatalogo & { tiendaId: string }

export type MockCompra = Compra & {
  tiendaId: string
  /** Copia de las condiciones del cliente al registrar la compra: editarlas después no cambia compras pasadas */
  condiciones?: CondicionesFinancieras
  /** Guardado al registrar: datos devueltos por la simulación */
  fechaCorte: string
  fechaPago: string
  periodoGracia: number
  cuota: string
  /** En meses: interés del período previo capitalizado (las compras de la semilla no lo tienen) */
  interesPrevio?: string
  cronograma: Omit<Cuota, 'estado'>[]
  cuotasPagadas: number
}

export type MockPago = Pago & { tiendaId: string }

/** La contraseña se guarda con la solicitud para crear el acceso al aceptarla. */
export type MockPostulacion = Postulacion & Pick<PostulacionInput, 'password'>

export interface MockDb {
  version: number
  seq: number
  usuarios: MockUsuario[]
  tiendas: Tienda[]
  items: MockItem[]
  clientes: MockCliente[]
  compras: MockCompra[]
  pagos: MockPago[]
  postulaciones: MockPostulacion[]
}

export const DB_VERSION = 10

function isoOffset(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const sinCargos: MockCargos = { mora: '0.00', diasMora: 0 }

export function createSeed(): MockDb {
  return {
    version: DB_VERSION,
    seq: 100,
    usuarios: [
      { id: 'u-admin', usuario: '10203040', password: 'kipu123', nombre: 'Administrador', rol: 'ADMIN_SISTEMA' },
      { id: 'u-rosa', usuario: '41526374', password: 'kipu123', nombre: 'Rosa Huamán', rol: 'ADMIN_NEGOCIO', tiendaId: 't-1' },
      { id: 'u-estilo', usuario: '42635187', password: 'kipu123', nombre: 'Carla Mendoza', rol: 'ADMIN_NEGOCIO', tiendaId: 't-2' },
      { id: 'u-huerto', usuario: '43718296', password: 'kipu123', nombre: 'Pedro Salas', rol: 'ADMIN_NEGOCIO', tiendaId: 't-3' },
      { id: 'u-c1', usuario: '45678912', password: 'kipu123', nombre: 'Juan Pérez', rol: 'CLIENTE' },
      { id: 'u-c2', usuario: '70123456', password: 'kipu123', nombre: 'María Quispe', rol: 'CLIENTE' },
      { id: 'u-c3', usuario: '41234567', password: 'kipu123', nombre: 'Luis Ramos', rol: 'CLIENTE' },
      { id: 'u-c4', usuario: '46789123', password: 'kipu123', nombre: 'Ana Torres', rol: 'CLIENTE' },
      // Cada admin tiene también su cuenta de cliente (mismo DNI y contraseña): al ingresar elige el rol
      { id: 'u-c5', usuario: '41526374', password: 'kipu123', nombre: 'Rosa Huamán', rol: 'CLIENTE' },
      { id: 'u-c6', usuario: '42635187', password: 'kipu123', nombre: 'Carla Mendoza', rol: 'CLIENTE' },
      { id: 'u-c7', usuario: '43718296', password: 'kipu123', nombre: 'Pedro Salas', rol: 'CLIENTE' },
    ],
    tiendas: [
      { id: 't-1', nombre: 'Bodega Doña Rosa', rubro: 'Bodega', ruc: '10456789123', correo: 'rosa.huaman@correo.com', ciudad: 'Lima', distrito: 'Los Olivos', direccion: 'Jr. Los Olivos 245', telefono: '987654321', estado: 'ACTIVA', adminUsuario: '41526374' },
      { id: 't-2', nombre: 'Peluquería Estilo', rubro: 'Peluquería', correo: 'carla.mendoza@correo.com', ciudad: 'Trujillo', distrito: 'Trujillo', direccion: 'Av. Grau 1180', telefono: '956123478', estado: 'ACTIVA', adminUsuario: '42635187' },
      { id: 't-3', nombre: 'Frutería El Huerto', rubro: 'Frutería', ciudad: 'Lima', distrito: 'Cercado de Lima', direccion: 'Mercado Central, puesto 38', estado: 'INACTIVA', adminUsuario: '43718296' },
    ],
    items: [
      { tiendaId: 't-1', id: 'i-1', tipo: 'PRODUCTO', nombre: 'Arroz extra', marca: 'Costeño', unidadMedida: 'Bolsa 5 kg', proveedor: 'Distribuidora Norte', precioContado: '22.50', precioCredito: '24.00', stock: 18, modalidades: ['AL_CORTE', 'EN_MESES'], estado: 'ACTIVO' },
      { tiendaId: 't-1', id: 'i-2', tipo: 'PRODUCTO', nombre: 'Aceite vegetal', marca: 'Primor', unidadMedida: 'Botella 1 L', precioContado: '9.90', precioCredito: '10.80', stock: 24, modalidades: ['AL_CORTE', 'EN_MESES'], estado: 'ACTIVO' },
      { tiendaId: 't-1', id: 'i-3', tipo: 'PRODUCTO', nombre: 'Leche evaporada', marca: 'Gloria', unidadMedida: 'Lata 400 g', precioContado: '4.20', precioCredito: '4.60', stock: 48, modalidades: ['AL_CORTE'], estado: 'ACTIVO' },
      { tiendaId: 't-1', id: 'i-4', tipo: 'PRODUCTO', nombre: 'Azúcar rubia', marca: 'Cartavio', unidadMedida: 'Bolsa 1 kg', precioContado: '4.50', precioCredito: '5.00', stock: 0, modalidades: ['AL_CORTE'], estado: 'ACTIVO' },
      { tiendaId: 't-1', id: 'i-5', tipo: 'PRODUCTO', nombre: 'Detergente', marca: 'Bolívar', unidadMedida: 'Bolsa 2 kg', precioContado: '27.90', precioCredito: '29.90', stock: 7, modalidades: ['AL_CORTE', 'EN_MESES'], estado: 'ACTIVO' },
      { tiendaId: 't-1', id: 'i-6', tipo: 'PRODUCTO', nombre: 'Gaseosa', marca: 'Inca Kola', unidadMedida: 'Botella 3 L', precioContado: '12.00', precioCredito: '13.00', stock: 12, modalidades: ['AL_CORTE'], estado: 'INACTIVO' },
      { tiendaId: 't-1', id: 'i-7', tipo: 'SERVICIO', nombre: 'Recarga de gas', descripcion: 'Balón de 10 kg a domicilio', proveedor: 'Solgas', precioContado: '48.00', precioCredito: '52.00', modalidades: ['AL_CORTE', 'EN_MESES'], estado: 'ACTIVO' },
      { tiendaId: 't-2', id: 'i-8', tipo: 'SERVICIO', nombre: 'Corte de cabello', precioContado: '25.00', precioCredito: '28.00', modalidades: ['AL_CORTE'], estado: 'ACTIVO' },
      { tiendaId: 't-2', id: 'i-9', tipo: 'SERVICIO', nombre: 'Tinte completo', descripcion: 'Incluye lavado y secado', precioContado: '120.00', precioCredito: '130.00', modalidades: ['AL_CORTE', 'EN_MESES'], estado: 'ACTIVO' },
      { tiendaId: 't-2', id: 'i-10', tipo: 'PRODUCTO', nombre: 'Shampoo reparador', marca: 'Sedal', unidadMedida: 'Frasco 340 ml', precioContado: '16.50', precioCredito: '18.00', stock: 9, modalidades: ['AL_CORTE'], estado: 'ACTIVO' },
    ],
    clientes: [
      {
        tiendaId: 't-1', id: 'c-1', nombre: 'Juan Pérez', nombres: 'Juan', apellidos: 'Pérez', fechaNacimiento: '1988-03-14', documento: '45678912', telefono: '912345678', direccion: 'Jr. Los Olivos 210',
        condiciones: { moneda: 'PEN', tipoTasa: 'EFECTIVA', periodoTasa: 'ANUAL', tasa: '24.0000000', tipoTasaMoratoria: 'EFECTIVA', periodoTasaMoratoria: 'ANUAL', tasaMoratoria: '5.0000000', limiteCredito: '500.00', maxMeses: 6, diaCorte: 25, diaPago: 5 },
        cargos: { mora: '2.15', diasMora: 12 },
      },
      {
        tiendaId: 't-1', id: 'c-2', nombre: 'María Quispe', nombres: 'María', apellidos: 'Quispe', fechaNacimiento: '1992-11-02', documento: '70123456', telefono: '934567812', direccion: 'Av. Túpac Amaru 1320',
        condiciones: { moneda: 'PEN', tipoTasa: 'NOMINAL', periodoTasa: 'ANUAL', capitalizacion: 'MENSUAL', tasa: '18.0000000', tipoTasaMoratoria: 'EFECTIVA', periodoTasaMoratoria: 'ANUAL', tasaMoratoria: '4.5000000', limiteCredito: '800.00', maxMeses: 12, diaCorte: 20, diaPago: 1 },
        cargos: { mora: '0.00', diasMora: 0 },
      },
      {
        tiendaId: 't-1', id: 'c-3', nombre: 'Luis Ramos', nombres: 'Luis', apellidos: 'Ramos', fechaNacimiento: '1979-07-21', documento: '41234567', telefono: '998877665',
        condiciones: { moneda: 'PEN', tipoTasa: 'EFECTIVA', periodoTasa: 'MENSUAL', tasa: '1.5000000', tipoTasaMoratoria: 'EFECTIVA', periodoTasaMoratoria: 'MENSUAL', tasaMoratoria: '0.4000000', limiteCredito: '300.00', maxMeses: 3, diaCorte: 28, diaPago: 10 },
        cargos: sinCargos,
      },
      {
        tiendaId: 't-2', id: 'c-4', nombre: 'Ana Torres', nombres: 'Ana', apellidos: 'Torres', fechaNacimiento: '1995-05-30', documento: '46789123', telefono: '945612378',
        condiciones: { moneda: 'PEN', tipoTasa: 'EFECTIVA', periodoTasa: 'ANUAL', tasa: '20.0000000', tipoTasaMoratoria: 'EFECTIVA', periodoTasaMoratoria: 'ANUAL', tasaMoratoria: '3.0000000', limiteCredito: '400.00', maxMeses: 4, diaCorte: 15, diaPago: 25 },
        cargos: sinCargos,
      },
      // Juan Pérez también le debe a la Peluquería Estilo
      {
        tiendaId: 't-2', id: 'c-5', nombre: 'Juan Pérez', nombres: 'Juan', apellidos: 'Pérez', fechaNacimiento: '1988-03-14', documento: '45678912', telefono: '912345678',
        condiciones: { moneda: 'PEN', tipoTasa: 'EFECTIVA', periodoTasa: 'ANUAL', tasa: '20.0000000', tipoTasaMoratoria: 'EFECTIVA', periodoTasaMoratoria: 'ANUAL', tasaMoratoria: '3.0000000', limiteCredito: '300.00', maxMeses: 4, diaCorte: 15, diaPago: 25 },
        cargos: sinCargos,
      },
      {
        tiendaId: 't-2', id: 'c-6', nombre: 'Rosa Huamán', nombres: 'Rosa', apellidos: 'Huamán', fechaNacimiento: '1975-09-08', documento: '41526374', telefono: '987654321',
        condiciones: { moneda: 'PEN', tipoTasa: 'EFECTIVA', periodoTasa: 'ANUAL', tasa: '20.0000000', tipoTasaMoratoria: 'EFECTIVA', periodoTasaMoratoria: 'ANUAL', tasaMoratoria: '3.0000000', limiteCredito: '250.00', maxMeses: 4, diaCorte: 15, diaPago: 25 },
        cargos: sinCargos,
      },
    ],
    compras: [
      {
        tiendaId: 't-1', id: 'k-1', clienteId: 'c-1', fecha: isoOffset(-52), moneda: 'PEN', modalidad: 'AL_CORTE', estado: 'VIGENTE',
        items: [
          { itemId: 'i-1', nombre: 'Arroz extra', tipo: 'PRODUCTO', cantidad: 2, precioCredito: '24.00', subtotal: '48.00' },
          { itemId: 'i-2', nombre: 'Aceite vegetal', tipo: 'PRODUCTO', cantidad: 3, precioCredito: '10.80', subtotal: '32.40' },
        ],
        total: '80.40', fechaCorte: isoOffset(-40), fechaPago: isoOffset(-12), periodoGracia: 12, cuota: '86.80', cuotasPagadas: 0,
        cronograma: [{ numero: 1, fechaVencimiento: isoOffset(-12), cuota: '86.80', interes: '6.40', amortizacion: '80.40', saldo: '0.00' }],
      },
      {
        tiendaId: 't-1', id: 'k-2', clienteId: 'c-1', fecha: isoOffset(-20), moneda: 'PEN', modalidad: 'AL_CORTE', estado: 'VIGENTE',
        items: [{ itemId: 'i-7', nombre: 'Recarga de gas', tipo: 'SERVICIO', cantidad: 1, precioCredito: '52.00', subtotal: '52.00' }],
        total: '52.00', fechaCorte: isoOffset(6), fechaPago: isoOffset(16), periodoGracia: 26, cuota: '52.00', cuotasPagadas: 0,
        cronograma: [{ numero: 1, fechaVencimiento: isoOffset(16), cuota: '52.00', interes: '0.00', amortizacion: '52.00', saldo: '0.00' }],
      },
      {
        tiendaId: 't-1', id: 'k-3', clienteId: 'c-2', fecha: isoOffset(-8), moneda: 'PEN', modalidad: 'EN_MESES', plazo: 3, estado: 'VIGENTE',
        items: [
          { itemId: 'i-5', nombre: 'Detergente', tipo: 'PRODUCTO', cantidad: 4, precioCredito: '29.90', subtotal: '119.60' },
          { itemId: 'i-1', nombre: 'Arroz extra', tipo: 'PRODUCTO', cantidad: 5, precioCredito: '24.00', subtotal: '120.00' },
        ],
        total: '239.60', fechaCorte: isoOffset(12), fechaPago: isoOffset(24), periodoGracia: 20, cuota: '83.46', cuotasPagadas: 0,
        cronograma: [
          { numero: 1, fechaVencimiento: isoOffset(24), cuota: '83.46', interes: '3.59', amortizacion: '79.87', saldo: '159.73' },
          { numero: 2, fechaVencimiento: isoOffset(54), cuota: '83.46', interes: '3.59', amortizacion: '79.87', saldo: '79.86' },
          { numero: 3, fechaVencimiento: isoOffset(84), cuota: '83.45', interes: '3.59', amortizacion: '79.86', saldo: '0.00' },
        ],
      },
      // Luis Ramos ya pagó su deuda: cliente cumplido
      {
        tiendaId: 't-1', id: 'k-6', clienteId: 'c-3', fecha: isoOffset(-70), moneda: 'PEN', modalidad: 'AL_CORTE', estado: 'PAGADA',
        items: [{ itemId: 'i-1', nombre: 'Arroz extra', tipo: 'PRODUCTO', cantidad: 1, precioCredito: '24.00', subtotal: '24.00' }],
        total: '24.00', fechaCorte: isoOffset(-50), fechaPago: isoOffset(-40), periodoGracia: 20, cuota: '24.00', cuotasPagadas: 1,
        cronograma: [{ numero: 1, fechaVencimiento: isoOffset(-40), cuota: '24.00', interes: '0.00', amortizacion: '24.00', saldo: '0.00' }],
      },
      {
        tiendaId: 't-2', id: 'k-4', clienteId: 'c-5', fecha: isoOffset(-5), moneda: 'PEN', modalidad: 'AL_CORTE', estado: 'VIGENTE',
        items: [{ itemId: 'i-8', nombre: 'Corte de cabello', tipo: 'SERVICIO', cantidad: 1, precioCredito: '28.00', subtotal: '28.00' }],
        total: '28.00', fechaCorte: isoOffset(10), fechaPago: isoOffset(20), periodoGracia: 15, cuota: '28.00', cuotasPagadas: 0,
        cronograma: [{ numero: 1, fechaVencimiento: isoOffset(20), cuota: '28.00', interes: '0.00', amortizacion: '28.00', saldo: '0.00' }],
      },
      {
        tiendaId: 't-2', id: 'k-5', clienteId: 'c-6', fecha: isoOffset(-3), moneda: 'PEN', modalidad: 'AL_CORTE', estado: 'VIGENTE',
        items: [{ itemId: 'i-10', nombre: 'Shampoo reparador', tipo: 'PRODUCTO', cantidad: 2, precioCredito: '18.00', subtotal: '36.00' }],
        total: '36.00', fechaCorte: isoOffset(12), fechaPago: isoOffset(22), periodoGracia: 15, cuota: '36.00', cuotasPagadas: 0,
        cronograma: [{ numero: 1, fechaVencimiento: isoOffset(22), cuota: '36.00', interes: '0.00', amortizacion: '36.00', saldo: '0.00' }],
      },
    ],
    pagos: [],
    postulaciones: [
      {
        id: 'p-1', fecha: isoOffset(-2), nombres: 'Miguel Ángel', apellidos: 'Torres Vega', dni: '44556677', correo: 'miguel.torres@correo.com', celular: '912345678',
        negocio: 'Panadería San Miguel', ruc: '10445566771', rubro: 'Panadería', ciudad: 'Lima', distrito: 'San Miguel', direccion: 'Av. La Marina 1520', password: 'kipu123',
      },
      {
        id: 'p-2', fecha: isoOffset(-1), nombres: 'Lucía', apellidos: 'Flores Quispe', dni: '47881122', correo: 'lucia.flores@correo.com', celular: '998877665',
        negocio: 'Frutería La Cosecha', rubro: 'Frutería', ciudad: 'Arequipa', distrito: 'Cayma', direccion: 'Calle Bolognesi 310', password: 'kipu123',
      },
      {
        id: 'p-3', fecha: isoOffset(0), nombres: 'Jorge', apellidos: 'Ramírez Soto', dni: '40998877', correo: 'jorge.ramirez@correo.com', celular: '955443322',
        negocio: 'Pollería El Buen Sabor', rubro: 'Pollería', ciudad: 'Lima', distrito: 'Los Olivos', direccion: 'Jr. Las Begonias 845', password: 'kipu123',
      },
    ],
  }
}
