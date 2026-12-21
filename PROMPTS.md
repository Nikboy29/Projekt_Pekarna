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

---

## Priprava na objavo na NEOSERV gostovanju (`feature/neoserv-deployment`)

**Datum:** 21. 12. 2026

### Prompt (povzetek)

> Pripravi aplikacijo za objavo na NEOSERV gostovanju (paket Zeleni, cPanel, Node.js `22.24.0`, Production, `/home/nikbrglez/pekarna-app`, `https://pekarna.nikbrglez.si`, startup file `app.js`). Preveri združljivost z Node.js `22.24.0` in `node:sqlite`, pripravi produkcijski build, zagonsko datoteko `app.js`, serviranje React aplikacije in API-ja na isti domeni brez odvisnosti od `localhost`, shranjevanje SQLite baze zunaj javnih map in mape aplikacije, kompatibilnost s cPanel virtualnim okoljem, ZIP paket brez `node_modules`/`.env`/baz/gesel, načrt za GitHub Actions SSH deployment ter `DEPLOYMENT.md`. Ne začenjaj druge faze in ne objavljaj na GitHub brez potrditve.

### Povzetek opravljenega dela

- Ustvarjena veja `feature/neoserv-deployment` iz posodobljene veje `main`.
- Preverjena združljivost vseh paketov (`express`, `cors`, `dotenv`, `vite`, `eslint`, `jest`) in `node:sqlite` (`DatabaseSync`, brez zastavice od `22.13.0`) z Node.js `22.24.0`.
- Dodana zagonska datoteka `app.js` za cPanel / Phusion Passenger (privzeto `NODE_ENV=production` in `DATABASE_PATH=/home/nikbrglez/pekarna-data/pekarna.db`).
- Express strežnik nadgrajen za produkcijsko serviranje `frontend/dist/` z SPA fallbackom (`/{*splat}`), pri čemer `/api/*` poti ostajajo ločene in vračajo JSON odgovore (`200`/`503`/`404`).
- V produkciji odstranjena odvisnost od `localhost` (privzeti `corsOrigins: []` in brez trdo nastavljenega `HOST`).
- V korenski `package.json` dodane samo produkcijske `dependencies` (`cors`, `dotenv`, `express`) in `engines.node >= 22.13.0` za cPanel **Run NPM Install**.
- GitHub Actions CI posodobljen na `node-version: 22` za neposredno preverjanje združljivosti z linijo Node.js 22.x.
- Dodana testa za produkcijsko SPA serviranje in same-origin (`backend/tests/static.test.ts`).
- Pripravljen čisti ZIP paket za ročno namestitev (`release/pekarna-brglez-neoserv.zip`, izključen prek `.gitignore`).
- Ustvarjen `DEPLOYMENT.md` ter posodobljeni `README.md`, `ARCHITECTURE.md` in `PROMPTS.md`.

---

## Implementacija avtomatskega GitHub Actions deploymenta (`feature/neoserv-deployment`)

**Datum:** 21. 12. 2026

### Prompt (povzetek)

> Objavi razvojno vejo `feature/neoserv-deployment` na GitHub in preveri CI na Node.js 22. Implementiraj varen avtomatski deployment prek GitHub Actions za NEOSERV (`sh11.neoserv.si:5050`, `nikbrglez`, Node.js `22.24.0`, `/home/nikbrglez/pekarna-app`, `/home/nikbrglez/pekarna-data`, `https://pekarna.nikbrglez.si`), ki teče samo ob uspešnem CI na `main` ali prek `workflow_dispatch` z `main`, uporablja GitHub Secrets (`SSH_HOST`, `SSH_PORT`, `SSH_USER`, `SSH_PRIVATE_KEY`, `SSH_PASSPHRASE`, `SSH_KNOWN_HOSTS`) s strogim preverjanjem host key, ohrani cPanel `node_modules` symlink, `tmp`, lokalne nastavitve in SQLite bazo, naredi varnostno kopijo, preveri delovanje po objavi, ob napaki izvede samodejni rollback ter prepreči sočasne deploymente. Posodobi dokumentacijo in izvedi vse teste. Ne združuj v `main` brez potrditve in ne začenjaj druge faze.

### Povzetek opravljenega dela

- Objavljena veja `feature/neoserv-deployment` na GitHub in preverjen zagon CI na Node.js 22.
- Razširjen `.github/workflows/ci.yml` z `workflow_dispatch`, pripravljanjem artefakta `pekarna-deploy-bundle` na `main` in ločenim jobom `deploy` (`needs: verify`, `concurrency: deploy-neoserv`, `StrictHostKeyChecking=yes`, podpora za `SSH_PASSPHRASE`).
- Dodana skripta `scripts/deploy-neoserv.sh` za varno posodobitev na NEOSERV: varnostna kopija (zadnjih 5), zaščita `pekarna-data`, ohranitev `node_modules` symlinka in `tmp`, `source .../nodevenv/.../activate`, `npm install --omit=dev`, `touch tmp/restart.txt`, preverjanje `/` in `/api/health` (SQLite `connected`) ter samodejni rollback ob napaki.
- Dodana `.gitattributes` za `LF` konce vrstic pri `*.sh`.
- Posodobljeni `DEPLOYMENT.md` (z natančnimi navodili za GitHub Actions Secrets), `README.md`, `ARCHITECTURE.md` in `PROMPTS.md`.
