# Dnevnik promptov (PROMPTS.md)

V tej datoteki beležim glavne prompte in povzetke opravljenega dela po fazah razvoja aplikacije **Pekarna Brglez**.

---

## Faza 1 — Osnovna postavitev projekta (`feature/project-setup`)

**Datum:** 21. 12. 2026

### Prompt (povzetek / izvirna navodila)

> Začni prvo fazo razvoja aplikacije Pekarna Brglez.
> Najprej ponovno preberi celotno dokumentacijo `Projekt-Pekarna.odt` in upoštevaj vse projektne zahteve.
> Delaj izključno v obstoječem repozitoriju `Projekt_Pekarna`.
>
> 1. Git in GitHub: ustvari vejo `feature/project-setup` iz `main`, preklopi nanjo, ohrani `Projekt-Pekarna.odt`, ne spreminjaj `main`.
> 2. Tehnologije: React + TypeScript + Vite (frontend), Node.js + Express + TypeScript (backend), SQLite, CSS, Jest + React Testing Library, ESLint + Prettier, GitHub Actions CI, osnova za Capacitor. V PowerShellu uporabljaj `npm.cmd` in `npx.cmd`.
> 3. Struktura projekta: ločeni mapi `frontend/` in `backend/` s podmapami (`components`, `pages`, `services`, `types`, `utils`, `styles` ter `controllers`, `routes`, `services`, `database`, `types`, `utils`, `middleware`) in `tests/`. TypeScript strict mode.
> 4. Osnovno delovanje: preprosta začetna stran Pekarna Brglez s prikazom stanja povezave s strežnikom in bazo, Express strežnik, `GET /api/health`, osnovna povezava s SQLite, zagon obeh delov z enim ukazom.
> 5. Dokumentacija: `README.md`, `ARCHITECTURE.md`, `PROMPTS.md`, `TESTING.md`, `.gitignore`, `.env.example` (v slovenščini).
> 6. Testiranje in kakovost kode: testi za strežnik, `/api/health`, SQLite, začetno stran (uspešna in neuspešna povezava); `.github/workflows/ci.yml`.
> 7. Varnost: `.gitignore` izključi `node_modules`, `.env`, lokalne SQLite baze, `dist`, `coverage`, začasne datoteke in dnevnike.
> 8. Zaključek: izvedi teste, TypeScript preverjanje, ESLint, Prettier, produkcijski build, preveri dejansko delovanje in ustvari lokalne Git commite. Ne začni še poslovne logike, tabel baze, prijave, zaloge, prodaje, statistike ali končnega dizajna.

### Nadaljnji prompt (nadaljevanje po prekinitvi)

> Nadaljuj delo od točke, kjer si bil prekinjen. Najprej preveri trenutno stanje projekta, obstoječe datoteke, Git vejo, že izvedene spremembe in zgodovino pogovora. Dokončaj izključno trenutno fazo razvoja, posodobi dokumentacijo in `PROMPTS.md`, ne objavljaj sprememb na GitHub brez potrditve.

### Povzetek opravljenega dela

- Prebrana celotna specifikacija `Projekt-Pekarna.odt` (datoteka je ostala nespremenjena).
- Ustvarjena in aktivirana veja `feature/project-setup` iz `main`.
- Vzpostavljena struktura `frontend/` (React + TypeScript + Vite + CSS + Capacitor osnova) in `backend/` (Node.js + Express + TypeScript + `node:sqlite`) s strict TypeScript nastavitvami.
- Implementiran `GET /api/health` endpoint in osnovno preverjanje povezave s SQLite (`SELECT 1 AS ok`) brez poslovnih tabel.
- Izdelana preprosta začetna stran **Pekarna Brglez**, ki prikazuje stanje strežnika in baze ter omogoča ponovno preverjanje povezave.
- Pripravljena korenska skripta `npm.cmd run dev` za hkraten zagon obeh delov aplikacije.
- Napisani avtomatski Jest testi za backend (Supertest + SQLite) in frontend (React Testing Library).
- Konfigurirani ESLint, Prettier in GitHub Actions CI (`.github/workflows/ci.yml`).
- Napisana slovenska dokumentacija: `README.md`, `ARCHITECTURE.md`, `PROMPTS.md`, `TESTING.md`, `.env.example`, `.gitignore`.
- Rezultati preverjanj in testov so zabeleženi v `TESTING.md`.
