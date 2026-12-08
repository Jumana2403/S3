import { Pool } from 'pg';
process.loadEnvFile(process.argv[2] || '.env');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
 const columns = await pool.query("SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_schema='public' AND table_name IN ('brugere','session') ORDER BY table_name, ordinal_position");
 console.log(JSON.stringify(columns.rows));
 const patients = await pool.query('SELECT id, navn FROM patients ORDER BY id');
 console.log(JSON.stringify({patients:patients.rows}));
 if(columns.rows.some(row=>row.table_name==='brugere')) {
 const users=await pool.query('SELECT id, brugernavn, patient_id FROM brugere ORDER BY id');
 console.log(JSON.stringify({users:users.rows}));
 }
} finally { await pool.end(); }
