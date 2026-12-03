import { describe, expect, it } from 'vitest'
import { apkDisponible } from './apk'

const respuesta = (ok: boolean, tipo: string | null, status = ok ? 200 : 404) =>
  ({ ok, status, headers: { get: (n: string) => (n.toLowerCase() === 'content-type' ? tipo : null) } }) as unknown as Response

describe('apkDisponible', () => {
  it('es verdadero si el archivo existe y no es una página', async () => {
    expect(await apkDisponible(async () => respuesta(true, 'application/vnd.android.package-archive'))).toBe(true)
    expect(await apkDisponible(async () => respuesta(true, 'application/octet-stream'))).toBe(true)
  })
  it('es falso si no existe (404)', async () => {
    expect(await apkDisponible(async () => respuesta(false, 'text/html', 404))).toBe(false)
  })
  it('es falso si el servidor responde con la página principal en vez del archivo', async () => {
    // Un servidor de desarrollo devuelve index.html (200) para cualquier ruta que no existe.
    expect(await apkDisponible(async () => respuesta(true, 'text/html; charset=utf-8'))).toBe(false)
  })
  it('es falso si falla la conexión', async () => {
    expect(await apkDisponible(async () => { throw new Error('sin red') })).toBe(false)
  })
  it('consulta con HEAD para no descargar el archivo', async () => {
    let metodo = ''
    await apkDisponible(async (_url, init) => { metodo = String(init?.method); return respuesta(false, null) })
    expect(metodo).toBe('HEAD')
  })
})
