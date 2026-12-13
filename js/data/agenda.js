/* ==========================================================================
   AGENDA — beschikbaarheid voor afspraken

   LET OP: zodra de agenda gekoppeld is aan Google Calendar (agendaEndpoint
   in js/config.js), stel je de werkuren in in het Google Apps Script.
   Hier gebruik je dan enkel nog de 'types' (ter plaatse / online).

   weekschema: per weekdag (1 = maandag ... 7 = zondag) de blokken waarin
               je beschikbaar bent. Laat een dag weg = gesloten.
   duur:       lengte van één afspraak in minuten
   vooraf:     minimaal aantal uren op voorhand boeken
   dagenVooruit: hoe ver vooruit klanten kunnen boeken
   gesloten:   datums waarop je NIET beschikbaar bent (vakantie, feestdagen)
   bezet:      reeds geboekte momenten ("JJJJ-MM-DD UU:MM")
   ========================================================================== */
window.AZ_AGENDA = {
  weekschema: {
    1: ["08:00-24:00"],
    2: ["08:00-24:00"],
    3: ["08:00-24:00"],
    4: ["08:00-24:00"],
    5: ["08:00-24:00"],
    6: ["08:00-24:00"],
    7: ["08:00-24:00"]
  },
  duur: 60,
  vooraf: 12,
  dagenVooruit: 60,
  gesloten: ["2026-12-25", "2026-12-26", "2027-01-01"],
  bezet: [],
  types: [
    {
      id: "ter-plaatse",
      titel: "Ter plaatse",
      tekst: "Wij komen bij jou thuis langs (Limburg & Antwerpen).",
      icoon: "home"
    },
    {
      id: "online",
      titel: "Online meeting",
      tekst: "Via Google Meet. Je krijgt de link in je uitnodiging.",
      icoon: "video"
    }
  ]
};
