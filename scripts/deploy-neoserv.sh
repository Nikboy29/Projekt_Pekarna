#!/usr/bin/env bash
set -euo pipefail

# Skript za varno posodobitev aplikacije Pekarna Brglez na NEOSERV cPanel gostovanju.
# Izvaja se na oddaljenem strežniku prek SSH iz GitHub Actions.
# Nikoli ne spreminja mape SQLite baze (/home/nikbrglez/pekarna-data),
# cPanel simbolične povezave node_modules, mape tmp ali lokalnih konfiguracij (.env, .htaccess).

APP_ROOT="${APP_ROOT:-/home/nikbrglez/pekarna-app}"
DATA_DIR="${DATA_DIR:-/home/nikbrglez/pekarna-data}"
BACKUP_DIR="${BACKUP_DIR:-/home/nikbrglez/pekarna-backups}"
DEPLOY_TMP="${DEPLOY_TMP:-/home/nikbrglez/pekarna-deploy-tmp}"
VENV_ACTIVATE="${VENV_ACTIVATE:-/home/nikbrglez/nodevenv/pekarna-app/22/bin/activate}"
APP_URL="${APP_URL:-https://pekarna.nikbrglez.si}"
MAX_BACKUPS="${MAX_BACKUPS:-5}"

BUNDLE_ARCHIVE="${DEPLOY_TMP}/deploy-bundle.tar.gz"
STAGING_DIR="${DEPLOY_TMP}/staging"
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
BACKUP_ARCHIVE="${BACKUP_DIR}/backup-${TIMESTAMP}.tar.gz"
BACKUP_MANIFEST="${BACKUP_DIR}/backup-${TIMESTAMP}.manifest"

SWAPPED=0
PKG_CHANGED=0
ROLLBACK_DONE=0

cleanup() {
  rm -rf "${DEPLOY_TMP}"
}

activate_venv() {
  if [[ ! -f "${VENV_ACTIVATE}" ]]; then
    echo "NAPAKA: cPanel Node.js virtualno okolje ne obstaja: ${VENV_ACTIVATE}" >&2
    return 1
  fi
  # shellcheck disable=SC1090
  source "${VENV_ACTIVATE}"
}

restart_passenger() {
  mkdir -p "${APP_ROOT}/tmp"
  touch "${APP_ROOT}/tmp/restart.txt"
}

check_health() {
  local max_attempts=12
  local delay_seconds=3
  local attempt=1

  while [[ "${attempt}" -le "${max_attempts}" ]]; do
    echo "Preverjam delovanje (${attempt}/${max_attempts}): ${APP_URL}"

    local root_ok=0
    local api_ok=0
    local root_body=""
    local api_body=""

    if root_body="$(curl -fsS --max-time 10 "${APP_URL}/" 2>/dev/null)"; then
      if [[ "${root_body}" == *"Pekarna Brglez"* ]]; then
        root_ok=1
      fi
    fi

    if api_body="$(curl -fsS --max-time 10 "${APP_URL}/api/health" 2>/dev/null)"; then
      if node -e '
        const data = JSON.parse(process.argv[1]);
        if (
          data.status !== "ok" ||
          !data.database ||
          data.database.status !== "connected" ||
          data.database.engine !== "sqlite"
        ) {
          process.exit(1);
        }
      ' "${api_body}" 2>/dev/null; then
        api_ok=1
      fi
    fi

    if [[ "${root_ok}" -eq 1 && "${api_ok}" -eq 1 ]]; then
      echo "OK: Frontend in /api/health (SQLite connected) delujeta."
      return 0
    fi

    sleep "${delay_seconds}"
    attempt=$((attempt + 1))
  done

  echo "NAPAKA: Aplikacija po posodobitvi ni prestala preverjanja delovanja." >&2
  return 1
}

rollback() {
  if [[ "${SWAPPED}" -ne 1 || "${ROLLBACK_DONE}" -eq 1 ]]; then
    return 0
  fi
  ROLLBACK_DONE=1

  echo "Zaganjam samodejni rollback iz ${BACKUP_ARCHIVE}..." >&2

  if [[ -f "${BACKUP_ARCHIVE}" && -f "${BACKUP_MANIFEST}" ]]; then
    local had_app=0
    local had_pkg=0

    grep -qx "app.js" "${BACKUP_MANIFEST}" && had_app=1 || true
    grep -qx "package.json" "${BACKUP_MANIFEST}" && had_pkg=1 || true

    rm -rf "${APP_ROOT}/backend/dist" "${APP_ROOT}/frontend/dist"
    [[ "${had_app}" -eq 0 ]] && rm -f "${APP_ROOT}/app.js" || true
    [[ "${had_pkg}" -eq 0 ]] && rm -f "${APP_ROOT}/package.json" || true

    if [[ -s "${BACKUP_ARCHIVE}" ]]; then
      tar -xzf "${BACKUP_ARCHIVE}" -C "${APP_ROOT}"
    fi

    if [[ "${PKG_CHANGED}" -eq 1 && "${had_pkg}" -eq 1 ]]; then
      activate_venv && (cd "${APP_ROOT}" && npm install --omit=dev --no-audit --no-fund) || true
    fi

    restart_passenger || true
    echo "Rollback končan." >&2
  else
    echo "OPOZORILO: Varnostne kopije za rollback ni bilo mogoče najti." >&2
  fi
}

on_error() {
  local exit_code=$?
  echo "Deployment ni uspel (koda ${exit_code})." >&2
  rollback
  exit "${exit_code}"
}

trap cleanup EXIT
trap on_error ERR

echo "=== Pekarna Brglez — NEOSERV deployment (${TIMESTAMP}) ==="

if [[ ! -d "${APP_ROOT}" ]]; then
  echo "NAPAKA: Mapa aplikacije ne obstaja: ${APP_ROOT}" >&2
  exit 1
fi

if [[ ! -f "${BUNDLE_ARCHIVE}" ]]; then
  echo "NAPAKA: Manjka paket za objavo: ${BUNDLE_ARCHIVE}" >&2
  exit 1
fi

# Zagotovimo pomožne mape; vsebine DATA_DIR se nikoli ne dotikamo.
mkdir -p "${DATA_DIR}" "${BACKUP_DIR}" "${APP_ROOT}/tmp"

# Razpakiramo nov build v začasno mapo in preverimo zahtevane datoteke.
rm -rf "${STAGING_DIR}"
mkdir -p "${STAGING_DIR}"
tar -xzf "${BUNDLE_ARCHIVE}" -C "${STAGING_DIR}"

for required_path in "app.js" "package.json" "backend/dist/server.js" "frontend/dist/index.html"; do
  if [[ ! -e "${STAGING_DIR}/${required_path}" ]]; then
    echo "NAPAKA: V paketu manjka obvezna datoteka: ${required_path}" >&2
    exit 1
  fi
done

# Preverimo, da paket ne vsebuje občutljivih datotek ali node_modules.
if [[ -e "${STAGING_DIR}/node_modules" || -e "${STAGING_DIR}/.env" ]]; then
  echo "NAPAKA: Paket ne sme vsebovati node_modules ali .env!" >&2
  exit 1
fi

# Zapomnimo si, ali je bila cPanel simbolična povezava node_modules prisotna pred posodobitvijo.
HAD_NODE_MODULES_SYMLINK=0
if [[ -L "${APP_ROOT}/node_modules" ]]; then
  HAD_NODE_MODULES_SYMLINK=1
fi

# 1. Varnostna kopija obstoječe različice aplikacije (brez DATA_DIR, node_modules, tmp, .env).
echo "Ustvarjam varnostno kopijo v ${BACKUP_ARCHIVE}..."
: > "${BACKUP_MANIFEST}"
BACKUP_ITEMS=()
for item in "app.js" "package.json" "backend/dist" "frontend/dist"; do
  if [[ -e "${APP_ROOT}/${item}" ]]; then
    echo "${item}" >> "${BACKUP_MANIFEST}"
    BACKUP_ITEMS+=("${item}")
  fi
done

if [[ "${#BACKUP_ITEMS[@]}" -gt 0 ]]; then
  tar -czf "${BACKUP_ARCHIVE}" -C "${APP_ROOT}" "${BACKUP_ITEMS[@]}"
else
  # Prazna arhivska datoteka za prvi deployment.
  : > "${BACKUP_ARCHIVE}"
fi

# Primerjamo package.json pred zamenjavo.
OLD_PKG_HASH=""
NEW_PKG_HASH="$(sha256sum "${STAGING_DIR}/package.json" | awk '{print $1}')"
if [[ -f "${APP_ROOT}/package.json" ]]; then
  OLD_PKG_HASH="$(sha256sum "${APP_ROOT}/package.json" | awk '{print $1}')"
fi
if [[ "${OLD_PKG_HASH}" != "${NEW_PKG_HASH}" ]]; then
  PKG_CHANGED=1
fi

# 2. Zamenjamo samo produkcijske datoteke aplikacije (brez dotikanja node_modules, tmp, .env, .htaccess).
echo "Posodabljam datoteke aplikacije v ${APP_ROOT}..."
SWAPPED=1

cp -f "${STAGING_DIR}/app.js" "${APP_ROOT}/app.js"
cp -f "${STAGING_DIR}/package.json" "${APP_ROOT}/package.json"

mkdir -p "${APP_ROOT}/backend" "${APP_ROOT}/frontend"

rm -rf "${APP_ROOT}/backend/dist.old" "${APP_ROOT}/frontend/dist.old"
if [[ -d "${APP_ROOT}/backend/dist" ]]; then
  mv "${APP_ROOT}/backend/dist" "${APP_ROOT}/backend/dist.old"
fi
mv "${STAGING_DIR}/backend/dist" "${APP_ROOT}/backend/dist"
rm -rf "${APP_ROOT}/backend/dist.old"

if [[ -d "${APP_ROOT}/frontend/dist" ]]; then
  mv "${APP_ROOT}/frontend/dist" "${APP_ROOT}/frontend/dist.old"
fi
mv "${STAGING_DIR}/frontend/dist" "${APP_ROOT}/frontend/dist"
rm -rf "${APP_ROOT}/frontend/dist.old"

# Preverimo, da simbolična povezava node_modules ostaja nedotaknjena.
if [[ "${HAD_NODE_MODULES_SYMLINK}" -eq 1 && ! -L "${APP_ROOT}/node_modules" ]]; then
  echo "NAPAKA: Simbolična povezava node_modules je bila izgubljena!" >&2
  exit 1
fi

# 3. Aktivacija cPanel Node.js virtualnega okolja in namestitev produkcijskih odvisnosti.
echo "Aktiviram virtualno okolje in nameščam produkcijske odvisnosti..."
activate_venv
cd "${APP_ROOT}"
node -v
npm -v
npm install --omit=dev --no-audit --no-fund

# 4. Ponovni zagon Phusion Passenger aplikacije.
echo "Sprožam ponovni zagon prek tmp/restart.txt..."
restart_passenger
sleep 2

# 5. Preverjanje delovanja nove različice (ob napaki se sproži rollback).
check_health

# 6. Počistimo starejše varnostne kopije (ohranimo zadnjih MAX_BACKUPS).
echo "Ohranjam zadnjih ${MAX_BACKUPS} varnostnih kopij..."
ls -1t "${BACKUP_DIR}"/backup-*.tar.gz 2>/dev/null | tail -n +"$((MAX_BACKUPS + 1))" | xargs -r rm -f || true
ls -1t "${BACKUP_DIR}"/backup-*.manifest 2>/dev/null | tail -n +"$((MAX_BACKUPS + 1))" | xargs -r rm -f || true

echo "=== Deployment uspešno zaključen! ==="
