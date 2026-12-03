import { afterEach, describe, expect, it, vi } from 'vitest'
import { esNativo } from './nativo'

afterEach(() => vi.unstubAllGlobals())

describe('esNativo', () => {
  it('es falso en un navegador normal (sin Capacitor)', () => {
    vi.stubGlobal('window', {})
    expect(esNativo()).toBe(false)
  })
  it('es falso si Capacitor existe pero no está en una app nativa (web)', () => {
    vi.stubGlobal('window', { Capacitor: { isNativePlatform: () => false } })
    expect(esNativo()).toBe(false)
  })
  it('es verdadero dentro de la app de Android', () => {
    vi.stubGlobal('window', { Capacitor: { isNativePlatform: () => true } })
    expect(esNativo()).toBe(true)
  })
  it('no falla si no hay window', () => {
    vi.stubGlobal('window', undefined)
    expect(esNativo()).toBe(false)
  })
})
