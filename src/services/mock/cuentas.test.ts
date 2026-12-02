import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSessionStore } from '@/app/stores/session'
import type { Credenciales } from '@/models'
import { mockApi as api, resetMockDb } from './index'

/** Los dos pasos del ingreso: contraseña (falla con CODIGO_ENVIADO) y código del correo (en el mock, 123456). */
async function ingresar(cred: Credenciales) {
  await expect(api.auth.login(cred)).rejects.toMatchObject({ code: 'CODIGO_ENVIADO' })
  return api.auth.verificarIngreso(cred.usuario, '123456')
}

// Sin DOM: el mock y la sesión caen a memoria cuando no hay storage
async function entrar(cred: Credenciales) {
  const s = await ingresar(cred)
  useSessionStore.getState().setSesion(s)
  return s
}

describe('cuentas por DNI', () => {
  beforeEach(() => resetMockDb())

  it('DNI con cuenta de negocio y de cliente pide elegir rol', async () => {
    await expect(api.auth.login({ usuario: '41526374', password: 'kipu123' })).rejects.toMatchObject({ code: 'ELEGIR_ROL' })
    expect((await ingresar({ usuario: '41526374', password: 'kipu123', rol: 'CLIENTE' })).rol).toBe('CLIENTE')
  })

  it('doble factor: sin el código correcto no hay sesión, y el código sirve una vez', async () => {
    await expect(api.auth.verificarIngreso('45678912', '123456')).rejects.toMatchObject({ code: 'CODIGO_VENCIDO' })
    await expect(api.auth.login({ usuario: '45678912', password: 'kipu123' })).rejects.toMatchObject({ code: 'CODIGO_ENVIADO' })
    await expect(api.auth.verificarIngreso('45678912', '000000')).rejects.toMatchObject({ code: 'CODIGO_INVALIDO' })
    expect((await api.auth.verificarIngreso('45678912', '123456')).rol).toBe('CLIENTE')
    await expect(api.auth.verificarIngreso('45678912', '123456')).rejects.toMatchObject({ code: 'CODIGO_VENCIDO' })
  })

  it('un DNI solo tiene una cuenta de cliente', async () => {
    const input = { dni: '45678912', nombres: 'Juan', apellidos: 'Pérez', fechaNacimiento: '1988-03-14', correo: 'j@x.com', celular: '912345678', password: 'secreto' }
    await expect(api.auth.registrarCliente(input)).rejects.toMatchObject({ code: 'DNI_REGISTRADO' })
  })

  it('el registro de cliente guarda correo, celular y fecha de nacimiento', async () => {
    const guardado: Record<string, string> = {}
    vi.stubGlobal('localStorage', { getItem: (k: string) => guardado[k] ?? null, setItem: (k: string, v: string) => (guardado[k] = v) })
    try {
      await api.auth.registrarCliente({ dni: '55556666', nombres: 'Eva', apellidos: 'Soto', fechaNacimiento: '1990-05-20', correo: 'e@x.com', celular: '987654321', password: 'secreto' })
      const usuario = JSON.parse(guardado['kipu-mock-db']).usuarios.find((u: { usuario: string }) => u.usuario === '55556666')
      expect(usuario).toMatchObject({ rol: 'CLIENTE', nombre: 'Eva Soto', correo: 'e@x.com', celular: '987654321', fechaNacimiento: '1990-05-20' })
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('aceptar un negocio crea admin y cliente con una sola contraseña; si ya era cliente usa la actual', async () => {
    const negocio = { nombres: 'Ana', apellidos: 'Lima', celular: '912345678', negocio: 'Bazar', rubro: 'Bodega', ciudad: 'Lima', distrito: 'Lince', direccion: 'Av. 1' }
    await api.postulaciones.enviar({ ...negocio, correo: 'ana@x.com', dni: '11112222', password: 'nueva1' })
    // Juan ya es cliente: debe probar que es él con su contraseña actual
    await expect(api.postulaciones.enviar({ ...negocio, correo: 'juan@x.com', dni: '45678912', password: 'otra' })).rejects.toMatchObject({ code: 'PASSWORD_ACTUAL' })
    await api.postulaciones.enviar({ ...negocio, correo: 'juan@x.com', dni: '45678912', password: 'kipu123' })
    await entrar({ usuario: '10203040', password: 'kipu123' })
    for (const p of await api.postulaciones.list()) if (['11112222', '45678912'].includes(p.dni)) await api.postulaciones.aceptar(p.id)

    for (const [dni, password] of [['11112222', 'nueva1'], ['45678912', 'kipu123']]) {
      await expect(api.auth.login({ usuario: dni, password })).rejects.toMatchObject({ code: 'ELEGIR_ROL' })
      expect((await ingresar({ usuario: dni, password, rol: 'ADMIN_NEGOCIO' })).rol).toBe('ADMIN_NEGOCIO')
    }
  }, 15000)

  it('un correo solo puede estar registrado con un DNI', async () => {
    const persona = { nombres: 'Eva', apellidos: 'Soto', fechaNacimiento: '1990-05-20', celular: '987654321', password: 'secreto' }
    await api.auth.registrarCliente({ ...persona, dni: '55556666', correo: 'eva@x.com' })
    await expect(api.auth.registrarCliente({ ...persona, dni: '77776666', correo: 'EVA@x.com' })).rejects.toMatchObject({ code: 'CORREO_REGISTRADO' })
    const negocio = { nombres: 'Eva', apellidos: 'Soto', celular: '987654321', negocio: 'Bazar', rubro: 'Bodega', ciudad: 'Lima', distrito: 'Lince', direccion: 'Av. 1', password: 'secreto' }
    await expect(api.postulaciones.enviar({ ...negocio, dni: '77776666', correo: 'eva@x.com' })).rejects.toMatchObject({ code: 'CORREO_REGISTRADO' })
  })

  it('el cliente ve sus deudas en todas las tiendas que lo registraron', async () => {
    await entrar({ usuario: '45678912', password: 'kipu123' })
    const { cuentas } = await api.miCuenta.resumen()
    expect(cuentas.map((c) => c.tienda.nombre).sort()).toEqual(['Bodega Doña Rosa', 'Peluquería Estilo'])
    expect(new Set((await api.miCuenta.compras()).map((c) => c.tienda))).toEqual(new Set(['Bodega Doña Rosa', 'Peluquería Estilo']))
  })

  it('cliente en mora no puede comprar en esa tienda', async () => {
    await entrar({ usuario: '41526374', password: 'kipu123', rol: 'ADMIN_NEGOCIO' })
    const item = { itemId: 'i-3', nombre: 'Leche evaporada', tipo: 'PRODUCTO' as const, cantidad: 1, precioCredito: '4.60', subtotal: '4.60' }
    const draft = { fecha: '2026-10-01', items: [item], modalidad: 'AL_CORTE' as const }
    await expect(api.compras.registrar({ ...draft, clienteId: 'c-1' })).rejects.toMatchObject({ code: 'CLIENTE_EN_MORA' })
    await expect(api.compras.registrar({ ...draft, clienteId: 'c-2' })).resolves.toMatchObject({ estado: 'VIGENTE' })
  })

  it('una cuota vencida sin pagar también bloquea compras, aunque no tenga mora cargada', async () => {
    await entrar({ usuario: '41526374', password: 'kipu123', rol: 'ADMIN_NEGOCIO' })
    const item = { itemId: 'i-3', nombre: 'Leche evaporada', tipo: 'PRODUCTO' as const, cantidad: 1, precioCredito: '4.60', subtotal: '4.60' }
    // Compra de hace 3 meses: su fecha de pago ya pasó
    const hace = new Date()
    hace.setMonth(hace.getMonth() - 3)
    const fecha = hace.toISOString().slice(0, 10)
    await api.compras.registrar({ clienteId: 'c-3', fecha, items: [item], modalidad: 'AL_CORTE' })
    expect((await api.clientes.get('c-3')).estado).toBe('EN_MORA')
    await expect(api.compras.registrar({ clienteId: 'c-3', fecha: fecha, items: [item], modalidad: 'AL_CORTE' })).rejects.toMatchObject({ code: 'CLIENTE_EN_MORA' })
  })

  it('un cliente nuevo dentro de la compra solo se guarda al registrar la compra', async () => {
    await entrar({ usuario: '41526374', password: 'kipu123', rol: 'ADMIN_NEGOCIO' })
    const { id: _id, nombre: _n, deuda: _d, creditoDisponible: _c, estado: _e, cumplido: _k, ...base } = await api.clientes.get('c-2')
    const clienteNuevo = { ...base, nombres: 'Pedro', apellidos: 'Nuevo', documento: '77778888' }
    const item = { itemId: 'i-3', nombre: 'Leche evaporada', tipo: 'PRODUCTO' as const, cantidad: 1, precioCredito: '4.60', subtotal: '4.60' }
    const draft = { clienteId: 'nuevo', clienteNuevo, fecha: '2026-10-01', items: [item], modalidad: 'AL_CORTE' as const }
    const antes = (await api.clientes.list()).length

    await api.compras.simular(draft)
    expect((await api.clientes.list()).length).toBe(antes)

    const compra = await api.compras.registrar(draft)
    const creado = (await api.clientes.list('77778888'))[0]
    expect(creado?.id).toBe(compra.clienteId)
    // Repetir el DNI ya registrado en esta tienda falla
    await expect(api.compras.simular({ ...draft, clienteNuevo: { ...clienteNuevo, documento: '70123456' } })).rejects.toMatchObject({ code: 'DOCUMENTO_EXISTE' })
  })

  it('editar las condiciones del cliente no cambia compras ya registradas', async () => {
    await entrar({ usuario: '41526374', password: 'kipu123', rol: 'ADMIN_NEGOCIO' })
    const item = { itemId: 'i-3', nombre: 'Leche evaporada', tipo: 'PRODUCTO' as const, cantidad: 1, precioCredito: '4.60', subtotal: '4.60' }
    const compra = await api.compras.registrar({ clienteId: 'c-2', fecha: '2026-10-01', items: [item], modalidad: 'AL_CORTE' })
    const antes = await api.compras.getPlan(compra.id)
    const { id: _id, nombre: _n, deuda: _d, creditoDisponible: _c, estado: _e, cumplido: _k, ...cli } = await api.clientes.get('c-2')
    await api.clientes.update('c-2', { ...cli, condiciones: { ...cli.condiciones, tasa: '20.0000000' } })
    const despues = await api.compras.getPlan(compra.id)
    expect(despues.resumen.tasa).toBe('18.0000000')
    expect(despues.resumen.cronograma).toEqual(antes.resumen.cronograma)
  })
})
