import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const escribir = vi.fn()
const compartir = vi.fn()
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: (o: unknown) => escribir(o) },
  Directory: { Cache: 'CACHE', Documents: 'DOCUMENTS' },
}))
vi.mock('@capacitor/share', () => ({ Share: { share: (o: unknown) => compartir(o) } }))

import { descargar } from './descargar'

const archivo = (texto: string) => new Blob([texto], { type: 'application/octet-stream' })

beforeEach(() => {
  escribir.mockReset()
  compartir.mockReset()
  vi.stubGlobal('window', { Capacitor: { isNativePlatform: () => true } })
})
afterEach(() => vi.unstubAllGlobals())

describe('descargar dentro de la app de Android (Capacitor)', () => {
  it('guarda el archivo en la carpeta temporal y abre el menú de compartir', async () => {
    escribir.mockResolvedValue({ uri: 'file:///cache/calendario.xlsx' })
    compartir.mockResolvedValue({ activityType: 'x' })
    expect(await descargar('calendario.xlsx', archivo('hola'))).toBe('guardado')
    expect(escribir).toHaveBeenCalledWith({ path: 'calendario.xlsx', data: 'aG9sYQ==', directory: 'CACHE' })
    expect(compartir).toHaveBeenCalledWith(expect.objectContaining({ files: ['file:///cache/calendario.xlsx'] }))
  })
  it('codifica bien contenido binario grande (sin romper por tamaño)', async () => {
    escribir.mockResolvedValue({ uri: 'file:///x' })
    compartir.mockResolvedValue({})
    const bytes = new Uint8Array(200_000).map((_, i) => i % 251)
    await descargar('a.bin', new Blob([bytes]))
    const base64 = (escribir.mock.calls[0][0] as { data: string }).data
    const salida = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    expect(salida.length).toBe(bytes.length)
    expect(salida.every((v, i) => v === bytes[i])).toBe(true)
  })
  it('si la persona cancela el menú de compartir, lo informa como cancelado', async () => {
    escribir.mockResolvedValue({ uri: 'file:///x' })
    compartir.mockRejectedValue(new Error('Share canceled'))
    expect(await descargar('a.xlsx', archivo('x'))).toBe('cancelado')
  })
  it('si falla al escribir el archivo, informa error (no finge éxito)', async () => {
    escribir.mockRejectedValue(new Error('sin espacio'))
    expect(await descargar('a.xlsx', archivo('x'))).toBe('error')
    expect(compartir).not.toHaveBeenCalled()
  })
  it('si falla compartir por otra razón, informa error', async () => {
    escribir.mockResolvedValue({ uri: 'file:///x' })
    compartir.mockRejectedValue(new Error('Unsupported url'))
    expect(await descargar('a.xlsx', archivo('x'))).toBe('error')
  })
})
