# Testiranje aplikacije — Pekarna Brglez

Ta dokument opisuje strategijo testiranja in dejanske rezultate preverjanj za **1. fazo razvoja**.

---

## 1. Avtomatski testi

### Backend (`backend/tests/`)

Uporabljeni orodji: **Jest** (`ts-jest`) in **Supertest**.

- `database.test.ts`
  - odpre SQLite bazo v pomnilniku (`:memory:`) in uspešno izvede ping (`SELECT 1 AS ok`),
  - ustvari imenik in datotečno SQLite bazo ter omogoči tuje ključe (`PRAGMA foreign_keys = ON`),
  - pravilno vrne `connected: false`, kadar povezava ni vzpostavljena.
- `health.test.ts`
  - `GET /api/health` vrne `200 OK` in `status: "ok"`, ko je SQLite baza povezana,
  - `GET /api/health` vrne `503 Service Unavailable`, ko povezava z bazo ni vzpostavljena,
  - neobstoječa pot (`/api/ne-obstaja`) vrne `404` v obliki JSON (`NOT_FOUND`).

### Frontend (`frontend/tests/`)

Uporabljeni orodji: **Jest** (`ts-jest`, `jest-environment-jsdom`) in **React Testing Library**.

- `HomePage.test.tsx`
  - prikaže naslov **Pekarna Brglez** ter uspešno povezavo s strežnikom (`Povezano`) in SQLite bazo (`Povezana (SQLite)`),
  - prikaže napako ob mrežni napaki (`Nedosegljiv`, `Ni povezana`),
  - prikaže napako ob odgovoru HTTP `503`,
  - omogoča ponovno preverjanje povezave prek gumba **Ponovno preveri povezavo**.

---

## 2. Zagon testov in preverjanj

Iz korenske mape projekta (`Projekt_Pekarna/`):

```powershell
# TypeScript preverjanje (strict mode)
npm.cmd run typecheck

# ESLint preverjanje kakovosti kode
npm.cmd run lint

# Prettier preverjanje oblikovanja
npm.cmd run format:check

# Vsi Jest testi (backend + frontend)
npm.cmd test

# Produkcijski build (backend + frontend)
npm.cmd run build
```

---

## 3. Rezultati preverjanja (1. faza — 21. 12. 2026)

| Preverjanje                  | Rezultat   | Podrobnosti                                                                          |
| ---------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| TypeScript (`typecheck`)     | ✅ Uspešno | Backend in frontend brez napak                                                       |
| ESLint (`lint`)              | ✅ Uspešno | 0 napak, 0 opozoril (po popravku `react-hooks/set-state-in-effect` v `HomePage.tsx`) |
| Prettier (`format:check`)    | ✅ Uspešno | Vse datoteke enotno oblikovane                                                       |
| Backend testi (`jest`)       | ✅ Uspešno | 2/2 suite, 6/6 testov opravljenih                                                    |
| Frontend testi (`jest`)      | ✅ Uspešno | 1/1 suite, 4/4 testov opravljenih                                                    |
| Produkcijski build (`build`) | ✅ Uspešno | `backend/dist/` in `frontend/dist/` uspešno zgrajena                                 |
| Dejanski zagon aplikacije    | ✅ Uspešno | Preverjen `GET /api/health` in frontend prek Vite proxyja                            |

---

## 4. Ročno preverjanje

1. Zaženite aplikacijo z `npm.cmd run dev`.
2. Odprite `http://127.0.0.1:5173` in preverite, ali obe kartici kažeta **Povezano** in **Povezana (SQLite)**.
3. Kliknite **Ponovno preveri povezavo** in preverite, ali se čas zadnjega preverjanja posodobi.
4. Odprite `http://127.0.0.1:3001/api/health` in preverite JSON odgovor (`status: "ok"`).
5. Začasno ustavite backend strežnik, kliknite **Ponovno preveri povezavo** in preverite, ali frontend jasno prikaže napako (`Nedosegljiv` / `Ni povezana`).

---

## 5. GitHub Actions CI

Datoteka `.github/workflows/ci.yml` samodejno ob vsakem `push` (na `main` in `feature/**`) ter `pull_request` (na `main`) izvede:

1. Namestitev odvisnosti (`npm ci` za koren, backend in frontend)
2. TypeScript type checking (`npm run typecheck`)
3. ESLint (`npm run lint`)
4. Prettier check (`npm run format:check`)
5. Jest teste (`npm test`)
6. Produkcijski build (`npm run build`)
