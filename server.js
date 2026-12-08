import express from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import cors from "cors";
import bcrypt from "bcryptjs";
import { findBruger } from "./brugere.js";
import { hentMinMaaleplan } from "./maaleplaner.js";
import { fileURLToPath } from "node:url";
import { hentPatienter, hentPatient, opretPatient } from "./patients.js";

import { hentMaalinger, hentMaaleplan, hentPlanlagteMaaletider, opretMaaling } from "./maalinger.js";

const app = express();
app.set("trust proxy", 1);

app.use(cors());
app.use(express.json());

const publicMappe = fileURLToPath(new URL("./public/", import.meta.url));
app.use(express.static(publicMappe));

const PgSession = connectPgSimple(session);

app.use(session({
  store: new PgSession({ conString: process.env.DATABASE_URL }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.VERCEL),
    maxAge: 60 * 60 * 1000
  }
}));

function kraevLogin(req, res, next) {
  if (!req.session.bruger) {
    return res.status(401).json({ error: "ikke logget ind" });
  }
  next();
}

app.post("/api/login", async (req, res) => {
  const { brugernavn, password } = req.body ?? {};
  if (!brugernavn || !password) {
    return res.status(400).json({ error: "brugernavn og password skal med" });
  }
  try {
    const bruger = await findBruger(brugernavn);
    const ok = bruger && (await bcrypt.compare(password, bruger.password_hash));
    if (!ok) {
      return res.status(401).json({ error: "forkert brugernavn eller password" });
    }
    req.session.bruger = { id: bruger.id, brugernavn: bruger.brugernavn, rolle: bruger.rolle };
    res.json(req.session.bruger);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "serverfejl" });
  }
});

app.get("/api/me", (req, res) => {
  if (!req.session.bruger) {
    return res.status(401).json({ error: "ikke logget ind" });
  }
  res.json(req.session.bruger);
});

app.post("/api/logout", (req, res) => {
  if (!req.session.bruger) {
    return res.status(401).json({ error: "ikke logget ind" });
  }

  req.session.destroy((err) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "kunne ikke logge ud" });
    }
    res.clearCookie("connect.sid");
    res.sendStatus(204);
  });
});

app.get("/api/min-maaleplan", kraevLogin, async (req, res) => {
  try {
    const maaletider = await hentMinMaaleplan(req.session.bruger.id);
    res.json({ brugernavn: req.session.bruger.brugernavn, maaletider });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "serverfejl" });
  }
});

app.get("/api/patients", kraevLogin, async (req, res) => {
  try {
    res.json(await hentPatienter());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "serverfejl" });
  }
});

app.get("/api/patients/:id", kraevLogin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(404).json({ error: "Patienten findes ikke" });
  }

  try {
    const patient = await hentPatient(id);
    if (!patient) {
      return res.status(404).json({ error: "Patienten findes ikke" });
    }
    res.json(patient);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "serverfejl" });
  }
});

app.get("/api/patients/:id/maaleplaner", kraevLogin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    return res.status(400).json({ error: "Ugyldigt patient-ID" });
  }

  try {
    const patient = await hentPatient(id);
    if (!patient) {
      return res.status(404).json({ error: "Patienten findes ikke" });
    }
    res.json(await hentPlanlagteMaaletider(id));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "serverfejl" });
  }
});

app.post("/api/patients", kraevLogin, async (req, res) => {
  const { cpr, navn } = req.body ?? {};
  if (!cpr || !navn) {
    return res.status(400).json({ error: "CPR og navn skal udfyldes" });
  }

  try {
    res.status(201).json(await opretPatient(cpr, navn));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "serverfejl" });
  }
});

app.get("/api/maalinger", kraevLogin, async (req, res) => {
  try {
    res.json(await hentMaalinger());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "serverfejl" });
  }
});

app.post("/api/maalinger", kraevLogin, async (req, res) => {
  const { maaleplan_id, blodsukker, maalt_tid } = req.body ?? {};
  if (!maaleplan_id || !blodsukker || !maalt_tid) {
    return res.status(400).json({ error: "Måleplan, blodsukker og målt tid skal udfyldes" });
  }
  if (!Number.isInteger(maaleplan_id) ||
      maaleplan_id < 1 || maaleplan_id > 2147483647 ||
      blodsukker !== Number(blodsukker) || blodsukker <= 0) {
    return res.status(400).json({ error: "Angiv et gyldigt måleplan-ID og en positiv blodsukkerværdi" });
  }

  const datoFormat = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/;
  let gyldigDato = false;

  if (typeof maalt_tid === "string" &&
      datoFormat.test(maalt_tid) &&
      !maalt_tid.startsWith("0000-")) {
    const tidspunkt = maalt_tid.replace(" ", "T");
    const medSekunder = tidspunkt.length === 16 ? tidspunkt + ":00" : tidspunkt;
    const dato = new Date(medSekunder + "Z");

    gyldigDato = !Number.isNaN(dato.getTime()) &&
      dato.toISOString().slice(0, 19) === medSekunder;
  }

  if (!gyldigDato) {
    return res.status(400).json({
      error: "Indtast en gyldig dato og et gyldigt klokkeslæt."
    });
  }

  try {
    const maaleplan = await hentMaaleplan(maaleplan_id, req.session.bruger.id);
    if (!maaleplan) {
      return res.status(400).json({ error: "Vælg en måletid fra din egen måleplan." });
    }
    res.status(201).json(await opretMaaling(maaleplan_id, blodsukker, maalt_tid));
  } catch (err) {
    if (err.code === "23505") {
      return res.status(400).json({
        error: "Der er allerede registreret en måling for denne måletid. Vælg en anden måletid."
      });
    }

    console.error(err);
    res.status(500).json({ error: "serverfejl" });
  }
});

app.use((req, res) => {
  res.status(404).json({ error: "Siden findes ikke" });
});

app.listen(3000);
