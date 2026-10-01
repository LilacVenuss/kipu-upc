import { beforeEach, describe, expect, it } from 'vitest'
import { useSessionStore } from '@/app/stores/session'
import type { Credenciales } from '@/models'
import { mockApi as api, resetMockDb } from './index'

// Sin DOM: el mock y la sesión caen a memoria cuando no hay storage
async function entrar(cred: Credenciales) {
  const s = await api.auth.login(cred)
  useSessionStore.getState().setSesion(s)
  return s
}

describe('cuentas por DNI', () => {
  beforeEach(() => resetMockDb())

  it('DNI con cuenta de negocio y de cliente pide elegir rol', async () => {
    await expect(api.auth.login({ usuario: '41526374', password: 'kipu123' })).rejects.toMatchObject({ code: 'ELEGIR_ROL' })
    expect((await api.auth.login({ usuario: '41526374', password: 'kipu123', rol: 'CLIENTE' })).rol).toBe('CLIENTE')
  })

  it('un DNI solo tiene una cuenta de cliente', async () => {
    const input = { dni: '45678912', nombres: 'Juan', apellidos: 'Pérez', fechaNacimiento: '1988-03-14', correo: 'j@x.com', celular: '912345678', password: 'secreto' }
    await expect(api.auth.registrarCliente(input)).rejects.toMatchObject({ code: 'DNI_REGISTRADO' })
  })

  it('aceptar un negocio crea admin y cliente; si ya era cliente conserva su cuenta', async () => {
    const negocio = { nombres: 'Ana', apellidos: 'Lima', correo: 'a@x.com', celular: '912345678', negocio: 'Bazar', rubro: 'Bodega', ciudad: 'Lima', distrito: 'Lince', direccion: 'Av. 1' }
    await api.postulaciones.enviar({ ...negocio, dni: '11112222', password: 'nueva1' })
    await api.postulaciones.enviar({ ...negocio, dni: '45678912', password: 'nueva2' }) // Juan ya es cliente
    await entrar({ usuario: '10203040', password: 'kipu123' })
    for (const p of await api.postulaciones.list()) if (['11112222', '45678912'].includes(p.dni)) await api.postulaciones.aceptar(p.id)

    await expect(api.auth.login({ usuario: '11112222', password: 'nueva1' })).rejects.toMatchObject({ code: 'ELEGIR_ROL' })
    await expect(api.auth.login({ usuario: '11112222', password: 'nueva1', rol: 'CLIENTE' })).resolves.toMatchObject({ rol: 'CLIENTE' })
    await expect(api.auth.login({ usuario: '45678912', password: 'nueva2' })).resolves.toMatchObject({ rol: 'ADMIN_NEGOCIO' })
    await expect(api.auth.login({ usuario: '45678912', password: 'kipu123' })).resolves.toMatchObject({ rol: 'CLIENTE' })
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
})
