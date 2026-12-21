# Namestitev na NEOSERV gostovanje (cPanel)

Navodila za objavo in posodabljanje aplikacije **Pekarna Brglez** na paketu **NEOSERV Zeleni** z uporabo orodja **Setup Node.js App** (Phusion Passenger).

---

## 1. Parametri gostovanja

| Parameter                             | Vrednost                                  |
| ------------------------------------- | ----------------------------------------- |
| Ponudnik / paket                      | NEOSERV — Zeleni                          |
| Nadzorna plošča                       | cPanel                                    |
| Node.js različica                     | `22.24.0`                                 |
| Application mode                      | `Production`                              |
| Application root                      | `/home/nikbrglez/pekarna-app`             |
| Application URL                       | `https://pekarna.nikbrglez.si`            |
| Application startup file              | `app.js`                                  |
| Pot do SQLite baze (zunaj aplikacije) | `/home/nikbrglez/pekarna-data/pekarna.db` |

> **Zakaj ločena mapa `/home/nikbrglez/pekarna-data/`?**
> Mapa je zunaj `public_html` (ni javno dostopna prek spleta) in zunaj `/home/nikbrglez/pekarna-app`, zato se podatkovna baza ob posodobitvah aplikacije nikoli ne prepiše ali izbriše.

---

## 2. Preverjanje združljivosti z Node.js `22.24.0`

| Komponenta / paket             | Zahtevani Node.js (`engines`)                       | Združljivo z `22.24.0`?                                                                                               |
| ------------------------------ | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `node:sqlite` (`DatabaseSync`) | Vgrajen od `22.5.0`, brez zastavice od `22.13.0`    | ✅ Da (v `22.24.0` deluje neposredno brez `--experimental-sqlite`; možen je neškodljiv `ExperimentalWarning` v logih) |
| `express` `5.3.0`              | `>= 18`                                             | ✅ Da                                                                                                                 |
| `cors` `2.8.6`                 | `>= 0.10`                                           | ✅ Da                                                                                                                 |
| `dotenv` `18.0.10`             | `>= 12`                                             | ✅ Da                                                                                                                 |
| `vite` `8.4.5` (build)         | `^20.19.0 \|\| >= 22.12.0`                          | ✅ Da                                                                                                                 |
| `eslint` `10.17.0` (razvoj/CI) | `^20.19.0 \|\| ^22.13.0 \|\| >= 24`                 | ✅ Da                                                                                                                 |
| `jest` `30.5.2` (razvoj/CI)    | `^18.14.0 \|\| ^20.0.0 \|\| ^22.0.0 \|\| >= 24.0.0` | ✅ Da                                                                                                                 |

- Express strežnik v produkciji uporablja `backend/dist/` in servira `frontend/dist/` na **isti domeni** (`https://pekarna.nikbrglez.si`).
- Produkcijski build frontenda in backenda **ni odvisen od `localhost`**.
- `app.js` je čista CommonJS zagonska datoteka, združljiva s Phusion Passengerjem (brez trdo nastavljenega `HOST` v produkciji).
- Korenski `package.json` vsebuje samo produkcijske `dependencies` (`express`, `cors`, `dotenv`), zato cPanel **Run NPM Install** ne namešča težkih razvojnih orodij in ne potrebuje prevajanja C++ razširitev.
- Opomba glede lokalnega testiranja: na razvojnem računalniku je bil nameščen Node.js `v26.15.1` (brez `nvm`/`fnm`/`volta`), zato Node 22 ni bil lokalno pognan; GitHub Actions CI (`.github/workflows/ci.yml`) pa je nastavljen na **`node-version: 22`**, da ob vsakem pushu/PR preveri združljivost z linijo 22.x.

---

## 3. Ročna namestitev z ZIP paketom (rezervna in hitra možnost)

Lokalno pripravljen ZIP paket: `release/pekarna-brglez-neoserv.zip` (mapa `release/` je v `.gitignore` in se ne nalaga na GitHub).

ZIP vsebuje samo:

- `app.js`
- `package.json` (samo produkcijske odvisnosti: `express`, `cors`, `dotenv`)
- `backend/dist/`
- `frontend/dist/`
- `.env.example` (kot referenca)

ZIP **ne vsebuje** `node_modules/`, `.env`, gesel, lokalnih SQLite baz, `src/` ali `tests/`.

### Koraki namestitve v cPanel

1. **Ustvarite mapo za SQLite bazo (zunaj aplikacije in `public_html`):**
   - V cPanel **File Manager** ustvarite mapo: `/home/nikbrglez/pekarna-data`
2. **Naložite in razpakirajte ZIP paket:**
   - Odprite `/home/nikbrglez/pekarna-app`.
   - Po potrebi naredite varnostno kopijo trenutnega testnega `app.js` (_It works!_).
   - Naložite `pekarna-brglez-neoserv.zip` v `/home/nikbrglez/pekarna-app` in ga razpakirajte (**Extract**).
   - Preverite, da so neposredno v `/home/nikbrglez/pekarna-app/`: `app.js`, `package.json`, `backend/dist/` in `frontend/dist/`.
   - Izbrišite naloženi `.zip` iz strežnika.
3. **Nastavite okoljske spremenljivke v Setup Node.js App:**
   - Odprite **Setup Node.js App** → uredite aplikacijo `pekarna-app`.
   - Preverite nastavitve:
     - Node.js version: `22.24.0`
     - Application mode: `Production`
     - Application root: `pekarna-app` (`/home/nikbrglez/pekarna-app`)
     - Application URL: `pekarna.nikbrglez.si`
     - Application startup file: `app.js`
   - V razdelku **Environment variables** dodajte:
     - `NODE_ENV` = `production`
     - `DATABASE_PATH` = `/home/nikbrglez/pekarna-data/pekarna.db`
     - _(po potrebi kasneje za Capacitor Android dodajte `CORS_ORIGIN`)_
   - Kliknite **Save**.
4. **Namestite odvisnosti v virtualno okolje cPanel:**
   - Na isti strani kliknite **Run NPM Install**.
   - cPanel samodejno uporabi svoje virtualno okolje Node.js `22.24.0` in namesti `express`, `cors` ter `dotenv`.
5. **Ponovno zaženite aplikacijo:**
   - Kliknite **Restart**.
6. **Preverite delovanje:**
   - Odprite `https://pekarna.nikbrglez.si` — prikazati se mora stran **Pekarna Brglez** s stanjem **Povezano** in **Povezana (SQLite)**.
   - Odprite `https://pekarna.nikbrglez.si/api/health` — vrniti se mora JSON z `"status": "ok"` in `"database": { "status": "connected", "engine": "sqlite" }`.
   - V File Managerju preverite, da se je ustvarila datoteka `/home/nikbrglez/pekarna-data/pekarna.db`.

---

## 4. Posodabljanje aplikacije (brez izgube baze)

1. Lokalno posodobite kodo in izvedite vsa preverjanja ter build:

   ```powershell
   npm.cmd run typecheck
   npm.cmd run lint
   npm.cmd run format:check
   npm.cmd test
   npm.cmd run build
   ```

2. Naložite novo vsebino (`app.js`, `package.json`, `backend/dist/`, `frontend/dist/`) v `/home/nikbrglez/pekarna-app`.
   - **Ne dotikajte se** mape `/home/nikbrglez/pekarna-data/`!
   - Datoteka `.env` (če jo uporabljate) ostane nespremenjena.
3. Če se je spremenil `package.json`, v cPanel **Setup Node.js App** kliknite **Run NPM Install**.
4. Kliknite **Restart**.
5. Preverite `https://pekarna.nikbrglez.si` in `https://pekarna.nikbrglez.si/api/health`.

---

## 5. Načrt za avtomatski deployment prek GitHub Actions (ko bo potrjen SSH dostop)

> **Status:** samo načrt — workflow za samodejno objavo še **ni** dodan, ker SSH dostop na NEOSERV paketu Zeleni še ni potrjen.

Ko bo SSH dostop potrjen, je priporočen potek takšen:

1. **SSH ključ (brez gesel v kodi):**
   - Na lokalnem računalniku ustvarite namenski SSH ključ samo za GitHub Actions.
   - Javni ključ dodajte v cPanel (**SSH Access → Manage SSH Keys → Authorize**).
   - V GitHub repozitoriju (**Settings → Secrets and variables → Actions**) shranite:
     - `NEOSERV_HOST` (strežnik / domena)
     - `NEOSERV_PORT` (SSH port gostovanja)
     - `NEOSERV_USER` (`nikbrglez`)
     - `NEOSERV_SSH_KEY` (zasebni ključ)
2. **Ločen job `deploy` v `.github/workflows/ci.yml`:**
   - Izvede se samo ob `push` na `main` in šele **po uspešnem** jobu `verify` (`needs: verify`).
   - V CI zgradi produkcijski `backend/dist` in `frontend/dist` ter pripravi čist runtime `package.json`.
   - Prek `rsync` / `scp` pošlje samo: `app.js`, `package.json`, `backend/dist/`, `frontend/dist/` v `/home/nikbrglez/pekarna-app/`.
   - **Izključi** `.env`, `node_modules/`, in nikoli ne spreminja `/home/nikbrglez/pekarna-data/`.
3. **Namestitev odvisnosti in restart Passengerja prek SSH:**
   - Aktivira cPanel Node.js virtualno okolje (`source /home/nikbrglez/nodevenv/pekarna-app/22/bin/activate && cd /home/nikbrglez/pekarna-app`).
   - Zažene `npm install --omit=dev`.
   - Za ponovni zagon Phusion Passengerja izvede `mkdir -p tmp && touch tmp/restart.txt`.
4. **Samodejno preverjanje po objavi (smoke check):**
   - Z `curl -sf https://pekarna.nikbrglez.si/api/health` potrdi, da nova različica deluje.

### Rezervna možnost brez SSH

Če SSH na paketu Zeleni ni omogočen, lahko uporabite:

- ročno nalaganje ZIP paketa `release/pekarna-brglez-neoserv.zip` prek cPanel File Managerja (opisano v 3. poglavju), ali
- FTPS prenos zgrajenih map (`app.js`, `package.json`, `backend/dist`, `frontend/dist`) ter nato **Run NPM Install** in **Restart** v cPanelu.

---

## 6. Pogoste težave in rešitve

- **Stran še vedno kaže `It works!`:** preverite, da je stari `app.js` prepisan in da ste v cPanelu kliknili **Restart**.
- **500 / Passenger napaka ob zagonu:** preverite `stderr.log` v `/home/nikbrglez/pekarna-app/` in potrdite, da sta v mapi `backend/dist/server.js` in `frontend/dist/index.html` ter da ste zagnali **Run NPM Install**.
- **`database.status: "disconnected"`:** preverite pravice pisanja in obstoj mape `/home/nikbrglez/pekarna-data` ter vrednost spremenljivke `DATABASE_PATH`.
- **Opozorilo `ExperimentalWarning: SQLite` v logu:** v Node.js `22.24.0` je to pričakovano in ne vpliva na delovanje aplikacije.
