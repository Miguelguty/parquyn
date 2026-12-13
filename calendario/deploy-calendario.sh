#!/usr/bin/env bash
# Despliega "Mi calendario" (sitio estático React + Vite) en el devserver con Docker.
# Ejecutar como root dentro del devserver:  bash deploy-calendario.sh
#
# Es re-ejecutable y SEGURO para correr solo (cron): si el código no cambió desde la última construcción no reconstruye,
# si ya hay otro despliegue en curso no hace nada, y se puede actualizar a sí mismo con git pull mientras corre.
# FORZAR=1 obliga a reconstruir aunque no haya cambios.
#
# No hace falta tener Node en el servidor: el sitio se construye dentro de un contenedor de Node.
#
# Dos formas de publicarlo:
#  1) Por defecto: un contenedor nginx en el puerto PORT (como Parquyn):  http://IP:8089/
#  2) Si ya tienes una carpeta "legacy" que la web sirve, copia el sitio ahí (no levanta nginx):
#       LEGACY_DIR=/ruta/de/legacy bash deploy-calendario.sh
#     y queda en  <LEGACY_DIR>/calendario/index.html
#
# Si ya existe un APK publicado (release "apk-latest" del repositorio, lo genera el flujo de GitHub), lo baja y lo deja
# junto al sitio como calendario.apk: la página muestra entonces el link de descarga. Si no existe, no pasa nada.
#
# Actualización automática (cada hora), como root, DESPUÉS de haberlo corrido una vez a mano:
#   echo '17 * * * * root /opt/calendario/src/calendario/deploy-calendario.sh >> /var/log/calendario-deploy.log 2>&1' > /etc/cron.d/calendario
#   (si usas LEGACY_DIR u otro PORT, agrega al principio de ese archivo una línea  LEGACY_DIR=/ruta  o  PORT=8090)
#
# Variables opcionales: BRANCH, PORT, APP_DIR, REPO_URL, NODE_IMAGE, LEGACY_DIR, APK_URL, FORZAR.
set -euo pipefail

# Todo el trabajo va dentro de una función: bash la lee completa antes de ejecutarla, así `git pull` puede reemplazar
# este archivo mientras corre sin que bash se pierda a medio script.
principal() {
  local REPO_URL="${REPO_URL:-https://github.com/Miguelguty/parquyn.git}"
  local BRANCH="${BRANCH:-ccr-f550b3df-dqncno}"
  local APP_DIR="${APP_DIR:-/opt/calendario}"
  local PORT="${PORT:-8089}"
  local LEGACY_DIR="${LEGACY_DIR:-}"
  local NODE_IMAGE="${NODE_IMAGE:-node:22-slim}"
  local APK_URL="${APK_URL:-https://github.com/Miguelguty/parquyn/releases/download/apk-latest/calendario.apk}"
  local FORZAR="${FORZAR:-0}"

  echo ">> $(date '+%Y-%m-%d %H:%M:%S') Despliegue de Mi calendario"
  command -v docker >/dev/null || { echo "ERROR: docker no está instalado"; return 1; }
  command -v git >/dev/null || { apt-get update -y && apt-get install -y git; }
  if [ -z "$LEGACY_DIR" ]; then
    docker compose version >/dev/null 2>&1 || { echo "ERROR: falta el plugin 'docker compose'"; return 1; }
  fi
  case "$APP_DIR" in /*) ;; *) echo "ERROR: APP_DIR debe ser una ruta absoluta"; return 1 ;; esac

  mkdir -p "$APP_DIR"
  cd "$APP_DIR"

  # Un solo despliegue a la vez (por ejemplo, si el cron empieza mientras el anterior sigue construyendo).
  if command -v flock >/dev/null; then
    exec 9>"$APP_DIR/.deploy.lock"
    flock -n 9 || { echo ">> Ya hay otro despliegue en curso: no hago nada."; return 0; }
  fi

  # 1) Código
  if [ -d src/.git ]; then
    echo ">> Revisando cambios (rama $BRANCH)..."
    git -C src fetch origin "$BRANCH"
    git -C src checkout "$BRANCH"
    git -C src pull --ff-only origin "$BRANCH"
  else
    # Puerto libre solo en la primera instalación (y solo si se usa nginx)
    if [ -z "$LEGACY_DIR" ] && ss -ltn | awk '{print $4}' | grep -q ":${PORT}\$"; then
      echo "ERROR: el puerto ${PORT} ya está en uso. Usa otro: PORT=8090 bash deploy-calendario.sh"
      return 1
    fi
    echo ">> Clonando repo (rama $BRANCH)..."
    git clone -b "$BRANCH" "$REPO_URL" src
  fi
  local COMMIT
  COMMIT="$(git -C src rev-parse HEAD)"

  # 2) Construir el sitio dentro de un contenedor de Node (npm ci usa el package-lock.json), solo si hay algo nuevo
  if [ "$FORZAR" != "1" ] && [ -f src/calendario/dist/index.html ] && [ "$(cat .ultimo-commit 2>/dev/null || true)" = "$COMMIT" ]; then
    echo ">> Sin cambios en el código (commit ${COMMIT:0:7}): no se reconstruye."
  else
    echo ">> Construyendo el sitio (commit ${COMMIT:0:7})..."
    docker run --rm -v "$APP_DIR/src/calendario:/app" -w /app "$NODE_IMAGE" sh -c "npm ci && npm run build"
    [ -f src/calendario/dist/index.html ] || { echo "ERROR: la construcción no generó dist/index.html"; return 1; }
    echo "$COMMIT" > .ultimo-commit
  fi

  # 2b) APK de Android: si está publicado, se copia junto al sitio (la página solo muestra el link si el archivo existe).
  # Se baja a un archivo temporal para no dejar uno a medias si falla la descarga.
  local APK="src/calendario/dist/calendario.apk"
  rm -f "$APK.tmp"
  if command -v curl >/dev/null && curl -fsSL --retry 2 --max-time 180 -o "$APK.tmp" "$APK_URL" \
     && [ "$(head -c 2 "$APK.tmp")" = "PK" ]; then
    mv -f "$APK.tmp" "$APK"
    echo ">> APK incluido ($(du -h "$APK" | cut -f1))"
  else
    rm -f "$APK.tmp"
    if [ -f "$APK" ]; then
      echo ">> No pude bajar el APK ahora; se conserva el anterior"
    else
      echo ">> Todavía no hay APK publicado: la página no mostrará el link de descarga"
    fi
  fi

  # 3) Publicar
  local IP
  IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
  if [ -n "$LEGACY_DIR" ]; then
    [ -d "$LEGACY_DIR" ] || { echo "ERROR: no existe LEGACY_DIR=$LEGACY_DIR"; return 1; }
    local DEST="$LEGACY_DIR/calendario"
    mkdir -p "$DEST"
    rm -rf "$DEST/assets"   # solo los archivos con nombre cambiante de este sitio
    rm -f "$DEST/calendario.apk"
    cp -r src/calendario/dist/. "$DEST/"
    echo
    echo "Listo. Copiado a: $DEST"
    ls -1 "$DEST"
    echo "Ábrelo en: .../legacy/calendario/index.html"
  else
    cat > docker-compose.yml <<COMPOSE
services:
  web:
    image: nginx:alpine
    container_name: calendario-web
    restart: unless-stopped
    ports:
      - "${PORT}:80"
    volumes:
      - ./src/calendario/dist:/usr/share/nginx/html:ro
COMPOSE
    docker compose up -d
    echo
    echo "Listo. Prueba: curl -sI http://127.0.0.1:${PORT}/ | head -1"
    echo "Desde la LAN/Tailscale: http://${IP:-IP-DEL-DEVSERVER}:${PORT}/"
  fi
  echo
  echo "Aviso: lo que cargues en la app se guarda en el navegador de cada dispositivo y de cada dirección web."
}

principal "$@"
exit $?
