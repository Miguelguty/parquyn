import { describe, expect, it } from 'vitest'
import { esIOS } from './instalar'

describe('esIOS', () => {
  it('reconoce iPhone, iPad e iPod por el user agent', () => {
    expect(esIOS('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15')).toBe(true)
    expect(esIOS('Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X) AppleWebKit/605.1.15')).toBe(true)
    expect(esIOS('Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X)')).toBe(true)
  })
  it('reconoce un iPad moderno, que se presenta como Mac pero tiene pantalla táctil', () => {
    const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'
    expect(esIOS(mac, 5)).toBe(true)
    expect(esIOS(mac, 0)).toBe(false)
  })
  it('no confunde Android ni Windows con iOS', () => {
    expect(esIOS('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')).toBe(false)
    expect(esIOS('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36')).toBe(false)
  })
})
