/**
 * Datos de prueba en Supabase (las mismas cuentas que la versión mock, contraseña kipu123).
 * Usa la service_role: se ejecuta solo en tu PC y la clave nunca se guarda en archivos.
 *
 *   $env:SUPABASE_SERVICE_ROLE_KEY = ((npx supabase projects api-keys --project-ref fhiikgzkbvecmixbcbnd -o json | ConvertFrom-Json) | ? name -eq 'service_role').api_key
 *   node --experimental-strip-types scripts/seed.ts
 *
 * Correos con "+": los códigos del doble factor y los enlaces de recuperación de admin, Rosa y Juan llegan a antuangulo@gmail.com; los de Carla a kipuappsoporte@gmail.com.
 */
import { createClient } from '@supabase/supabase-js'
import { calcularCredito } from '../supabase/functions/_shared/credito.ts'

const URL = 'https://fhiikgzkbvecmixbcbnd.supabase.co'
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!key) throw new Error('Falta SUPABASE_SERVICE_ROLE_KEY (ver instrucciones arriba)')
const db = createClient(URL, key, { auth: { persistSession: false, autoRefreshToken: false } })

function ok<T>(r: { data: T; error: unknown }): T {
  if (r.error) throw r.error
  return r.data
}

const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date())
function dias(n: number) {
  const d = new Date(`${hoy}T12:00:00`)
  d.setDate(d.getDate() + n)
  return d.toISOString().slice(0, 10)
}

if (ok(await db.from('persona').select('dni').eq('dni', '10203040').maybeSingle())) {
  console.log('Los datos de prueba ya existen (DNI 10203040). No se hizo nada.')
  process.exit(0)
}

/* ---------- Personas con cuenta ---------- */

async function persona(dni: string, nombres: string, apellidos: string, correo: string, extra: Record<string, string> = {}) {
  const { data, error } = await db.auth.admin.createUser({ email: correo, password: 'kipu123', email_confirm: true })
  if (error) throw error
  ok(await db.from('persona').insert({ dni, usuario_id: data.user.id, nombres, apellidos, correo, ...extra }))
}

// Los códigos de ingreso de admin, Rosa y Juan van a antuangulo@gmail.com tal cual (correo_codigos)
const codigos = { correo_codigos: 'antuangulo@gmail.com' }
await persona('10203040', 'Admin', 'Sistema', 'antuangulo+admin@gmail.com', codigos)
await persona('41526374', 'Rosa', 'Quispe Huamán', 'antuangulo+rosa@gmail.com', { celular: '987654321', fecha_nacimiento: '1979-05-12', ...codigos })
await persona('42635187', 'Carla', 'Mendoza Ríos', 'kipuappsoporte+carla@gmail.com', { celular: '976543210', fecha_nacimiento: '1990-08-03' })
await persona('45678912', 'Juan', 'Pérez Soto', 'antuangulo+juan@gmail.com', { celular: '912345678', fecha_nacimiento: '1988-03-14', direccion: 'Jr. Los Pinos 145, Surquillo', ...codigos })
// Cliente registrado por la tienda: no tiene cuenta propia
ok(await db.from('persona').insert({ dni: '47258369', nombres: 'Luis', apellidos: 'Ramos Vega', fecha_nacimiento: '1985-11-20', celular: '934567812' }))

/* ---------- Tiendas y cuentas ---------- */

const [bodega, pelu] = ok(
  await db
    .from('tienda')
    .insert([
      { nombre: 'Bodega Doña Rosa', rubro: 'Bodega', ruc: '10415263741', correo: 'kipuappsoporte+rosa@gmail.com', ciudad: 'Lima', distrito: 'Surquillo', direccion: 'Av. Principal 320', telefono: '987654321' },
      { nombre: 'Peluquería Estilo', rubro: 'Peluquería', correo: 'kipuappsoporte+carla@gmail.com', ciudad: 'Lima', distrito: 'Miraflores', direccion: 'Calle Berlín 210', telefono: '976543210' },
    ])
    .select('id'),
) as { id: string }[]

ok(
  await db.from('cuenta').insert([
    { dni: '10203040', rol: 'ADMIN_SISTEMA' },
    { dni: '41526374', rol: 'ADMIN_NEGOCIO', tienda_id: bodega.id },
    { dni: '41526374', rol: 'CLIENTE' },
    { dni: '42635187', rol: 'ADMIN_NEGOCIO', tienda_id: pelu.id },
    { dni: '42635187', rol: 'CLIENTE' },
    { dni: '45678912', rol: 'CLIENTE' },
  ]),
)

/* ---------- Catálogo ---------- */

type Item = { id: string; nombre: string; tipo: string; precio_credito: string }
async function item(tiendaId: string, d: { tipo: 'PRODUCTO' | 'SERVICIO'; nombre: string; contado: string; credito: string; modalidades: string[]; marca?: string; unidad?: string; stock?: number; descripcion?: string }): Promise<Item> {
  const i = ok(
    await db
      .from('item_catalogo')
      .insert({ tienda_id: tiendaId, tipo: d.tipo, nombre: d.nombre, descripcion: d.descripcion, precio_contado: d.contado, precio_credito: d.credito })
      .select('id')
      .single(),
  ) as { id: string }
  if (d.tipo === 'PRODUCTO') ok(await db.from('producto').insert({ item_id: i.id, marca: d.marca, unidad_medida: d.unidad, stock: d.stock }))
  ok(await db.from('item_modalidad').insert(d.modalidades.map((modalidad) => ({ item_id: i.id, modalidad }))))
  return { id: i.id, nombre: d.nombre, tipo: d.tipo, precio_credito: d.credito }
}

const ambas = ['AL_CORTE', 'EN_MESES']
const arroz = await item(bodega.id, { tipo: 'PRODUCTO', nombre: 'Arroz Costeño 5 kg', marca: 'Costeño', unidad: 'bolsa', stock: 30, contado: '22.50', credito: '24.00', modalidades: ambas })
const leche = await item(bodega.id, { tipo: 'PRODUCTO', nombre: 'Leche evaporada', marca: 'Gloria', unidad: 'lata', stock: 48, contado: '3.80', credito: '4.60', modalidades: ambas })
await item(bodega.id, { tipo: 'PRODUCTO', nombre: 'Aceite vegetal 1 L', marca: 'Primor', unidad: 'botella', stock: 8, contado: '9.90', credito: '11.00', modalidades: ['AL_CORTE'] })
await item(bodega.id, { tipo: 'PRODUCTO', nombre: 'Azúcar rubia 1 kg', marca: 'Cartavio', unidad: 'bolsa', stock: 0, contado: '4.20', credito: '4.80', modalidades: ambas })
const corte = await item(pelu.id, { tipo: 'SERVICIO', nombre: 'Corte de cabello', descripcion: 'Lavado incluido', contado: '20.00', credito: '25.00', modalidades: ambas })
const tinte = await item(pelu.id, { tipo: 'SERVICIO', nombre: 'Tinte completo', contado: '60.00', credito: '70.00', modalidades: ambas })

/* ---------- Clientes ---------- */

const condBodega = { moneda: 'PEN', tipo_tasa: 'NOMINAL', periodo_tasa: 'ANUAL', capitalizacion: 'DIARIA', tasa: '18', tipo_tasa_moratoria: 'EFECTIVA', periodo_tasa_moratoria: 'ANUAL', tasa_moratoria: '30', limite_credito: '500', max_meses: 6, dia_corte: 20, dia_pago: 1 }
const condPelu = { moneda: 'PEN', tipo_tasa: 'EFECTIVA', periodo_tasa: 'MENSUAL', tasa: '2.5', tipo_tasa_moratoria: 'EFECTIVA', periodo_tasa_moratoria: 'MENSUAL', tasa_moratoria: '4', limite_credito: '400', max_meses: 4, dia_corte: 5, dia_pago: 15 }

async function cliente(tiendaId: string, dni: string, cond: Record<string, unknown>) {
  return ok(await db.from('cliente').insert({ tienda_id: tiendaId, dni, ...cond }).select('*').single()) as Record<string, unknown> & { id: string }
}
const juanBodega = await cliente(bodega.id, '45678912', condBodega)
const luisBodega = await cliente(bodega.id, '47258369', condBodega)
const juanPelu = await cliente(pelu.id, '45678912', condPelu)
const rosaPelu = await cliente(pelu.id, '41526374', condPelu)

/* ---------- Compras (con el mismo cálculo que la Edge Function) ---------- */

async function comprar(cli: Record<string, unknown> & { id: string }, lineas: [Item, number][], fecha: string, plazo: number | null) {
  const total = lineas.reduce((s, [i, n]) => s + Number(i.precio_credito) * n, 0).toFixed(2)
  const k = { tipoTasa: cli.tipo_tasa, periodoTasa: cli.periodo_tasa, capitalizacion: cli.capitalizacion ?? undefined, tasa: String(cli.tasa), diaCorte: cli.dia_corte, diaPago: cli.dia_pago } as Parameters<typeof calcularCredito>[1]
  const r = calcularCredito(total, k, fecha, plazo)
  const tasas = Object.fromEntries(
    ['tipo_tasa', 'periodo_tasa', 'capitalizacion', 'tasa', 'tipo_tasa_moratoria', 'periodo_tasa_moratoria', 'capitalizacion_moratoria', 'tasa_moratoria'].map((c) => [c, cli[c]]),
  )
  return ok(
    await db.rpc('registrar_compra', {
      p: {
        cliente_id: cli.id,
        compra: { fecha, total, moneda: cli.moneda, modalidad: plazo ? 'EN_MESES' : 'AL_CORTE', plazo, fecha_corte: r.fechaCorte, fecha_pago: r.fechaPago, interes_previo: r.interesPrevio, ...tasas },
        items: lineas.map(([i, cantidad]) => ({ item_id: i.id, nombre: i.nombre, tipo: i.tipo, cantidad, precio_credito: i.precio_credito })),
        cuotas: r.cronograma.map((q) => ({ numero: q.numero, fecha_vencimiento: q.fechaVencimiento, interes: q.interes, amortizacion: q.amortizacion, saldo: q.saldo })),
      },
    }),
  ) as string
}

// Juan en la bodega: compra antigua ya vencida → En mora (no puede comprar ahí) y con interés moratorio
await comprar(juanBodega, [[arroz, 2], [leche, 6]], dias(-75), null)
// Luis: compra ya pagada → cliente cumplido (estrella)
const compraLuis = await comprar(luisBodega, [[leche, 4]], dias(-60), null)
const cuotasLuis = ok(await db.from('cuota').select('interes, amortizacion').eq('compra_id', compraLuis)) as { interes: number; amortizacion: number }[]
const interesLuis = cuotasLuis.reduce((s, q) => s + Number(q.interes), 0).toFixed(2)
ok(
  await db.rpc('registrar_pago', {
    p: {
      cliente_id: luisBodega.id,
      fecha: dias(-35),
      moneda: 'PEN',
      total: (18.4 + Number(interesLuis)).toFixed(2),
      detalle: [
        { concepto: 'MORA', monto: '0.00' },
        { concepto: 'INTERES', monto: interesLuis },
        { concepto: 'CAPITAL', monto: '18.40' },
      ],
      compras: [compraLuis],
    },
  }),
)
// Juan en la peluquería: tinte en 3 meses, al día
await comprar(juanPelu, [[tinte, 1]], dias(-10), 3)
// Rosa como clienta de la peluquería
await comprar(rosaPelu, [[corte, 1]], dias(-3), null)

console.log('Datos de prueba creados: 10203040 (sistema), 41526374 Rosa, 42635187 Carla, 45678912 Juan. Contraseña: kipu123')
