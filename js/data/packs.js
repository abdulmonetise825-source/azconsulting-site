/* ==========================================================================
   PACKS — internet + gsm (tarieventabel, actie 2–30 november 2026)
   Alle kortingen zijn al afgetrokken. Pas dit bestand aan als de tarieven
   wijzigen.

   Hoe de prijs berekend wordt (klopt exact met de tarieventabel):
     maandprijs = internet.prijs + som(gsm-prijzen) + extra's
     "daarna"   = zelfde, maar met internet.daarna (na de promoperiode)
   ========================================================================== */
window.AZ_PACKS = {
  geldig: "Actieprijzen, onder voorbehoud van wijziging",
  // Echte einddatum van een actie (bv. "2026-12-31")? Vul ze hier in: de site toont dan
  // automatisch "Actie loopt nog X dagen". Leeg laten = geen einddatum tonen.
  actieEinde: "",
  voorwaarden: "Internet + minstens 1 gsm in één Love-pack · betaling via domiciliëring · nieuwe klanten",
  maxGsm: 5,
  tweedeGsmKorting: 0,

  internet: [
    {
      id: "livebox", naam: "Livebox", snelheid: "Tot 300 Mbps",
      prijs: 31.13, daarna: 38.63, promo: "−€7,50 de eerste 6 maanden", opstart: 0, opstartWas: null,
      voordelen: ["Onbeperkt internet", "Wifi-modem inbegrepen", "Gratis opstart"]
    },
    {
      id: "livebox-up", naam: "Livebox Up", snelheid: "Tot 500 Mbps",
      prijs: 37.13, daarna: 45.38, promo: "−€8,25 de eerste 6 maanden", opstart: 0, opstartWas: null,
      voordelen: ["Onbeperkt internet", "Snelle wifi voor het hele gezin", "Gratis opstart"]
    },
    {
      id: "livebox-giga", naam: "Livebox Giga", snelheid: "Tot 1 Gbps", topdeal: true,
      prijs: 41.63, daarna: null, promo: "−€11,25 levenslang", opstart: 0, opstartWas: null,
      // "i.p.v."-prijs (zonder kortingen): basis + gsm's + extra per bijkomende gsm
      ipvBasis: 57.88, ipvExtraTweede: 2.5, ipvExtraVolgende: 5,
      voordelen: ["Twee keer zo snel als Livebox Up", "Korting levenslang", "Gratis opstart"]
    }
  ],

  gsm: [
    { id: "mobile-large", naam: "Mobile Large", prijs: 10, data: "140 GB", details: "140 GB mobiele data · onbeperkt bellen & sms'en" },
    { id: "mobile-medium", naam: "Mobile Medium", prijs: 5, data: "80 GB", details: "80 GB mobiele data · onbeperkt bellen & sms'en" }
  ],

  extras: [
    { id: "tv", naam: "Tv", prijs: 20, uitleg: "Alle zenders en programma's die je wenst — vaste prijs.", icoon: "laptop" },
    { id: "wifi-versterker", naam: "Wifi-versterker", prijs: 3, uitleg: "Overal goede wifi in huis — bij elk Love-pack.", icoon: "wifi" },
    { id: "streaming", naam: "Netflix of Disney+", prijs: -6.99, uitleg: "Korting op je streamingabonnement: levenslang bij Livebox Giga, 6 maanden bij Livebox Up.", icoon: "laptop", enkelBij: ["livebox-up", "livebox-giga"] },
    { id: "comfort", naam: "My Comfort Service", prijs: 0, uitleg: "Voor zelfstandigen: 4G-noodmodem, 12 maanden gratis.", icoon: "shield" }
  ],

  familie: {
    titel: "Breng familie aan. Bespaar levenslang.",
    korting: "20–25% korting op 1 simkaart, levenslang, per familielid dat je aanbrengt",
    cadeau: "€200 cadeaubon na 4 referenties, overal te gebruiken"
  }
};
