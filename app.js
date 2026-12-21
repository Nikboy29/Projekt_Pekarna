'use strict';

const fs = require('node:fs');
const path = require('node:path');

// Zagonska datoteka za cPanel (Setup Node.js App / Phusion Passenger).
// Privzeto nastavi produkcijski način in pot do SQLite baze zunaj mape aplikacije
// (/home/nikbrglez/pekarna-data/pekarna.db), da se baza ob posodobitvah ne izgubi.
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

if (!process.env.DATABASE_PATH) {
  process.env.DATABASE_PATH = path.resolve(__dirname, '..', 'pekarna-data', 'pekarna.db');
}

const serverEntry = path.resolve(__dirname, 'backend', 'dist', 'server.js');
const frontendIndex = path.resolve(__dirname, 'frontend', 'dist', 'index.html');

if (!fs.existsSync(serverEntry)) {
  throw new Error(
    `Manjka preveden backend (${serverEntry}). Pred namestitvijo izvedite produkcijski build.`,
  );
}

if (!fs.existsSync(frontendIndex)) {
  console.warn(
    `Opozorilo: manjka zgrajen frontend (${frontendIndex}). API bo deloval, uporabniški vmesnik pa ne.`,
  );
}

const { startServer } = require(serverEntry);
const instance = startServer();

module.exports = instance;
