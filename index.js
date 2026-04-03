"use strict";

const URL_LOCALE = "http://localhost:3000";

const searchInput    = document.getElementById("searchInput");
const searchResults  = document.getElementById("searchResults");
const btnClearSearch = document.getElementById("btnClearSearch");
const btnDrawChart   = document.getElementById("btnDrawChart");
const btnSaveChart   = document.getElementById("btnSaveChart");
const canvas         = document.getElementById("mainChart");
const chartTypeBtns  = document.getElementById("chartTypeBtns");
const chartTypes     = chartTypeBtns.querySelectorAll("button");

const STILI_MAPPA = {
  streets:   myMapLibre.neutralStyle,
  satellite: myMapLibre.satelliteStyle,
  dark:      myMapLibre.darkStyle,
  topo:      myMapLibre.topoStyle,
};

let tuttiSimboli       = [];
let listaAziende       = [];
let chart              = null;
let stiloMappaCorrente = "streets";

let aziendaSelezionata = null;


inizializzaApp();
caricaDatiRicerca();


async function inizializzaApp() {
  const quotazioni = await richiestaLocale("/GLOBAL_QUOTE");
  if (quotazioni) {
    renderCarteKPI(quotazioni.slice(0, 4));
    renderTickerHero(quotazioni.slice(0, 6));
  }
}


async function caricaDatiRicerca() {
  const dati = await richiestaLocale("/SYMBOL_SEARCH");
  if (dati) tuttiSimboli = dati;
}


async function richiestaLocale(endpoint) {
  const httpResponse = await ajax.sendRequest("GET", URL_LOCALE + endpoint)
    .catch(ajax.errore);
  if (!httpResponse) return null;
  return httpResponse.data;
}


searchInput.addEventListener("keyup", function () {
  const query = this.value.trim();
  btnClearSearch.classList.toggle("d-none", query.length === 0);
  if (query.length < 2) {
    searchResults.innerHTML = "";
    return;
  }
  eseguiRicerca(query);
});

btnClearSearch.addEventListener("click", function () {
  searchInput.value = "";
  searchResults.innerHTML = "";
  btnClearSearch.classList.add("d-none");
  searchInput.focus();
});

async function eseguiRicerca(query) {
  const q = query.toLowerCase();

  const risultati = tuttiSimboli.filter(function (s) {
    return s["1. symbol"].toLowerCase().includes(q) ||
           s["2. name"].toLowerCase().includes(q);
  });

  searchResults.innerHTML = "";

  if (risultati.length === 0) {
    searchResults.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-emoji-frown"></i>
        <p>Nessun risultato trovato</p>
      </div>`;
    return;
  }

  for (let s of risultati) {
    const div = document.createElement("div");
    div.classList.add("search-result-card");
    div.innerHTML = `
      <div class="search-sym-badge">${s["1. symbol"]}</div>
      <div>
        <div class="search-result-name">${s["2. name"]}</div>
        <div class="search-result-region">
          ${bandieraRegione(s["4. region"])} ${s["4. region"] || ""}
        </div>
      </div>
    `;

    div.addEventListener("click", async function () {
      await selezionaAzienda(s["1. symbol"], s["2. name"]);
    });

    searchResults.appendChild(div);
  }
}


async function selezionaAzienda(simbolo, nome) {
  searchInput.value = simbolo;
  searchResults.innerHTML = "";
  btnClearSearch.classList.remove("d-none");

  const tutteSerie = await richiestaLocale("/TIME_SERIES_MONTHLY");
  if (!tutteSerie) {
    showBottomMessage("Dati storici non disponibili", "errore");
    return;
  }

  const serieAzienda = tutteSerie.find(function (s) {
    return s.symbol === simbolo;
  });

  if (!serieAzienda) {
    showBottomMessage("Serie storica non trovata per " + simbolo, "errore");
    return;
  }

  listaAziende = [{
    nome:       nome,
    simbolo:    simbolo,
    timeSeries: serieAzienda["Monthly Time Series"]
  }];

  document.getElementById("chartSymbolBadge").textContent = simbolo;
  document.getElementById("chartTitle").textContent = `Andamento storico: ${nome}`;

  disegnaGrafico();
  caricaQuotazione(simbolo);
  caricaOverviewEMappa(simbolo);
}


async function caricaQuotazione(simbolo) {
  const quotazioni = await richiestaLocale("/GLOBAL_QUOTE");
  if (!quotazioni) return;

  const dato = quotazioni.find(function (q) {
    return q["01. symbol"] === simbolo;
  });

  if (!dato) {
    showBottomMessage("Quotazione non trovata per " + simbolo, "errore");
    return;
  }
  renderTabellaQuotazione(dato);
}

function renderTabellaQuotazione(azienda) {
  const griglia = document.getElementById("quoteGrid");

  document.getElementById("quoteEmpty").classList.add("d-none");
  document.getElementById("quoteData").classList.remove("d-none");
  document.getElementById("quoteSymbolBadge").textContent = azienda["01. symbol"];

  const campi = [
    { label: "Simbolo",        val: azienda["01. symbol"] },
    { label: "Prezzo",         val: "$" + formattaNumero(azienda["05. price"]) },
    { label: "Apertura",       val: "$" + formattaNumero(azienda["02. open"]) },
    { label: "Massimo",        val: "$" + formattaNumero(azienda["03. high"]) },
    { label: "Minimo",         val: "$" + formattaNumero(azienda["04. low"]) },
    { label: "Chiusura prec.", val: "$" + formattaNumero(azienda["08. previous close"]) },
    { label: "Variazione",     val: azienda["09. change"] },
    { label: "Var. %",         val: azienda["10. change percent"] },
    { label: "Volume",         val: formattaVolume(azienda["06. volume"]) },
    { label: "Ultima seduta",  val: azienda["07. latest trading day"] },
  ];

  griglia.innerHTML = "";
  for (let campo of campi) {
    const isPositivo = !String(campo.val).startsWith("-");
    const classeValore = (campo.label === "Variazione" || campo.label === "Var. %")
      ? (isPositivo ? "quote-metric-value up" : "quote-metric-value down")
      : "quote-metric-value";

    const div = document.createElement("div");
    div.classList.add("col-6", "col-md-4");
    div.innerHTML = `
      <div class="quote-metric">
        <div class="quote-metric-label">${campo.label}</div>
        <div class="${classeValore}">${campo.val}</div>
      </div>
    `;
    griglia.appendChild(div);
  }
}


async function caricaOverviewEMappa(simbolo) {
  const tutteOverview = await richiestaLocale("/OVERVIEW");
  if (!tutteOverview) return;

  const ov = tutteOverview.find(function (o) {
    return o.Symbol == simbolo;
  });

  renderOverview(ov, simbolo);

  if (ov && ov.Address) {
   
    aziendaSelezionata = {
      address: ov.Address,
      name:    ov.Name || simbolo,
      simbolo: simbolo
    };
    await avviaMappaAzienda(aziendaSelezionata.address, aziendaSelezionata.name, aziendaSelezionata.simbolo);
  }
}

function renderOverview(ov, simbolo) {
  const panel = document.getElementById("overviewPanel");
  if (!ov) {
    panel.innerHTML = `
      <div class="empty-state">
        <i class="bi bi-exclamation-circle"></i>
        <p>Scheda non disponibile per ${simbolo}</p>
      </div>`;
    return;
  }

  panel.innerHTML = `
    <div class="mb-3">
      <div class="overview-symbol">${ov.Symbol}</div>
      <div class="overview-name">${ov.Name}</div>
    </div>
    <p class="overview-desc">${ov.Description}</p>
    <div class="mt-3">
      <div class="overview-row">
        <i class="bi bi-geo-alt-fill"></i>
        <span>${ov.Address}</span>
      </div>
      <div class="overview-row">
        <i class="bi bi-globe2"></i>
        <a href="${ov.OfficialSite}" target="_blank" rel="noopener">${ov.OfficialSite}</a>
      </div>
    </div>
  `;
}

async function avviaMappaAzienda(indirizzo, nome, simbolo) {
 if (myMapLibre.map) {
    myMapLibre.map.remove();
    myMapLibre.map = null;
  }

  const gpsAddress = await myMapLibre.geocode(indirizzo);
  if (!gpsAddress) return;

  const stileUrl = STILI_MAPPA[stiloMappaCorrente];

  await myMapLibre.drawMap(stileUrl, "mapContainer", gpsAddress, 12);

  const popupHTML = `
    <strong>${simbolo}</strong><br/>
    <span style="font-size:0.82rem;color:#64748b">${nome}</span><br/>
    <span style="font-size:0.78rem;color:#1a56e8">${indirizzo}</span>
  `;

  await myMapLibre.addMarker(gpsAddress, "", "", popupHTML);
}


const mapStyleBtns = document.querySelectorAll(".map-style-btn");

for (let btn of mapStyleBtns) {
  btn.addEventListener("click", async function () {

    for (let b of mapStyleBtns) b.classList.remove("active");
    this.classList.add("active");

    stiloMappaCorrente = this.dataset.style;

    if (!aziendaSelezionata) return;

    // 🔵 richiami SOLO la funzione
    await avviaMappaAzienda(
      aziendaSelezionata.address,
      aziendaSelezionata.name,
      aziendaSelezionata.simbolo
    );
  });
}


for (let btn of chartTypes) {
  btn.addEventListener("click", function () {
    for (let b of chartTypes) b.classList.remove("active");
    this.classList.add("active");
  });
}

btnDrawChart.addEventListener("click", function () {
  disegnaGrafico();
});

function disegnaGrafico() {
  myChart.setWhiteBackground(canvas); 
  
  const periodo = parseInt(document.getElementById("chartPeriod").value);
  const campo   = document.getElementById("chartField").value;

  if (!listaAziende || listaAziende.length === 0) {
    showBottomMessage("Seleziona prima un'azienda dalla ricerca", "errore");
    return;
  }

  let tipo = "bar";
  for (let btn of chartTypes) {
    if (btn.classList.contains("active")) {
      tipo = btn.textContent.toLowerCase();
    }
  }

  const keys   = [];
  const values = [];
  const colors = [];

  for (let azienda of listaAziende) {
    const datiSerie        = azienda.timeSeries;
    const dateOrdinateDesc = Object.keys(datiSerie).sort().reverse();
    const dateKeys         = dateOrdinateDesc.slice(0, periodo).reverse();

    for (let data of dateKeys) {
      keys.push(data.substring(0, 7));
      values.push(parseFloat(datiSerie[data][campo]));
      colors.push(`rgb(${random(0, 256)},${random(0, 256)},${random(0, 256)})`);
    }
  }

 // myChart.setChartOptions(tipo, keys, values, colors);
  myChart.setChartOptions(tipo, keys, values, colors, "", `Andamento storico del prezzo in ${chartPeriod.value} mesi`);//////////////////cambiaer!!!!

  document.getElementById("chartEmpty").classList.add("d-none");
  document.getElementById("chartWrap").classList.remove("d-none");

  if (chart) {
    chart.destroy();
    chart = null;
  }
  chart = new Chart(canvas, myChart.getChartOptions());
}

btnSaveChart.addEventListener("click", function () {
  if (!chart) {
    showBottomMessage("Disegna prima il grafico", "errore");
    return;
  }

  myChart.setWhiteBackground(canvas);

  const link    = document.createElement("a");
  link.href     = canvas.toDataURL("image/png");
  link.download = `graficoAlphaVantage_${Date.now()}.png`;
  link.click();

  showBottomMessage("Grafico salvato!", "successo");
});


function renderTickerHero(quotazioni) {
  const contenitore = document.getElementById("heroTicker");
  if (!contenitore) return;
  contenitore.innerHTML = "";

  for (let q of quotazioni) {
    const salita = inSalita(q["09. change"]);
    const div    = document.createElement("div");
    div.classList.add("ticker-item", salita ? "up" : "down");
    div.innerHTML = `
      <span class="ticker-sym">${q["01. symbol"]}</span>
      <span class="ticker-price">$${formattaNumero(q["05. price"])}</span>
      <span class="ticker-change ${salita ? "up" : "down"}">
        ${salita ? "▲" : "▼"} ${q["10. change percent"]}
      </span>
    `;
    contenitore.appendChild(div);
  }
}


function renderCarteKPI(quotazioni) {
  const riga = document.getElementById("kpiRow");
  if (!riga) return;
  riga.innerHTML = "";

  const icone  = ["bi-building", "bi-graph-up-arrow", "bi-activity", "bi-currency-dollar"];
  const classi = ["blue", "green", "red", "teal"];

  let i = 0;
  for (let q of quotazioni) {
    const salita = inSalita(q["09. change"]);
    const col    = document.createElement("div");
    col.classList.add("col-6", "col-lg-3");
    col.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-icon ${classi[i % 4]}">
          <i class="bi ${icone[i % 4]}"></i>
        </div>
        <div class="kpi-body">
          <div class="kpi-label">${q["01. symbol"]}</div>
          <div class="kpi-value">$${formattaNumero(q["05. price"])}</div>
          <div class="kpi-sub ${salita ? "up" : "down"}">
            ${salita ? "▲" : "▼"} ${q["10. change percent"]}
          </div>
        </div>
      </div>
    `;
    riga.appendChild(col);
    i++;
  }
}


function showBottomMessage(messaggio, tipo = "info") {
  document.querySelector(".sv-toast")?.remove();
  const colori = { info: "#1a56e8", errore: "#ef4444", successo: "#10b981" };
  const bottomMessage = document.createElement("div");
  bottomMessage.classList.add("sv-toast");
  bottomMessage.textContent = messaggio;
  bottomMessage.style.cssText = `
    position: fixed;
    bottom: 24px;
    right: 24px;
    z-index: 9999;
    background: ${colori[tipo] || colori.info};
    color: #fff;
    padding: 12px 20px;
    border-radius: 12px;
    font-family: var(--sv-font-body);
    font-size: 0.88rem;
    font-weight: 500;
    box-shadow: 0 8px 30px rgba(0,0,0,0.2);
    max-width: 340px;
  `;
  document.body.appendChild(bottomMessage);
  setTimeout(function () { bottomMessage.remove(); }, 4000);
}


function formattaNumero(valore, decimali = 2) {
  const numero = parseFloat(valore);
  return isNaN(numero) ? valore : numero.toFixed(decimali);
}


function formattaVolume(valore) {
  const numero = parseInt(valore);
  if (numero >= 1_000_000) return (numero / 1_000_000).toFixed(2) + "M";
  if (numero >= 1_000)     return (numero / 1_000).toFixed(1) + "K";
  return numero.toString();
}

function inSalita(variazione) {
  if (variazione && !String(variazione).startsWith("-"))
    return true;
  else
    return false;
}

function random(min, max) {
  return Math.floor(Math.random() * (max - min) + min);
}

function bandieraRegione(regione) {
  const mappa = {
    "United States": "🇺🇸",
    "United Kingdom": "🇬🇧",
    "China":          "🇨🇳",
    "Japan":          "🇯🇵",
    "Hong Kong":      "🇭🇰",
    "India":          "🇮🇳",
  };
  for (const [chiave, bandiera] of Object.entries(mappa)) {
    if (regione && regione.includes(chiave)) return bandiera;
  }
  return "🌐";
}