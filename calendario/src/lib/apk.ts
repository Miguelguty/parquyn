/** Ruta del APK dentro del sitio: se publica como `public/calendario.apk` y queda junto a index.html. */
export const RUTA_APK = './calendario.apk'

/** ¿Existe el APK en el sitio? Se consulta con HEAD (sin bajarlo). Un servidor que responde con la página
 *  principal (HTML) para rutas que no existen no cuenta como que el archivo exista. */
export async function apkDisponible(
  buscar: (url: string, init?: RequestInit) => Promise<Response> = (url, init) => fetch(url, init),
): Promise<boolean> {
  try {
    const r = await buscar(RUTA_APK, { method: 'HEAD', cache: 'no-store' })
    if (!r.ok) return false
    return !(r.headers.get('content-type') ?? '').toLowerCase().includes('text/html')
  } catch {
    return false
  }
}
