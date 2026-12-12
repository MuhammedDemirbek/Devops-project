let startbudget = Number(localStorage.getItem("startbudget")) || 0;
let transacties = JSON.parse(localStorage.getItem("transacties")) || [];

const startbudgetVeld = document.getElementById("startbudget");
const omschrijvingVeld = document.getElementById("omschrijving");
const bedragVeld = document.getElementById("bedrag");

function opslaan() {
  localStorage.setItem("startbudget", startbudget);
  localStorage.setItem("transacties", JSON.stringify(transacties));
}

function toonOverzicht() {
  let inkomsten = 0;
  let uitgaven = 0;

  const lijst = document.getElementById("lijst");
  lijst.innerHTML = "";

  for (const t of transacties) {
    if (t.soort === "inkomst") {
      inkomsten += t.bedrag;
    } else {
      uitgaven += t.bedrag;
    }

    const item = document.createElement("li");
    const teken = t.soort === "inkomst" ? "+" : "-";
    item.textContent = `${teken} € ${t.bedrag.toFixed(2)} — ${t.omschrijving}`;
    item.classList.add(t.soort);
    lijst.appendChild(item);
  }

  const overgebleven = startbudget + inkomsten - uitgaven;

  document.getElementById("totaal-inkomsten").textContent = inkomsten.toFixed(2);
  document.getElementById("totaal-uitgaven").textContent = uitgaven.toFixed(2);
  document.getElementById("overgebleven").textContent = overgebleven.toFixed(2);
  document.getElementById("overgebleven").classList.toggle("rood", overgebleven < 0);
}

function voegToe(soort) {
  const omschrijving = omschrijvingVeld.value.trim();
  const bedrag = Number(bedragVeld.value);

  if (omschrijving === "" || !(bedrag > 0)) {
    alert("Vul een omschrijving en een positief bedrag in.");
    return;
  }

  transacties.push({ soort: soort, omschrijving: omschrijving, bedrag: bedrag });
  opslaan();
  toonOverzicht();

  omschrijvingVeld.value = "";
  bedragVeld.value = "";
}

function resetAlles() {
  if (!confirm("Weet je zeker dat je alles wilt wissen?")) {
    return;
  }

  startbudget = 0;
  transacties = [];
  localStorage.removeItem("startbudget");
  localStorage.removeItem("transacties");

  startbudgetVeld.value = "";
  omschrijvingVeld.value = "";
  bedragVeld.value = "";
  toonOverzicht();
}

document.getElementById("startbudget-knop").addEventListener("click", function () {
  startbudget = Number(startbudgetVeld.value) || 0;
  opslaan();
  toonOverzicht();
});

document.getElementById("inkomst-knop").addEventListener("click", function () {
  voegToe("inkomst");
});

document.getElementById("uitgave-knop").addEventListener("click", function () {
  voegToe("uitgave");
});

document.getElementById("reset-knop").addEventListener("click", resetAlles);

startbudgetVeld.value = startbudget || "";
toonOverzicht();