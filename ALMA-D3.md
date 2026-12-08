# Almas del af fælles login

Grundlag: Hagers commit 1ea51a5 (inklusive Jumanas login). Hagers sessionstore, cookieindstillinger, registrering og personlige måleplan er bevaret.

## Ændringer

- kraevLogin i server.js på alle syv data-routes, inklusive GET og POST. POST /api/login er åben. /api/me og /api/logout beholder Hagers egen kontrol.
- Patientliste og patientdetaljer henter loginstatus med GET /api/me, viser brugernavn og sender til login ved 401, også hvis sessionen udløber under hentning.
- Logout på begge patientsider samt link fra registrering til patientoversigt.
- Port kan vælges med PORT ved lokal test; standard er fortsat 3000.
- scripts/opret-testkonti.js opretter brugertabellen fra login-patient.sql, hvis den mangler, og fire bcrypt-konti. Eksisterende konti overskrives ikke. Skal kun køres lokalt.

## Database udført 8. december 2026

Neon havde sessiontabellen men ingen brugertabel. brugere er nu oprettet fra Jumanas SQL: id, brugernavn, password_hash og patient_id. Der er oprettet alma, hager, jumana og underviser, alle knyttet til syntetiske Mette (patient 1). Individuelle tilfældige passwords ligger i en privat lokal fil uden for repositoryet. Der er ikke ændret målinger, måleplaner eller patienter.

Dette er en fælles kursusdemo med login. Den implementerer ikke særskilte personale-/patientrettigheder: alle loggede projektkonti har adgang til patientoversigten. Sessionen beholder id og brugernavn som i undervisningen og Hagers kode. En egentlig rollemodel og patientafgrænsning er separat videre arbejde.

## Test

24 integrationstests bestået mod lokal Express og gruppens Neon. Se tests/login-resultater.json. Korrekt/forkert login, manglende felter, alle data-routes uden cookie, GET med cookie, session efter lokal servergenstart og logout med afvisning af den gamle cookie. Ingen gyldig POST med måledata blev sendt.

9 tests af frontendlogikken med simuleret DOM/fetch: tests/patientsider.js. Det er ikke en ekstern brugertest eller en visuel mobiltest.

Gentag fra projektmappen:

    node tests/patientsider.js
    node tests/login-integration.js /sti/til/.env /privat/sti/til/testkonti.json

## Før Vercel-test

Saml ændringerne med gruppens gennemgang. Vercel skal have DATABASE_URL og en fast SESSION_SECRET; secret må ikke ændres mellem serverstarter. Sessiontabellen findes allerede. Test derefter på den endelige URL: login, /api/me, Sarahs patientoversigt, genindlæsning, logout og 401 uden cookie. Lokal bestået test er ikke dokumentation for Vercel.

## Pensum

Lektion 19: bcrypt, req.session.bruger, /api/me, logout, kraevLogin og frontendens loginstatus.
Lektion 21: PostgreSQL-sessionstore, beskyttelse af alle data-routes og 401 ved GET; Hagers store og Jumanas JOIN er bevaret.
