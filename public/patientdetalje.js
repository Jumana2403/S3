let patientId = 0;

const navn = document.getElementById("patient-navn");
const idTekst = document.getElementById("patient-id");
const liste = document.getElementById("maaleplan");
const besked = document.getElementById("detalje-besked");

async function hentPatientforloeb() {
  try {
    patientId = Number(sessionStorage.getItem("s3_valgt_patient_id"));
  } catch {
    besked.innerText = "Patientvalget kunne ikke læses. Tillad browserlager for siden, og vælg en patient fra patientlisten.";
    return;
  }

  if (!(patientId > 0)) {
    besked.innerText = "Patient-ID mangler eller er ugyldigt. Vælg en patient fra patientlisten.";
    return;
  }

  try {
    const patientSvar = await fetch("/api/patients/" + patientId);
    if (patientSvar.status === 401) {
      window.location.replace("login.html");
      return;
    }
    if (patientSvar.status === 404) {
      besked.innerText = "Patienten findes ikke. Vælg en patient fra patientlisten.";
      return;
    }
    if (!patientSvar.ok) {
      throw new Error("Kunne ikke hente patienten.");
    }
    const patient = await patientSvar.json();
    navn.textContent = patient.navn;
    idTekst.textContent = "Patient-ID: " + patient.id;

    const planSvar = await fetch("/api/patients/" + patientId + "/maaleplaner");
    if (planSvar.status === 401) {
      window.location.replace("login.html");
      return;
    }
    if (!planSvar.ok) {
      throw new Error("Kunne ikke hente måleplanen.");
    }
    const planer = await planSvar.json();

    if (planer.length === 0) {
      besked.innerText = "Patienten har ingen planlagte måletider.";
      return;
    }

    const maalingSvar = await fetch("/api/maalinger");
    if (maalingSvar.status === 401) {
      window.location.replace("login.html");
      return;
    }
    if (!maalingSvar.ok) {
      throw new Error("Kunne ikke hente målingerne.");
    }
    const maalinger = await maalingSvar.json();
    visMaaleplan(planer, maalinger);
    besked.innerText = "Viser " + planer.length + " planlagte måletider for " + patient.navn + ".";
  } catch {
    liste.innerHTML = "";
    besked.innerText = "Patientens måleforløb kunne ikke hentes. Prøv at genindlæse siden.";
  }
}

function visMaaleplan(planer, maalinger) {
  liste.innerHTML = "";
  const nu = new Date();

  for (const plan of planer) {
    let maaling = null;
    for (const registrering of maalinger) {
      if (Number(registrering.maaleplan_id) === Number(plan.maaleplan_id)) {
        maaling = registrering;
      }
    }
    const raekke = document.createElement("tr");
    const planlagtTid = document.createElement("td");
    const faktiskTid = document.createElement("td");
    const blodsukker = document.createElement("td");
    const status = document.createElement("td");
    const statusTekst = document.createElement("span");

    planlagtTid.textContent = visTidspunkt(plan.planlagt_tid);
    faktiskTid.textContent = "Ikke registreret";
    blodsukker.textContent = "Ikke registreret";
    statusTekst.classList.add("status");

    if (maaling) {
      faktiskTid.textContent = visTidspunkt(maaling.maalt_tid);
      blodsukker.textContent = maaling.blodsukker;
      statusTekst.textContent = "Registreret";
      statusTekst.classList.add("status-udfoert");
    } else if (new Date(plan.planlagt_tid) < nu) {
      statusTekst.textContent = "Mangler registrering";
      statusTekst.classList.add("status-mangler");
    } else {
      statusTekst.textContent = "Planlagt";
      statusTekst.classList.add("status-planlagt");
    }

    status.append(statusTekst);
    raekke.append(planlagtTid, faktiskTid, blodsukker, status);
    liste.append(raekke);
  }
}

function visTidspunkt(tidspunkt) {
  if (!tidspunkt) {
    return "Tidspunkt ikke oplyst";
  }
  return tidspunkt;
}

startSide();

async function startSide() {
  try {
    const svar = await fetch("/api/me");
    if (svar.status === 401) {
      window.location.replace("login.html");
      return;
    }
    if (!svar.ok) {
      throw new Error("Loginstatus kunne ikke hentes.");
    }
    const bruger = await svar.json();
    document.getElementById("login-status").textContent = "Logget ind som " + bruger.brugernavn;
    await hentPatientforloeb();
  } catch {
    besked.innerText = "Loginstatus kunne ikke hentes. Prøv at genindlæse siden.";
  }
}

async function logUd() {
  try {
    const svar = await fetch("/api/logout", { method: "POST" });
    if (svar.status === 204 || svar.status === 401) {
      try {
        sessionStorage.removeItem("s3_valgt_patient_id");
      } catch {
        // Logout virker også, hvis browserlager er blokeret.
      }
      window.location.replace("login.html");
      return;
    }
  } catch {
    // Vis samme fejl, hvis serveren ikke kan kontaktes.
  }
  document.getElementById("logud-besked").textContent = "Kunne ikke logge ud. Prøv igen.";
}

document.getElementById("logud").addEventListener("click", logUd);
