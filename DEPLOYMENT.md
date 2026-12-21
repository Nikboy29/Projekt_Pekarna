# Namestitev na NEOSERV gostovanje (cPanel)

Navodila za objavo, avtomatski deployment prek GitHub Actions in ročno posodabljanje aplikacije **Pekarna Brglez** na paketu **NEOSERV Zeleni** (**Setup Node.js App** / Phusion Passenger).

---

## 1. Parametri gostovanja

| Parameter                              | Vrednost                                                      |
| -------------------------------------- | ------------------------------------------------------------- |
| Ponudnik / paket                       | NEOSERV — Zeleni                                              |
| Nadzorna plošča                        | cPanel                                                        |
| SSH host / port / user                 | `sh11.neoserv.si` / `5050` / `nikbrglez`                      |
| Node.js / npm / Git na strežniku       | `22.24.0` / `10.9.9` / `2.56.0`                               |
| Aktivacija virtualnega okolja          | `source /home/nikbrglez/nodevenv/pekarna-app/22/bin/activate` |
| Application mode                       | `Production`                                                  |
| Application root                       | `/home/nikbrglez/pekarna-app`                                 |
| Application URL                        | `https://pekarna.nikbrglez.si`                                |
| Application startup file               | `app.js`                                                      |
| Mapa za SQLite bazo (zunaj aplikacije) | `/home/nikbrglez/pekarna-data` (`pekarna.db`)                 |
| Mapa za varnostne kopije deploymenta   | `/home/nikbrglez/pekarna-backups` (hrani zadnjih 5)           |

> **Zaščita podatkovne baze:**
> Mapa `/home/nikbrglez/pekarna-data/` je zunaj `public_html` (ni javno dostopna) in zunaj `/home/nikbrglez/pekarna-app/`, zato je nobena posodobitev, rollback ali ročna zamenjava aplikacije ne izbriše, prepiše ali ponastavi.

---

## 2. Preverjanje združljivosti z Node.js `22.24.0`

| Komponenta / paket             | Zahtevani Node.js (`engines`)                       | Združljivo z `22.24.0`?                                                         |
| ------------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------- |
| `node:sqlite` (`DatabaseSync`) | Vgrajen od `22.5.0`, brez zastavice od `22.13.0`    | ✅ Da (brez `--experimental-sqlite`; možen je neškodljiv `ExperimentalWarning`) |
| `express` `5.3.0`              | `>= 18`                                             | ✅ Da                                                                           |
| `cors` `2.8.6`                 | `>= 0.10`                                           | ✅ Da                                                                           |
| `dotenv` `18.0.10`             | `>= 12`                                             | ✅ Da                                                                           |
| `vite` `8.4.5` (build)         | `^20.19.0 \|\| >= 22.12.0`                          | ✅ Da                                                                           |
| `eslint` `10.17.0` (razvoj/CI) | `^20.19.0 \|\| ^22.13.0 \|\| >= 24`                 | ✅ Da                                                                           |
| `jest` `30.5.2` (razvoj/CI)    | `^18.14.0 \|\| ^20.0.0 \|\| ^22.0.0 \|\| >= 24.0.0` | ✅ Da                                                                           |

- Express v produkciji servira `backend/dist/` in `frontend/dist/` na **isti domeni** (`https://pekarna.nikbrglez.si`), brez odvisnosti od `localhost`.
- GitHub Actions CI izvaja vsa preverjanja in build na **`node-version: 22`**.

---

## 3. Avtomatski deployment prek GitHub Actions

Workflow [.github/workflows/ci.yml](./.github/workflows/ci.yml) in skripta [scripts/deploy-neoserv.sh](./scripts/deploy-neoserv.sh) omogočata varen, ponovljiv deployment na NEOSERV:

- **Sprožitev:**
  - samodejno ob `push` na `main`, šele **po uspešnem** jobu `verify` (`typecheck`, `lint`, `format:check`, `test`, `build`),
  - ročno prek **Actions → CI and Deploy → Run workflow** z veje `main` (`workflow_dispatch`).
  - Veje `feature/**` in Pull Requesti izvedejo **samo** `verify` — deployment se nikoli ne sproži z razvojnih vej.
- **Zaščita pred sočasnostjo:** `concurrency` (`group: deploy-neoserv`, `cancel-in-progress: false`) prepreči istočasno izvajanje več deploymentov, ne da bi prekinil aktiven deployment sredi zamenjave datotek.
- **Build v CI:** produkcijski build (`app.js`, runtime-only `package.json`, `backend/dist/`, `frontend/dist/`) nastane na GitHub Actions — na strežnik se prenesejo samo potrebne produkcijske datoteke (brez `src/`, `tests/`, `node_modules/`, `.env`).
- **Varna SSH povezava:** uporablja izključno `StrictHostKeyChecking=yes`, `BatchMode=yes` in `SSH_KNOWN_HOSTS` (preverjanje identitete strežnika ni nikoli izklopljeno).
- **Ohranitev cPanel okolja:** nikoli ne briše ali prepiše simbolične povezave `node_modules`, mape `tmp/`, `.env`, `.htaccess`, `stderr.log` ali `/home/nikbrglez/pekarna-data/`.
- **Namestitev odvisnosti:** aktivira `/home/nikbrglez/nodevenv/pekarna-app/22/bin/activate` in izvede `npm install --omit=dev --no-audit --no-fund`.
- **Ponovni zagon:** uporabi standardni Phusion Passenger mehanizem `mkdir -p /home/nikbrglez/pekarna-app/tmp && touch /home/nikbrglez/pekarna-app/tmp/restart.txt` (ne zahteva posebnih pravic). Kot alternativa na CloudLinux strežnikih obstaja tudi `cloudlinux-selector restart --json --interpreter nodejs --app-root pekarna-app`.
- **Varnostna kopija in samodejni rollback:**
  - pred zamenjavo shrani obstoječe `app.js`, `package.json`, `backend/dist` in `frontend/dist` v `/home/nikbrglez/pekarna-backups/backup-<cas>.tar.gz` (hrani zadnjih 5),
  - po restartu preveri `https://pekarna.nikbrglez.si/` (HTTP `200`, vsebuje `Pekarna Brglez`) in `https://pekarna.nikbrglez.si/api/health` (HTTP `200`, `status: "ok"`, `database.status: "connected"`, `database.engine: "sqlite"`),
  - če katerakoli faza ali preverjanje spodleti, samodejno povrne prejšnjo delujočo različico, po potrebi obnovi odvisnosti in znova zažene Passenger.

---

## 4. Nastavitev GitHub Actions Secrets (obvezno pred prvim deploymentom)

Odprite GitHub repozitorij **Nikboy29/Projekt_Pekarna → Settings → Secrets and variables → Actions → New repository secret** in dodajte:

| Ime secreta       | Vrednost                                                                                                                                        | Obvezen?  |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `SSH_HOST`        | `sh11.neoserv.si`                                                                                                                               | Da        |
| `SSH_PORT`        | `5050`                                                                                                                                          | Da        |
| `SSH_USER`        | `nikbrglez`                                                                                                                                     | Da        |
| `SSH_PRIVATE_KEY` | Celotna vsebina namenskega **zasebnega** SSH ključa (vključno z vrsticama `-----BEGIN ... PRIVATE KEY-----` in `-----END ... PRIVATE KEY-----`) | Da        |
| `SSH_PASSPHRASE`  | Geslo zasebnega SSH ključa, če je ključ zaščiten z geslom (če nima gesla, pustite prazno / secreta ne ustvarjajte)                              | Neobvezen |
| `SSH_KNOWN_HOSTS` | Potrjeni javni host key strežnika `sh11.neoserv.si` na portu `5050`                                                                             | Da        |

### Kako pridobiti `SSH_KNOWN_HOSTS` in preveriti prstni odtis

V lokalnem terminalu zaženite:

```powershell
ssh-keyscan -p 5050 sh11.neoserv.si
```

Preden vsebino prilepite v `SSH_KNOWN_HOSTS`, preverite prstni odtis (`fingerprint`) pri NEOSERV podpori ali s prvim potrjenim vnosom v svoji lokalni datoteki `~/.ssh/known_hosts`.

### Kako pripraviti namenski SSH ključ za deployment

1. Lokalno ustvarite ločen ključ samo za GitHub Actions (npr. `ssh-keygen -t ed25519 -C "github-actions-pekarna"`).
2. **Javni ključ** (`.pub`) dodajte v cPanel: **SSH Access → Manage SSH Keys → Import Key** in ga **Authorize**.
3. **Zasebni ključ** prilepite **samo** v GitHub Secret `SSH_PRIVATE_KEY` — nikoli ga ne shranjujte v repozitorij, kodo ali dokumentacijo.

---

## 5. Nastavitev cPanel okoljskih spremenljivk (enkratno)

V cPanel **Setup Node.js App → pekarna-app → Environment variables** nastavite:

- `NODE_ENV` = `production`
- `DATABASE_PATH` = `/home/nikbrglez/pekarna-data/pekarna.db`
- _(kasneje za Capacitor Android po potrebi dodajte `CORS_ORIGIN`)_

Shranite (**Save**). Mapa `/home/nikbrglez/pekarna-data` se ustvari samodejno (ali jo enkratno ustvarite v File Managerju).

---

## 6. Ročna namestitev z ZIP paketom (rezervna možnost)

Če avtomatski deployment ni na voljo, lahko uporabite lokalno zgrajeni paket `release/pekarna-brglez-neoserv.zip` (mapa `release/` je v `.gitignore`):

1. Ustvarite mapo `/home/nikbrglez/pekarna-data` (zunaj `public_html` in `/home/nikbrglez/pekarna-app`).
2. V `/home/nikbrglez/pekarna-app` naložite in razpakirajte `pekarna-brglez-neoserv.zip` (`app.js`, `package.json`, `backend/dist/`, `frontend/dist/`, `.env.example`), nato izbrišite `.zip`.
3. V **Setup Node.js App** preverite okoljske spremenljivke iz 5. poglavja, kliknite **Run NPM Install** in **Restart**.
4. Preverite `https://pekarna.nikbrglez.si` in `https://pekarna.nikbrglez.si/api/health`.

---

## 7. Pogoste težave in rešitve

- **Workflow `deploy` se ustavi pri `Manjkajo obvezni GitHub Actions Secrets`:** preverite vseh 5 obveznih secretov iz 4. poglavja.
- **`Host key verification failed`:** preverite, da je v `SSH_KNOWN_HOSTS` točen vnos za `[sh11.neoserv.si]:5050` (iz `ssh-keyscan -p 5050 sh11.neoserv.si`).
- **Stran še vedno kaže `It works!`:** preverite, da `app.js` ni več privzeti cPanelov in da je Passenger prejel `touch tmp/restart.txt` (ali kliknite **Restart** v cPanelu).
- **500 / napaka ob zagonu:** preverite `stderr.log` v `/home/nikbrglez/pekarna-app/`.
- **`database.status: "disconnected"`:** preverite obstoj in pravice pisanja za `/home/nikbrglez/pekarna-data` ter vrednost `DATABASE_PATH`.
- **Opozorilo `ExperimentalWarning: SQLite`:** v Node.js `22.24.0` je pričakovano in ne vpliva na delovanje.
