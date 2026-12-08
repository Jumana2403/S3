CREATE TABLE brugere (
  id SERIAL PRIMARY KEY,
  brugernavn VARCHAR(50) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  rolle VARCHAR(20) NOT NULL DEFAULT 'patient' CHECK (rolle IN ('patient', 'personale')),
  patient_id INTEGER REFERENCES patients (id)
);
