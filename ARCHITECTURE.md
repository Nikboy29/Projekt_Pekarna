# Arhitektura aplikacije — Pekarna Brglez

Ta dokument opisuje trenutno arhitekturo po zaključeni **1. fazi razvoja** ter načrtovano nadgradnjo v naslednjih fazah skladno z dokumentom `Projekt-Pekarna.odt`.

---

## 1. Pregled sistema (1. faza)

Aplikacija je ločena na dva samostojna dela:

```text
┌─────────────────────────────┐        HTTP /api/health        ┌─────────────────────────────┐
│   Frontend (Odjemalec)      │ ──────────────────────────────► │   Backend (Strežnik)        │
│   React + TypeScript + Vite │ ◄────────────────────────────── │   Node.js + Express + TS    │
│   http://127.0.0.1:5173     │        JSON odgovor             │   http://127.0.0.1:3001     │
└─────────────────────────────┘                                 └──────────────┬──────────────┘
                                                                               │ node:sqlite
                                                                               ▼
                                                                ┌─────────────────────────────┐
                                                                │   SQLite podatkovna baza    │
                                                                │   backend/data/pekarna.db   │
                                                                └─────────────────────────────┘
```

- **V razvoju** Vite dev strežnik deluje kot proxy za poti `/api/*` in jih preusmerja na Express strežnik na vratih `3001`.
- **V produkciji (NEOSERV / cPanel)** zagonska datoteka `app.js` zažene Express strežnik (prek Phusion Passengerja), ki servira tako `/api/*` kot statične datoteke `frontend/dist/` na **isti domeni** (`https://pekarna.nikbrglez.si`), brez odvisnosti od `localhost`.
- **SQLite baza v produkciji** se privzeto hrani v `/home/nikbrglez/pekarna-data/pekarna.db` — zunaj `public_html` in zunaj mape aplikacije `/home/nikbrglez/pekarna-app`, da se ob posodobitvah ne izgubi.
- **CI/CD cevovod** (`.github/workflows/ci.yml` + `scripts/deploy-neoserv.sh`) izvaja preverjanja na Node.js `22` in ob uspešnem CI na `main` (ter ročno prek `workflow_dispatch`) varno posodobi NEOSERV prek SSH (z ohranitvijo cPanel simbolične povezave `node_modules`, varnostno kopijo, preverjanjem `/api/health` in samodejnim rollbackom ob napaki).
- **V Android (Capacitor) aplikaciji** se osnovni URL API strežnika nastavi prek spremenljivke `VITE_API_URL`.

---

## 2. Backend arhitektura (`backend/src/`)

Backend sledi večslojni zasnovi, ki omogoča enostavno razširljivost in testiranje:

- `server.ts`: vstopna točka aplikacije — naloži okoljske nastavitve, odpre povezavo s SQLite, zažene HTTP strežnik in poskrbi za varno zapiranje (`SIGINT`, `SIGTERM`).
- `app.ts`: tovarniška funkcija `createApp()`, ki nastavi CORS, `express.json()`, registrira poti in middleware za napake. Ločitev od `server.ts` omogoča enostavno testiranje s Supertest brez odpiranja mrežnih vrat.
- `routes/healthRoutes.ts`: definira pot `GET /api/health`.
- `controllers/healthController.ts`: pretvori rezultat storitve v HTTP odgovor (`200 OK` ali `503 Service Unavailable`).
- `services/healthService.ts`: sestavi objekt stanja sistema (`status`, `service`, `environment`, `timestamp`, `uptimeSeconds`, `database`).
- `database/connection.ts`: upravlja povezavo s SQLite prek vgrajenega modula `node:sqlite` (`DatabaseSync`). Vklopi `PRAGMA foreign_keys = ON` in za datotečne baze še `PRAGMA journal_mode = WAL`.
- `middleware/errorHandler.ts`: vrača strukturirana JSON sporočila za `404 Not Found` in nepričakovane napake `500 Internal Server Error`.
- `utils/env.ts`: varno branje in validacija okoljskih spremenljivk (`NODE_ENV`, `PORT`, `HOST`, `DATABASE_PATH`, `CORS_ORIGIN`).
- `types/api.ts`: skupni TypeScript vmesniki (`HealthResponse`, `ErrorResponse`).

### Zakaj `node:sqlite`?

Node.js (v22+/v24+/v26+) vključuje uradni modul `node:sqlite`. Prednosti za ta projekt:

- ni potrebe po dodatnem prevajanju C++ razširitev (`node-gyp`) na Windows računalnikih,
- polna podpora standardnemu SQLite SQL, pripravljenim poizvedbam in tujim ključem (`PRAGMA foreign_keys = ON`),
- preprosto testiranje z bazami v pomnilniku (`:memory:`).

---

## 3. Frontend arhitektura (`frontend/src/`)

Frontend je organiziran po odgovornostih:

- `main.tsx`: namesti React aplikacijo v element `#root` in uvozi osnovne CSS datoteke.
- `App.tsx`: osnovna lupina aplikacije (v 1. fazi prikazuje `HomePage`).
- `pages/HomePage.tsx`: začetna stran **Pekarna Brglez**, ki ob nalaganju preveri `GET /api/health` in omogoča ročno ponovno preverjanje povezave.
- `components/StatusCard.tsx`: ponovno uporabna kartica za prikaz stanja posamezne storitve (`loading`, `connected`, `error`).
- `services/api.ts`: funkcija `fetchHealth()` za komunikacijo z backendom.
- `utils/env.ts`: branje `VITE_API_URL` (v Jest testih zamenjano z `tests/envMock.ts`).
- `utils/formatStatus.ts`: čiste pomožne funkcije za pretvorbo stanja v slovenske oznake in oblikovanje časa.
- `types/health.ts`: TypeScript tipi za odziv API-ja in stanje UI-ja.
- `styles/variables.css` in `styles/main.css`: preprosto, prilagodljivo CSS oblikovanje (računalnik, tablica, telefon).

---

## 4. API končne točke (1. faza)

| Metoda | Pot           | Opis                                                          | Odziv                                                |
| ------ | ------------- | ------------------------------------------------------------- | ---------------------------------------------------- |
| `GET`  | `/api/health` | Preveri odzivnost Express strežnika in povezave s SQLite bazo | `200` (`status: "ok"`) ali `503` (`status: "error"`) |

Primer uspešnega odgovora:

```json
{
  "status": "ok",
  "service": "pekarna-brglez-backend",
  "environment": "development",
  "timestamp": "2026-12-21T18:30:00.000Z",
  "uptimeSeconds": 15,
  "database": {
    "status": "connected",
    "engine": "sqlite",
    "message": "Povezava s SQLite bazo deluje."
  }
}
```

---

## 5. Priprava na Capacitor (Android)

- `frontend/capacitor.config.json` določa `appId`, `appName`, `webDir: "dist"` in `androidScheme: "https"`.
- `frontend/vite.config.ts` nastavlja `base: './'`.
- `VITE_API_URL` omogoča usmerjanje klicev iz Android aplikacije na zunanji ali lokalni naslov Express strežnika.

---

## 6. Načrt za naslednje faze (iz `Projekt-Pekarna.odt`)

V **1. fazi** še niso izdelane poslovne tabele in funkcionalnosti. V naslednjih fazah bodo postopno dodane:

1. **Podatkovna shema SQLite** (najmanj 5 povezanih tabel s primarnimi in tujimi ključi: `izdelki`, `dobavnice`, `postavke_dobavnic`, `prodaja`, `postavke_prodaje`, ter dodatno uporabniki, ocene, delovni čas in predpomnilnik zunanjih API-jev).
2. **Poslovna logika**: vnos dnevnih dobavnic, evidentiranje prodaje s samodejnim zmanjševanjem zaloge in preprečevanjem negativne zaloge.
3. **Avtentikacija in varnost**: zaščita administratorskega menija z geslom (zgoščevanje gesel in varne seje/žetoni).
4. **Uporabniški in administratorski zasloni**: ponudba izdelkov, kontakt in delovni čas, ocenjevanje pekarne (1–5 zvezdic + komentar), statistika poslovanja (dnevno, tedensko, mesečno, letno).
5. **Zunanji API-ji**: Nominatim (`/search`) za lokacijo in Open-Meteo (`/v1/forecast`) za vreme s predpomnjenjem v SQLite bazi.
6. **Končni UI in Android APK**: produkcijski build za Windows in izdelava APK z uporabo Capacitorja.
