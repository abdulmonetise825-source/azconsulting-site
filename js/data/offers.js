/* ==========================================================================
   BESPARINGSCALCULATOR — partneraanbod

   Dankzij onze samenwerking met de grootste aanbieders krijgt elke klant
   een offer dat minstens 25% goedkoper is dan zijn huidige prijs.

   korting   percentage goedkoper dan de prijs die de klant invult
   prijs     vaste maandprijs (bv. tv €20)
   perKwh    prijs per kWh, alles inbegrepen (energie); maandprijs = kWh/jaar × perKwh / 12
   voordelen korte voordelen die bij het resultaat getoond worden
   ========================================================================== */
window.AZ_OFFERS = {
  korting: 25,
  categorieen: [
    {
      id: "internet",
      titel: "Internet & wifi",
      icoon: "wifi",
      vraag: "Hoeveel betaal je nu per maand voor internet?",
      placeholder: "bv. 65",
      offers: [{
        id: "internet", partner: "AZ Journey-partner", naam: "Zelfde snelheid, lagere prijs", korting: 25, eenheid: "per maand",
        voordelen: ["Minstens 25% goedkoper", "Zelfde of snellere snelheid", "Modem/wifi inbegrepen", "Wij regelen de overstap"]
      }]
    },
    {
      id: "tv",
      titel: "Televisie",
      icoon: "laptop",
      vraag: "Hoeveel betaal je nu per maand voor tv (en tv-opties)?",
      placeholder: "bv. 30",
      offers: [{
        id: "tv", partner: "AZ Journey-partner", naam: "Alle programma's die je wenst", prijs: 20, eenheid: "per maand",
        voordelen: ["Alle zenders en programma's die je wenst", "Vaste prijs: €20 per maand", "Tv-box of app", "Geen onderbreking bij overstap"]
      }]
    },
    {
      id: "mobiel",
      titel: "Gsm-abonnement",
      icoon: "phone",
      vraag: "Hoeveel betaal je nu per maand voor al je gsm-abonnementen samen?",
      placeholder: "bv. 45",
      extraVeld: { id: "sims", label: "Aantal simkaarten", standaard: 1, min: 1, max: 8 },
      offers: [{
        id: "mobiel", partner: "AZ Journey-partner", naam: "Zelfde data & belminuten", korting: 25, eenheid: "per maand",
        voordelen: ["Minstens 25% goedkoper", "Je nummer blijft behouden", "Sim of eSIM", "Roaming in de EU"]
      }]
    },
    {
      id: "elektriciteit",
      titel: "Elektriciteit",
      icoon: "bolt",
      vraag: "Wat betaal je nu per maand voor elektriciteit (voorschot)?",
      placeholder: "bv. 120",
      extraVeld: { id: "kwh", label: "Verbruik per jaar (kWh)", standaard: 3500, min: 300, max: 30000 },
      offers: [{
        id: "elektriciteit", partner: "Goedkoopste marktprijs", naam: "Stroom aan €0,39 per kWh, alles inbegrepen", perKwh: 0.39, eenheid: "per maand",
        voordelen: ["€0,39 per kWh, alles inbegrepen", "Netkosten, heffingen en btw al meegerekend", "Groene stroom mogelijk", "Wij regelen de overstap"],
        voorwaarden: "Goedkoopste all-in prijs op de Vlaamse markt (december 2026), voor een gemiddeld gezin. De echte prijs hangt af van je verbruik en netgebied."
      }]
    },
    {
      id: "gas",
      titel: "Gas",
      icoon: "flame",
      vraag: "Wat betaal je nu per maand voor gas (voorschot)?",
      placeholder: "bv. 150",
      extraVeld: { id: "kwh", label: "Verbruik per jaar (kWh)", standaard: 17000, min: 1000, max: 60000 },
      offers: [{
        id: "gas", partner: "Goedkoopste marktprijs", naam: "Aardgas aan €0,114 per kWh, alles inbegrepen", perKwh: 0.114, eenheid: "per maand",
        voordelen: ["€0,114 per kWh, alles inbegrepen", "Netkosten, heffingen en btw al meegerekend", "Wij regelen de overstap"],
        voorwaarden: "Goedkoopste all-in prijs op de Vlaamse markt (december 2026), voor een gemiddeld gezin. De echte prijs hangt af van je verbruik en netgebied."
      }]
    }
  ]
};
