CREATE TABLE brugere (
  id SERIAL PRIMARY KEY,
  brugernavn VARCHAR(50) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  patient_id INTEGER REFERENCES patients (id)
);
