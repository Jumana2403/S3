# Almas del af fælles login

Grundlag: Hagers commit 1ea51a5 (inklusive Jumanas login). Hagers sessionstore, cookieindstillinger, registrering og personlige måleplan er bevaret.

## Ændringer

- kraevLogin i server.js på alle syv data-routes, inklusive GET og POST. POST /api/login er åben. /api/me og /api/logout beholder Hagers egen kontrol.
- Patientliste og patientdetaljer henter loginstatus med GET /api/me, viser brugernavn og sender til login ved 401, også hvis sessionen udløber under hentning.
- Logout på begge patientsider samt link fra registrering til patientoversigt.
- Brugertabellen følger login-patient.sql. Ekstra programmer til automatisk kontooprettelse og test er taget ud af kodeafleveringen. Kontiene er allerede oprettet; oprettelsen skal ikke køres igen.

## Database udført 8. december 2026

Neon havde sessiontabellen men ingen brugertabel. brugere er nu oprettet fra Jumanas SQL: id, brugernavn, password_hash og patient_id. Der er oprettet alma, hager, jumana og underviser, alle knyttet til syntetiske Mette (patient 1). Individuelle tilfældige passwords ligger i en privat lokal fil uden for repositoryet. Der er ikke ændret målinger, måleplaner eller patienter.

Dette er en fælles kursusdemo med login. Den implementerer ikke særskilte personale-/patientrettigheder: alle loggede projektkonti har adgang til patientoversigten. Sessionen beholder id og brugernavn som i undervisningen og Hagers kode. En egentlig rollemodel og patientafgrænsning er separat videre arbejde.

## Test

24 integrationstests bestået mod lokal Express og gruppens Neon. Resultaterne er bevaret separat som lokal testdokumentation. Korrekt/forkert login, manglende felter, alle data-routes uden cookie, GET med cookie, session efter lokal servergenstart og logout med afvisning af den gamle cookie. Ingen gyldig POST med måledata blev sendt.

9 tests af frontendlogikken med simuleret DOM/fetch blev udført med lokale arbejdsredskaber. Det er ikke en ekstern brugertest eller en visuel mobiltest.

## Gentag test efter pensum

Brug api.http og browseren som i lektion 19 og 21:

1. Uden cookie: GET /api/me og alle data-routes skal svare 401.
2. POST /api/login uden felter skal svare 400; forkert password skal give 401.
3. Log ind med en projektkonto. Kontrollér 200 og brug cookie ved de følgende kald.
4. GET /api/me og patientoversigten skal virke. Skift mellem Mette og Kasper.
5. Genindlæs siden. Genstart derefter serveren og gentag GET /api/me med samme cookie; forvent 200.
6. Log ud. Gentag GET /api/me og GET /api/patients med gammel cookie; forvent 401.

De tidligere automatiske testprogrammer er bevaret uden for Git-projektet som arbejdsredskaber. De indgår ikke i hjemmesiden eller kodeafleveringen. Den ændrede version bruger location.href og app.listen(3000) som i undervisningen.

## Før Vercel-test

Saml ændringerne med gruppens gennemgang. Vercel skal have DATABASE_URL og en fast SESSION_SECRET; secret må ikke ændres mellem serverstarter. Sessiontabellen findes allerede. Test derefter på den endelige URL: login, /api/me, Sarahs patientoversigt, genindlæsning, logout og 401 uden cookie. Lokal bestået test er ikke dokumentation for Vercel.

## Pensum

Lektion 19: bcrypt, req.session.bruger, /api/me, logout, kraevLogin og frontendens loginstatus.
Lektion 21: PostgreSQL-sessionstore, beskyttelse af alle data-routes og 401 ved GET; Hagers store og Jumanas JOIN er bevaret.
