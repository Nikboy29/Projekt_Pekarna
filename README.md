# Pekarna Brglez

Spletna aplikacija za spremljanje zaloge, evidentiranje prodaje in pregled poslovanja pekarne **Pekarna Brglez**.

Ta repozitorij trenutno vsebuje **1. fazo razvoja**: osnovno postavitev projekta, Express strežnik, osnovno povezavo s SQLite podatkovno bazo, začetno React stran s prikazom stanja povezave, avtomatske teste, kakovost kode (ESLint, Prettier, TypeScript strict mode) ter GitHub Actions CI.

> Opomba: poslovna logika, tabele podatkovne baze, prijava, zaloga, prodaja, statistika in končni dizajn še **niso** del te faze.

---

## Uporabljene tehnologije

- **Frontend:** React, TypeScript (strict mode), Vite, CSS
- **Backend:** Node.js, Express, TypeScript (strict mode)
- **Podatkovna baza:** SQLite prek vgrajenega modula `node:sqlite` (`DatabaseSync`)
- **Testiranje:** Jest, React Testing Library, Supertest
- **Kakovost kode:** ESLint, Prettier, TypeScript
- **CI:** GitHub Actions (`.github/workflows/ci.yml`)
- **Mobilna priprava:** osnovna konfiguracija za Capacitor (`frontend/capacitor.config.json`)

---

## Struktura projekta

```text
Projekt_Pekarna/
├── Projekt-Pekarna.odt       # Originalna projektna dokumentacija
├── .github/workflows/ci.yml  # GitHub Actions CI cevovod
├── .env.example              # Primer okoljskih spremenljivk
├── .gitignore                # Izključene datoteke in mape
├── eslint.config.mjs         # ESLint konfiguracija
├── .prettierrc.json          # Prettier konfiguracija
├── package.json              # Korenski ukazi za zagon in preverjanje
├── backend/
│   ├── src/
│   │   ├── controllers/      # Obravnava HTTP zahtev
│   │   ├── routes/           # API poti (/api/health)
│   │   ├── services/         # Storitvena logika
│   │   ├── database/         # Povezava s SQLite bazo
│   │   ├── types/            # TypeScript tipi
│   │   ├── utils/            # Pomožne funkcije (okoljske spremenljivke)
│   │   ├── middleware/       # 404 in globalna obravnava napak
│   │   ├── app.ts            # Konfiguracija Express aplikacije
│   │   └── server.ts         # Zagon HTTP strežnika
│   └── tests/                # Jest + Supertest testi za backend
├── frontend/
│   ├── capacitor.config.json # Osnova za kasnejšo Android APK izdelavo
│   ├── src/
│   │   ├── components/       # Večkrat uporabne React komponente
│   │   ├── pages/            # Strani (HomePage)
│   │   ├── services/         # Komunikacija z backend API
│   │   ├── types/            # TypeScript tipi
│   │   ├── utils/            # Pomožne funkcije
│   │   ├── styles/           # CSS spremenljivke in osnovni slogi
│   │   ├── App.tsx           # Glavna komponenta
│   │   └── main.tsx          # Vstopna točka React aplikacije
│   └── tests/                # Jest + React Testing Library testi
├── README.md
├── ARCHITECTURE.md
├── PROMPTS.md
└── TESTING.md
```

---

## Predpogoji

- **Node.js** 22+ (priporočeno 24 LTS ali novejši; projekt je testiran z Node.js `v26.15.1`)
- **npm** 10+ (na Windows PowerShell, kjer so skripte `.ps1` lahko onemogočene, uporabljajte `npm.cmd` in `npx.cmd`)
- **Git**

---

## Namestitev

1. Klonirajte ali odprite mapo projekta `Projekt_Pekarna`.
2. Po želji kopirajte `.env.example` v `.env`:

   ```powershell
   Copy-Item .env.example .env
   ```

   Če datoteke `.env` ne ustvarite, se uporabijo varne privzete vrednosti za lokalni razvoj (`PORT=3001`, `DATABASE_PATH=./data/pekarna.db`, `CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173`).

3. Namestite vse odvisnosti (koren, backend in frontend):

   ```powershell
   npm.cmd install
   npm.cmd --prefix backend install
   npm.cmd --prefix frontend install
   ```

---

## Zagon aplikacije

### Zagon obeh delov hkrati (priporočeno)

Iz korenske mape projekta zaženite:

```powershell
npm.cmd run dev
```

To hkrati zažene:

- **Backend (Express + SQLite):** `http://127.0.0.1:3001`
  - Preverjanje delovanja API: `http://127.0.0.1:3001/api/health`
- **Frontend (Vite + React):** `http://127.0.0.1:5173`
  - V razvoju Vite samodejno preusmeri zahteve `/api/*` na backend (`http://127.0.0.1:3001`).

V brskalniku odprite: **`http://127.0.0.1:5173`**

Za zaustavitev obeh strežnikov pritisnite `Ctrl + C`.

### Ločen zagon

```powershell
npm.cmd run dev:backend
npm.cmd run dev:frontend
```

---

## Testiranje in preverjanje kakovosti kode

Vsi ukazi se izvajajo iz korenske mape projekta:

| Namen                                   | Ukaz (PowerShell)           |
| --------------------------------------- | --------------------------- |
| Preverjanje TypeScript tipov            | `npm.cmd run typecheck`     |
| ESLint pregled kode                     | `npm.cmd run lint`          |
| Prettier preverjanje oblikovanja        | `npm.cmd run format:check`  |
| Prettier samodejno oblikovanje          | `npm.cmd run format`        |
| Vsi Jest testi (backend + frontend)     | `npm.cmd test`              |
| Samo backend testi                      | `npm.cmd run test:backend`  |
| Samo frontend testi                     | `npm.cmd run test:frontend` |
| Produkcijski build (backend + frontend) | `npm.cmd run build`         |

---

## Produkcijski zagon (ista domena, brez `localhost`)

Po uspešnem buildu (`npm.cmd run build`) lahko celotno produkcijsko aplikacijo (Express API + zgrajen React frontend iz `frontend/dist/`) zaženete z:

```powershell
npm.cmd run start
```

Aplikacija uporablja zagonsko datoteko [app.js](./app.js), pripravljeno za **NEOSERV cPanel (Setup Node.js App / Phusion Passenger)** na **Node.js `22.24.0`**.

## Avtomatski deployment in NEOSERV produkcija

Projekt je pripravljen za objavo na **NEOSERV** (cPanel, Node.js `22.24.0`, `https://pekarna.nikbrglez.si`):

- **Avtomatski deployment:** GitHub Actions workflow [.github/workflows/ci.yml](./.github/workflows/ci.yml) in skripta [scripts/deploy-neoserv.sh](./scripts/deploy-neoserv.sh) ob uspešnem CI na `main` (ali ročno prek `workflow_dispatch` na `main`) varno posodobita strežnik prek SSH s `StrictHostKeyChecking=yes`, varnostno kopijo, preverjanjem `/api/health` in samodejnim rollbackom.
- **SQLite baza:** hrani se zunaj mape aplikacije (`/home/nikbrglez/pekarna-data/pekarna.db`), zato je posodobitve ne izbrišejo.
- **Rezervna ročna namestitev:** možna prek ZIP paketa (`release/pekarna-brglez-neoserv.zip`).

Podrobna navodila in seznam potrebnih GitHub Actions Secrets najdete v [DEPLOYMENT.md](./DEPLOYMENT.md).

---

## Priprava na Capacitor (Android APK)

V mapi `frontend/` je že pripravljena datoteka `capacitor.config.json` (`webDir: "dist"`), Vite pa uporablja `base: './'`, da relativne poti delujejo tudi v Android WebView okolju. URL strežnika se nastavi z okoljsko spremenljivko `VITE_API_URL` (npr. `https://pekarna.nikbrglez.si`).

V kasnejši fazi se bo dodalo `@capacitor/core`, `@capacitor/cli` in `@capacitor/android`.

---

## Nadaljnja dokumentacija

- [DEPLOYMENT.md](./DEPLOYMENT.md) — namestitev in posodabljanje na NEOSERV (cPanel, Node.js `22.24.0`)
- [ARCHITECTURE.md](./ARCHITECTURE.md) — arhitektura aplikacije in načrt za naslednje faze
- [TESTING.md](./TESTING.md) — strategija testiranja in rezultati prve faze
- [PROMPTS.md](./PROMPTS.md) — dnevnik glavnih promptov in povzetek sprememb
