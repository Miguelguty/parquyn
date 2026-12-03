/** ¿Está corriendo dentro de la app de Android (Capacitor) y no en un navegador? */
export function esNativo(): boolean {
  if (typeof window === 'undefined') return false
  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
  return Boolean(cap?.isNativePlatform?.())
}
