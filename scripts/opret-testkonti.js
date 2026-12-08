import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

// Kør kun lokalt. Adgangskoder skrives uden for Git-projektet.
process.loadEnvFile(process.argv[2] || '.env');
const fil = process.argv[3];
if (!fil) throw new Error('Angiv en privat fil til testkontiene.');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query('BEGIN');
  const findes = await client.query("SELECT to_regclass('public.brugere') AS tabel");
  if (!findes.rows[0].tabel) {
    await client.query(await readFile(new URL('../login-patient.sql', import.meta.url), 'utf8'));
  }
  const konti = [];
  for (const brugernavn of ['alma', 'hager', 'jumana', 'underviser']) {
    const eksisterer = await client.query('SELECT id FROM brugere WHERE brugernavn = $1', [brugernavn]);
    if (eksisterer.rows.length) throw new Error('Kontoen findes allerede: ' + brugernavn + '. Ingen konti ændres.');
    const password = randomBytes(15).toString('base64url');
    const hash = await bcrypt.hash(password, 10);
    // Syntetisk projektkonto knyttet til Mette; dette er ikke en rollemodel.
    await client.query('INSERT INTO brugere (brugernavn, password_hash, patient_id) VALUES ($1, $2, $3)', [brugernavn, hash, 1]);
    konti.push({ brugernavn, password, patient_id: 1 });
  }
  await writeFile(fil, JSON.stringify(konti, null, 2), { mode: 0o600, flag: 'wx' });
  await client.query('COMMIT');
  console.log('Fire syntetiske konti oprettet. Adgangskoder gemt i den private fil.');
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally { client.release(); await pool.end(); }
