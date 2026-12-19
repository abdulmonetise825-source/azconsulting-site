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
      vraag: "Hoeveel betaalt u nu per maand voor internet?",
      placeholder: "bv. 65",
      offers: [{
        id: "internet", partner: "AZ Consulting-partner", naam: "Zelfde snelheid, lagere prijs", korting: 25, eenheid: "per maand",
        voordelen: ["Lagere prijs", "Zelfde of snellere snelheid", "Modem/wifi inbegrepen", "Wij regelen de overstap"]
      }]
    },
    {
      id: "tv",
      titel: "Televisie",
      icoon: "laptop",
      vraag: "Hoeveel betaalt u nu per maand voor tv (en tv-opties)?",
      placeholder: "bv. 30",
      offers: [{
        id: "tv", partner: "AZ Consulting-partner", naam: "Alle programma's die u wenst", prijs: 20, eenheid: "per maand",
        voordelen: ["Alle zenders en programma's die u wenst", "Vaste prijs: €20 per maand", "Tv-box of app", "Geen onderbreking bij overstap"]
      }]
    },
    {
      id: "mobiel",
      titel: "Gsm-abonnement",
      icoon: "phone",
      vraag: "Hoeveel betaalt u nu per maand voor al uw gsm-abonnementen samen?",
      placeholder: "bv. 45",
      extraVeld: { id: "sims", label: "Aantal simkaarten", standaard: 1, min: 1, max: 8 },
      offers: [{
        id: "mobiel", partner: "AZ Consulting-partner", naam: "Zelfde data & belminuten", korting: 25, eenheid: "per maand",
        voordelen: ["Lagere prijs", "Uw nummer blijft behouden", "Sim of eSIM", "Roaming in de EU"]
      }]
    },
    {
      id: "elektriciteit",
      titel: "Elektriciteit",
      icoon: "bolt",
      vraag: "Wat betaalt u nu per maand voor elektriciteit (voorschot)?",
      placeholder: "bv. 120",
      extraVeld: { id: "kwh", label: "Verbruik per jaar (kWh)", standaard: 3500, min: 300, max: 30000 },
      offers: [{
        id: "elektriciteit", partner: "Mega", naam: "Mega Online Flex: ± €0,425 per kWh, alles inbegrepen", perKwh: 0.4253, eenheid: "per maand",
        voordelen: ["Officieel tarief Mega: 18,89 c€/kWh energieprijs", "Netkosten, heffingen en btw al meegerekend", "100% groene stroom", "Wij regelen de overstap"],
        voorwaarden: "Officiële tarieven van Mega (december 2026). All-in schatting volgens de V-test van de VREG. De echte prijs hangt af van uw verbruik, meter en netgebied."
      }]
    },
    {
      id: "gas",
      titel: "Gas",
      icoon: "flame",
      vraag: "Wat betaalt u nu per maand voor gas (voorschot)?",
      placeholder: "bv. 150",
      extraVeld: { id: "kwh", label: "Verbruik per jaar (kWh)", standaard: 17000, min: 1000, max: 60000 },
      offers: [{
        id: "gas", partner: "Mega", naam: "Mega Online Flex gas: ± €0,130 per kWh, alles inbegrepen", perKwh: 0.1301, eenheid: "per maand",
        voordelen: ["Officieel tarief Mega: 8,96 c€/kWh energieprijs", "Netkosten, heffingen en btw al meegerekend", "Wij regelen de overstap"],
        voorwaarden: "Officiële tarieven van Mega (december 2026). All-in schatting volgens de V-test van de VREG. De echte prijs hangt af van uw verbruik, meter en netgebied."
      }]
    }
  ]
};
