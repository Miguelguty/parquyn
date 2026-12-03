// Instalación de la app (PWA). Chrome y Edge avisan con el evento `beforeinstallprompt`, que solo llega una vez:
// se guarda aquí, a nivel de módulo, para que cualquier pantalla pueda mostrar el botón aunque se monte después.

export type EventoInstalar = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/** 'listo': el navegador permite instalar con un botón; 'instalada': ya corre como app; 'nada': no hay botón posible. */
export type EstadoInstalacion = 'listo' | 'instalada' | 'nada'

let guardado: EventoInstalar | null = null
let instalada = false
const oyentes = new Set<() => void>()
const avisar = () => oyentes.forEach((f) => f())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // evita la mini barra automática; el botón la reemplaza
    guardado = e as EventoInstalar
    avisar()
  })
  window.addEventListener('appinstalled', () => {
    guardado = null
    instalada = true
    avisar()
  })
}

export function suscribir(f: () => void): () => void {
  oyentes.add(f)
  return () => {
    oyentes.delete(f)
  }
}

function corriendoComoApp(): boolean {
  if (typeof window === 'undefined') return false
  const ios = (navigator as { standalone?: boolean }).standalone === true
  return ios || window.matchMedia('(display-mode: standalone)').matches
}

export function estadoInstalacion(): EstadoInstalacion {
  if (instalada || corriendoComoApp()) return 'instalada'
  return guardado ? 'listo' : 'nada'
}

/** Abre el cuadro de instalación del navegador. */
export async function pedirInstalacion(): Promise<'accepted' | 'dismissed' | 'no-disponible'> {
  const evento = guardado
  if (!evento) return 'no-disponible'
  await evento.prompt()
  const { outcome } = await evento.userChoice
  guardado = null // el evento solo sirve una vez
  if (outcome === 'accepted') instalada = true
  avisar()
  return outcome
}

/** iPhone, iPad e iPod. Un iPad moderno se presenta como Mac, pero tiene pantalla táctil. */
export function esIOS(userAgent: string, puntosTactiles = 0): boolean {
  return /iPad|iPhone|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && puntosTactiles > 1)
}
