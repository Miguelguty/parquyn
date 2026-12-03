import { useEffect, useState } from 'react'
import { RUTA_APK, apkDisponible } from '../lib/apk'
import { esNativo } from '../lib/nativo'

/** Link para descargar el APK de Android. Solo aparece si el archivo existe en el sitio. */
export function DescargarApk() {
  const [hay, setHay] = useState(false)
  useEffect(() => {
    if (esNativo()) return // dentro de la app no tiene sentido ofrecer el APK
    let vigente = true
    void apkDisponible().then((ok) => {
      if (vigente) setHay(ok)
    })
    return () => {
      vigente = false
    }
  }, [])
  if (!hay) return null
  return (
    <p className="descargar-apk">
      <a className="enlace-boton" href={RUTA_APK} download="calendario.apk">
        Descargar la app para Android (APK)
      </a>
      <span className="muted">
        Al abrir el archivo, Android te pedirá permitir instalar apps desde este navegador. Solo instálala si descargaste el
        archivo desde esta misma página.
      </span>
    </p>
  )
}
