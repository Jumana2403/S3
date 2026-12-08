const formular = document.getElementById("login-form");
const brugernavnFelt = document.getElementById("brugernavn");
const adgangskodeFelt = document.getElementById("adgangskode");
const besked = document.getElementById("besked");

async function logInd(event) {
  event.preventDefault();
  besked.innerText = "";

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        brugernavn: brugernavnFelt.value,
        password: adgangskodeFelt.value
      })
    });
    const data = await res.json();

    if (!res.ok) {
      besked.innerText = data.error;
      return;
    }

    if (data.rolle === "personale") {
      window.location.href = "patientliste.html";
    } else if (data.rolle === "patient") {
      window.location.href = "indtastdata.html";
    } else {
      besked.innerText = "Din konto mangler en gyldig rolle. Kontakt gruppen.";
    }
  } catch (err) {
    besked.innerText = "Kunne ikke kontakte serveren. Prøv igen.";
  }
}

formular.addEventListener("submit", logInd);
