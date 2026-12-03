import { useSyncExternalStore } from 'react'
import { esIOS, estadoInstalacion, pedirInstalacion, suscribir } from '../lib/instalar'
import { esNativo } from '../lib/nativo'

/** Botón para instalar la app en el dispositivo. Con `compacto` solo aparece si el navegador permite
 *  instalar con un botón; sin `compacto`, si no puede, muestra los pasos a mano. */
export function InstalarApp({ compacto }: { compacto?: boolean }) {
  const estado = useSyncExternalStore(suscribir, estadoInstalacion)
  if (estado === 'instalada' || esNativo()) return null // dentro del APK ya está instalada

  if (estado === 'listo') {
    return (
      <button type="button" className={compacto ? undefined : 'primario'} onClick={() => void pedirInstalacion()}>
        Instalar app en este dispositivo
      </button>
    )
  }

  if (compacto) return null
  const ios = esIOS(navigator.userAgent, navigator.maxTouchPoints)
  return (
    <details className="instalar">
      <summary>Cómo instalar la app en tu dispositivo</summary>
      <ul>
        <li>
          <strong>Android (Chrome):</strong> menú ⋮ → <em>Instalar app</em> (o <em>Agregar a la pantalla principal</em>).
        </li>
        <li>
          <strong>iPhone (Safari):</strong> toca <em>Compartir</em> → <em>Añadir a pantalla de inicio</em>.
          {ios && ' (Estás en un iPhone o iPad: usa esta opción.)'}
        </li>
        <li>
          <strong>Computador (Chrome o Edge):</strong> el icono de instalar al final de la barra de direcciones.
        </li>
      </ul>
      <p className="muted">Hace falta abrir la página por HTTPS. Después de instalarla, abre también sin conexión.</p>
    </details>
  )
}
