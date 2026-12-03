import { esNativo } from './nativo'

/** Entrega un archivo generado al usuario.
 *  - Dentro de claude.ai la página no puede descargar por su cuenta: usa la capacidad `downloads`.
 *  - Dentro de la app de Android (Capacitor) no hay descargas del navegador: guarda el archivo y abre el menú de compartir,
 *    desde donde se puede guardar en el teléfono, en Drive o enviarlo.
 *  - En un navegador normal, usa una descarga común. */

type Guardador = { save: (peticion: { filename: string; data: Blob }) => Promise<{ status: string }> }
type Entorno = { use?: (nombre: string) => Promise<unknown> }

declare global {
  interface Window {
    claude?: Entorno
  }
}

export type ResultadoDescarga = 'guardado' | 'cancelado' | 'no-disponible' | 'error'

/** Contenido del archivo en base64 (por trozos, para no desbordar la pila con archivos grandes). */
async function aBase64(archivo: Blob): Promise<string> {
  const bytes = new Uint8Array(await archivo.arrayBuffer())
  let texto = ''
  for (let i = 0; i < bytes.length; i += 0x8000) texto += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(texto)
}

async function guardarNativo(nombre: string, archivo: Blob): Promise<ResultadoDescarga> {
  try {
    const { Filesystem, Directory } = await import('@capacitor/filesystem')
    const { Share } = await import('@capacitor/share')
    const { uri } = await Filesystem.writeFile({ path: nombre, data: await aBase64(archivo), directory: Directory.Cache })
    try {
      await Share.share({ title: nombre, files: [uri], dialogTitle: 'Guardar o enviar el archivo' })
    } catch (e) {
      // Al cerrar el menú de compartir sin elegir nada, el plugin responde "Share canceled".
      if (/cancel/i.test(String((e as { message?: string } | null)?.message ?? e))) return 'cancelado'
      throw e
    }
    return 'guardado'
  } catch {
    return 'error'
  }
}

export async function descargar(nombre: string, archivo: Blob): Promise<ResultadoDescarga> {
  if (esNativo()) return guardarNativo(nombre, archivo)

  const entorno = window.claude
  if (entorno?.use) {
    let guardador: Guardador | null = null
    try {
      guardador = (await entorno.use('downloads')) as Guardador | null
    } catch {
      guardador = null
    }
    // En este visor las descargas directas no funcionan: sin la capacidad no hay cómo entregar el archivo.
    if (!guardador) return 'no-disponible'
    try {
      await guardador.save({ filename: nombre, data: archivo })
      return 'guardado'
    } catch (e) {
      const codigo = (e as { code?: string } | null)?.code
      if (codigo === 'declined') return 'cancelado'
      if (codigo === 'unavailable' || codigo === 'host_unavailable' || codigo === 'not_granted') return 'no-disponible'
      return 'error'
    }
  }

  try {
    const url = URL.createObjectURL(archivo)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = nombre
    document.body.appendChild(enlace)
    enlace.click()
    enlace.remove()
    setTimeout(() => URL.revokeObjectURL(url), 10000)
    return 'guardado'
  } catch {
    return 'error'
  }
}
