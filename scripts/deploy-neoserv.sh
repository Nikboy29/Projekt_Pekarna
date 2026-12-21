#!/usr/bin/env bash
# GitHub Actions pošlje paket in to skripto v ~/pekarna-deploy-tmp.
set -euo pipefail
umask 077
[[ "$HOME" == /* && "$HOME" != / ]] || exit 1
app="$HOME/pekarna-app"
data="$HOME/pekarna-data"
store="$HOME/pekarna-backups"
incoming="$HOME/pekarna-deploy-tmp"
url=https://pekarna.nikbrglez.si
activate="$HOME/nodevenv/pekarna-app/22/bin/activate"
for dir in "$app" "$data" "$store" "$incoming" "$app"/{frontend,backend,tmp}; do
  if [[ -L "$dir" ]]; then echo "Nepričakovana povezava $dir" >&2; exit 1; fi
done
[[ -d "$app" && -r "$activate" && -s "$incoming/deploy-bundle.tar.gz" ]]
mkdir -p "$store" "$data" "$app/tmp"
exec 9>"$store/.deploy.lock"
flock -n 9 || { echo "Druga objava že teče." >&2; exit 1; }
stage=$(mktemp -d "$incoming/stage.XXXXXXXX")
changed=0
items=(app.js package.json package-lock.json backend/dist frontend/dist)

restart() {
  touch "$app/tmp/restart.txt"
}

check_site() {
  local mode=$1 page body i
  for ((i=1; i<=12; i++)); do
    if page=$(curl -fsS --max-time 10 "$url/"); then
      if [[ "$mode" == initial ]]; then
        [[ "$page" == *"It works!"* ]] && return 0
      elif [[ "$page" == *"Pekarna Brglez"* ]] &&
        body=$(curl -fsS --max-time 10 "$url/api/health") &&
        printf '%s' "$body" | node -e '
          const d=JSON.parse(require("node:fs").readFileSync(0,"utf8"));
          process.exit(d.status==="ok" && d.database?.status==="connected" &&
            d.database.engine==="sqlite" ? 0 : 1)' ; then
        return 0
      fi
    fi
    sleep 3
  done
  return 1
}

install_packages() {
  npm install --omit=dev --no-audit --no-fund || return 1
  if [[ -n "$modules_link" ]]; then
    [[ -L node_modules && "$(readlink node_modules)" == "$modules_link" ]] || return 1
  fi
}

restore() {
  local item mode=initial
  [[ -f "$backup/READY" && -s "$backup/files/app.js" ]] || return 1
  cd "$app" || return 1
  for item in "${items[@]}"; do
    rm -rf -- "$app/$item" || return 1
    if [[ -e "$backup/files/$item" ]]; then
      cp -a "$backup/files/$item" "$app/$item" || return 1
    fi
  done
  if [[ -f package.json ]]; then
    mode=production
    install_packages || return 1
  fi
  restart || return 1
  check_site "$mode" || return 1
}

finish() {
  local code=$1
  trap - EXIT
  trap '' HUP INT TERM
  set +e
  if ((changed)); then
    echo "Objava prekinjena. Obnavljam iz $backup" >&2
    if restore; then
      echo "Prejšnja stran ponovno deluje." >&2
    else
      echo "NAPAKA pri obnovi. Potreben je ročni pregled. Kopija: $backup" >&2
      code=2
    fi
    ((code != 0)) || code=1
  fi
  rm -rf -- "$stage"
  rm -f -- "$incoming/deploy-bundle.tar.gz"
  exit "$code"
}
trap 'finish $?' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP

# Aktivacija pred posegom v delujočo aplikacijo.
set +u
source "$activate"
set -eu -o pipefail
cd "$app"
node --version
npm --version
command -v curl >/dev/null
node -e 'require("node:sqlite")'
modules_link=""
if [[ -L node_modules ]]; then modules_link=$(readlink node_modules); fi
[[ -s app.js ]] || { echo "Manjka obstoječi cPanel app.js"; exit 1; }

tar -xzf "$incoming/deploy-bundle.tar.gz" --no-same-owner -C "$stage"
[[ -z "$(find "$stage" \( -type l -o -name .env -o -name node_modules \) -print -quit)" ]]
for item in app.js package.json backend/dist/server.js frontend/dist/index.html; do
  [[ -s "$stage/$item" ]] || { echo "Manjka $item"; exit 1; }
done
node --check "$stage/app.js"
grep -Fq 'Pekarna Brglez' "$stage/frontend/dist/index.html" ||
  { echo "Preveri naslov v index.html"; exit 1; }

# Vsaka kopija ima svojo mapo. SQLite se samodejno ne vrača na starejše stanje.
backup=$(mktemp -d "$store/release-$(date -u +%Y%m%d-%H%M%S)-XXXXXXXX")
mkdir -p "$backup/files"/{backend,frontend} backend frontend
for item in "${items[@]}"; do
  [[ ! -L "$app/$item" ]] || exit 1
  if [[ -e "$app/$item" ]]; then cp -a "$app/$item" "$backup/files/$item"; fi
done
if [[ -f "$data/pekarna.db" ]]; then
  node - "$data/pekarna.db" "$backup/pekarna.db" <<'JS'
const { DatabaseSync } = require('node:sqlite');
const [src,dest] = process.argv.slice(2);
const db = new DatabaseSync(src,{readOnly:true});
try {
  db.exec('PRAGMA busy_timeout=5000');
  db.prepare('VACUUM INTO ?').run(dest);
} finally { db.close(); }
const copy = new DatabaseSync(dest,{readOnly:true});
try {
  if (copy.prepare('PRAGMA quick_check').get().quick_check !== 'ok')
    throw Error('Neveljavna kopija baze');
} finally { copy.close(); }
JS
fi
touch "$backup/READY"
echo "Kopija: $backup"
changed=1
for item in backend/dist frontend/dist package.json app.js; do
  rm -rf -- "$app/$item"
  mv "$stage/$item" "$app/$item"
done
install_packages
restart
check_site production
changed=0
echo "Objava uspešna."

# Ohranimo zadnjih pet dokončanih kopij, vključno s kopijami baze.
shopt -s nullglob
copies=("$store"/release-????????-??????-????????/READY)
for ((i=0; i<${#copies[@]}-5; i++)); do
  old=$(dirname "${copies[i]}")
  [[ "$old" == "$backup" ]] || rm -rf -- "$old" || echo "Preveri $old" >&2
done
