-- Kør på den eksisterende database; opret ikke brugertabellen igen.
ALTER TABLE brugere ADD COLUMN IF NOT EXISTS rolle VARCHAR(20) NOT NULL DEFAULT 'patient'
  CHECK (rolle IN ('patient', 'personale'));

UPDATE brugere SET rolle = 'personale' WHERE brugernavn IN ('Sarah', 'DSA');
UPDATE brugere SET rolle = 'patient' WHERE brugernavn IN ('Mette', 'Kasper');
