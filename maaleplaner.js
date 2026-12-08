import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

pool.on("error", (err) => {
  console.error("Databasen lukkede forbindelsen:", err.message);
});

export async function hentMinMaaleplan(brugerId) {
  const result = await pool.query(
    `SELECT maaleplaner.id AS maaleplan_id, maaleplaner.planlagt_tid
     FROM brugere
     JOIN maaleplaner ON brugere.patient_id = maaleplaner.patient_id
     WHERE brugere.id = $1
     ORDER BY maaleplaner.planlagt_tid, maaleplaner.id`,
    [brugerId]
  );
  return result.rows;
}
