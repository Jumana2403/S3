import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

pool.on("error", (err) => {
  console.error("Databasen lukkede forbindelsen:", err.message);
});

export async function hentMaalinger() {
  const result = await pool.query(
    "SELECT id, maaleplan_id, blodsukker, maalt_tid::text FROM maalinger ORDER BY id"
  );
  return result.rows;
}

export async function hentPlanlagteMaaletider(patientId) {
  const result = await pool.query(
    "SELECT id, planlagt_tid::text FROM maaleplaner WHERE patient_id = $1 ORDER BY planlagt_tid, id",
    [patientId]
  );
  const maaletider = [];
  for (const plan of result.rows) {
    maaletider.push({
      maaleplan_id: plan.id,
      planlagt_tid: plan.planlagt_tid
    });
  }
  return maaletider;
}

export async function hentMaaleplan(id, brugerId) {
  const result = await pool.query(
    `SELECT maaleplaner.id
     FROM brugere
     JOIN maaleplaner ON brugere.patient_id = maaleplaner.patient_id
     WHERE maaleplaner.id = $1 AND brugere.id = $2`,
    [id, brugerId]
  );
  return result.rows[0];
}

export async function opretMaaling(maaleplanId, blodsukker, maaltTid) {
  const result = await pool.query(
    "INSERT INTO maalinger (maaleplan_id, blodsukker, maalt_tid) VALUES ($1, $2, $3) RETURNING id, maaleplan_id, blodsukker, maalt_tid::text",
    [maaleplanId, blodsukker, maaltTid]
  );
  return result.rows[0];
}
