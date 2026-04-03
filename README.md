
# Alpha Vantage App

Applicazione web per la visualizzazione e analisi di dati finanziari di aziende

---

## Descrizione

L’applicazione consente all’utente di cercare aziende, visualizzare dati finanziari , analizzare l’andamento storico tramite grafici  e localizzare la sede aziendale su mappa.

---

## Funzionalità principali

### 🔍 Ricerca aziende

* Ricerca incrementale tramite input testuale
* Visualizzazione risultati dinamica

---

### 📊 Quotazioni giornaliere

* Visualizzazione dei dati finanziari tramite GLOBAL_QUOTE
* Informazioni mostrate:

  * Prezzo attuale
  * Apertura, massimo, minimo
  * Chiusura precedente
  * Variazione e variazione percentuale
  * Volume
  * Data ultima seduta

---

### 📈 Grafici storici

* Visualizzazione dati storici tramite TIME_SERIES_MONTHLY
* Possibilità di selezionare:

  * Periodo (numero di mesi)
  * Campo (open, high, low, close, volume)
* Tipologie di grafico disponibili:

  * Bar chart
  * Line chart
  * Pie chart
* Aggiornamento dinamico del grafico
* Correzione automatica delle scale tra diversi tipi di grafico
* Pulsante per salvare il grafico come immagine

---

### 🗺️ Mappa aziendale

* Geolocalizzazione della sede aziendale tramite campo Address (OVERVIEW)
* Visualizzazione su mappa interattiva
* Possibilità di cambiare stile mappa:

  * Streets
  * Satellite
  * Dark
  * Topo
* Ridisegno completo della mappa al cambio stile (ottimizzato)

---

### 🏢 Informazioni azienda

* Visualizzazione dati tramite servizio OVERVIEW:

  * Nome azienda
  * Descrizione
  * Indirizzo
  * Sito ufficiale

---

### 💾 Gestione dati locale

* Utilizzo di json-server per simulare le API
* Dati salvati in locale per:

  * SYMBOL_SEARCH
  * GLOBAL_QUOTE
  * OVERVIEW
  * TIME_SERIES_MONTHLY
* Riduzione delle chiamate verso Alpha Vantage

---

## Note

La classe MyChart è stata personalizzata rispetto alla versione base per:

* Gestire correttamente il passaggio tra diversi tipi di grafico
* Evitare problemi di scala tra grafici 
---




