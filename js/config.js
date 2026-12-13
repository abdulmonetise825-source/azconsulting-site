/* ==========================================================================
   AZ Journey — algemene instellingen
   Pas hier je gegevens aan. Geen code-kennis nodig.
   ========================================================================== */
window.AZ_CONFIG = {
  bedrijf: "AZ Journey",
  email: "info@azconsulting.be",
  telefoons: [
    { label: "Omer", nummer: "0486 45 30 79", whatsapp: "32486453079" }
  ],
  adres: "3920 Lommel",
  btw: "BE 1029.916.801",
  instagram: [
    { label: "@az_ijourney", url: "https://www.instagram.com/az_ijourney/" }
  ],

  /* --------------------------------------------------------------------
     FORMULIEREN
     Alle formulieren (afspraak, besparingsaanvraag, shop-aanvraag,
     sollicitatie + cv) worden naar dit adres gestuurd.

     Gratis & eenvoudig: maak een formulier aan op https://formspree.io
     en plak hier de URL, bv. "https://formspree.io/f/abcdwxyz".
     (Voor cv-bijlagen heb je bij Formspree een betaald plan nodig, of
     gebruik een eigen PHP/Node-endpoint.)

     Laat leeg ("") om in DEMO-modus te testen: dan wordt niets verstuurd.
     -------------------------------------------------------------------- */
  formEndpoint: "send.php",
  // true = formulieren mailen via het Google Apps Script (agendaEndpoint hieronder).
  // Nodig op gratis hosting zonder PHP. Op hosting met PHP mag dit false (dan send.php).
  mailViaGoogle: true,

  /* --------------------------------------------------------------------
     TOESTELVERZEKERING — klant kiest: per maand of één keer betalen
     -------------------------------------------------------------------- */
  verzekering: {
    naam: "Toestelverzekering",
    uitleg: "Dekt alle herstellingen: 1 herstelling of 1 keer opsturen per jaar.",
    maand: 12.99,      // per maand
    eenmalig: 300      // of één keer betalen
  },

  /* --------------------------------------------------------------------
     ACTIES — om bezoekers sneller klant te maken
     welkom: korting op een toestel voor nieuwe klanten die een abonnement
             (internet of gsm) via AZ Journey afsluiten. Wordt automatisch
             verrekend in het winkelmandje zodra er een abonnement bij zit.
     vriend: "breng een vriend" — zet actief op true om te tonen.
     -------------------------------------------------------------------- */
  acties: {
    welkom: {
      actief: true,
      // ECHTE einddatum, maximaal 7 dagen vooruit: de site toont een afteltimer en zet de
      // actie daarna vanzelf uit. Nieuwe actie? Zet een nieuwe datum (max. 7 dagen verder).
      // Verleng je de actie? Pas dan deze datum aan. Leeg laten = geen timer.
      einde: "2026-12-19T23:59:59",   // max. 7 dagen vooruit (marketingregel), daarna verdwijnt de actie vanzelf
      korting: 300,                           // euro
      producten: ["apple-iphone-18-pro-max"], // product-id (uit de shop of op aanvraag)
      titel: "€300 korting op de iPhone 18 Pro Max",
      tekst: "Word klant bij AZ Journey en krijg €300 korting op de nieuwste iPhone 18 Pro Max.",
      voorwaarden: "Voor nieuwe klanten die via AZ Journey een internet- of gsm-abonnement afsluiten. Eén korting per klant, niet cumuleerbaar met andere acties."
    },
    vriend: {
      actief: true,
      einde: "2026-12-19T23:59:59",   // max. 7 dagen vooruit, echte einddatum (zie hierboven)
      // Beloning bij 4 vrienden: de klant KIEST zelf (geen loterij, dus geen kansspel).
      beloningen: [
        { id: "cash", titel: "€200 cash", tekst: "Op je rekening gestort" },
        { id: "korting", titel: "€300 korting", tekst: "Op een toestel naar keuze, ook op aanvraag" },
        { id: "airpods", titel: "AirPods Max", tekst: "In de kleur die jij kiest",
          kleuren: [["Middernacht", "#2c3038"], ["Sterrenlicht", "#e9e2d4"], ["Blauw", "#8fa9c4"], ["Paars", "#b5a2cc"], ["Oranje", "#ec9e6f"]] }
      ],
      perVriend: 50,     // euro per aangebrachte vriend die klant wordt
      doel: 4,           // aantal vrienden voor de volle bonus
      // 4 vrienden x €50 = €200
      voorwaarden: "Je ontvangt €50 per vriend die via jouw aanbeveling klant wordt bij AZ Journey (internet-, gsm- of energieabonnement). Bij 4 vrienden kies je zelf: €200 cash, €300 korting op een toestel naar keuze (uit de shop of op aanvraag), of AirPods Max in de kleur van je keuze. Uitbetaling of levering nadat het abonnement van je vriend actief is. Je vrienden moeten akkoord zijn dat we hen contacteren."
    }
  },

  /* Betaalmethodes die klanten kunnen kiezen bij een aanvraag */
  betaalmethodes: [
    "Domiciliëring (maandelijks, verplicht bij afbetaling en packs)",
    "Bancontact bij levering",
    "Overschrijving",
    "Contant bij levering"
  ],

  /* --------------------------------------------------------------------
     AGENDA  (koppeling met Google Calendar)
     Plak hier de URL van je Google Apps Script-webapp, bv.
     "https://script.google.com/macros/s/AKfy.../exec"
     Stappen: zie LEESMIJ.md -> "Agenda koppelen".
     Leeg = de agenda gebruikt het schema in js/data/agenda.js (zonder
     controle op dubbele boekingen).
     -------------------------------------------------------------------- */
  agendaEndpoint: "https://script.google.com/macros/s/AKfycbxd_vU3pmMvL9J97WLcJ828PQJQYDGZJIXM42TPSH4Zz94hwi_0N97AG9DqhbGW9WdahQ/exec"
};
