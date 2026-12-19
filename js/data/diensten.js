/* ==========================================================================
   DIENSTEN — prijzen en voordelen op de pagina "Diensten"
   Bijgewerkt 17/12/2026. Marktprijzen = officiële tarieven van de grote
   operatoren (o.a. Orange België, december 2026). Onze prijs = 25% onder de
   marktprijs (afgerond op ,99), behalve waar een vast partnertarief geldt.

   Velden per dienst
     prijs     onze prijs (getal) · null = prijs komt uit de shop (product)
     ipv       marktprijs die doorstreept getoond wordt (optioneel)
     eenheid   "mnd" (per maand) · "kwh" (per kWh, alles inbegrepen) ·
               "eenmalig" · "gratis"
     actie     wat "Toevoegen" doet:
               { type: "dienst" }                     → dienst in het mandje
               { type: "product", id: "..." }         → toestel uit de shop
               { type: "pack", int: "...", L: 0, M: 1, extras: [] } → internet + gsm
   ========================================================================== */
window.AZ_DIENSTEN = {
  bijgewerkt: "december 2026",
  categorieen: [
    {
      id: "mobiel", titel: "Mobiel", icoon: "phone", foto: "assets/diensten/mobiel.jpg",
      kop: "Gsm-abonnementen met alles erop en eraan",
      tekst: "Onbeperkt bellen en sms'en, 5G en uw nummer blijft behouden. Wij regelen de overstap.",
      voordelen: ["Elke 3de sim 6 maanden gratis", "Uw nummer blijft behouden", "5G-netwerk inbegrepen", "Sim of eSIM, u kiest"],
      diensten: [
        { id: "sim-12", naam: "Sim-only 12 GB", badge: "12 GB", tekst: "Voor wie vooral belt en af en toe surft.",
          voordelen: ["Onbeperkt bellen en sms'en", "12 GB mobiele data", "5G tot 400 Mbps"], prijs: 10.99, ipv: 15, eenheid: "mnd", actie: { type: "dienst" } },
        { id: "sim-70", naam: "Sim-only 70 GB", badge: "70 GB", populair: true, tekst: "De gulden middenweg voor dagelijks gebruik.",
          voordelen: ["Onbeperkt bellen en sms'en", "70 GB mobiele data", "5G tot 1 Gbps"], prijs: 16.99, ipv: 23, eenheid: "mnd", actie: { type: "dienst" } },
        { id: "sim-140", naam: "Sim-only 140 GB", badge: "140 GB", tekst: "Voor wie veel streamt en deelt.",
          voordelen: ["Onbeperkt bellen en sms'en", "140 GB mobiele data", "5G tot 1 Gbps"], prijs: 20.99, ipv: 29, eenheid: "mnd", actie: { type: "dienst" } },
        { id: "sim-onbeperkt", naam: "Onbeperkt mobiel", badge: "Onbeperkt", tekst: "Nooit meer op uw data letten.",
          voordelen: ["Onbeperkt bellen, sms'en en surfen", "5G tot 1 Gbps", "Ook data in de EU"], prijs: 29.99, ipv: 40, eenheid: "mnd", actie: { type: "dienst" } },
        { id: "sim-toestel", naam: "Abonnement met toestel", badge: "Met gsm", tekst: "Sim-only 12 GB samen met een Motorola moto g06, gespreid over 24 maanden.",
          voordelen: ["Nieuwe smartphone inbegrepen", "Zonder rente gespreid", "Ander toestel kiezen kan altijd"], prijs: 15.70, eenheid: "mnd", actie: { type: "dienst" } },
        { id: "esim", naam: "eSIM", badge: "Digitaal", tekst: "Elk abonnement ook als digitale simkaart, zonder plastic kaartje.",
          voordelen: ["Binnen enkele minuten actief", "Twee nummers op één gsm", "Zelfde prijs als een gewone sim"], prijs: 10.99, ipv: 15, eenheid: "mnd", actie: { type: "dienst" } },
        { id: "multi-sim", naam: "Extra sim voor uw gezin", badge: "Gezin", tekst: "Elke extra gsm in een pack met internet: 80 GB, onbeperkt bellen en sms'en.",
          voordelen: ["80 GB per sim", "Onbeperkt bellen en sms'en", "Eén factuur voor het hele gezin"], prijs: 5, eenheid: "mnd", noot: "per sim, in een pack met internet", actie: { type: "pack", L: 0, M: 1 } },
        { id: "herlaadkaart", naam: "Herlaadkaart", badge: "Prepaid", tekst: "Vooraf betalen, geen contract. Ideaal voor kinderen of wie weinig belt.",
          voordelen: ["Geen abonnement", "Herladen vanaf €5", "Bonus van 5 GB bij aankoop"], prijs: 10, eenheid: "eenmalig", noot: "met €10 beltegoed", actie: { type: "dienst" } }
      ]
    },
    {
      id: "internet", titel: "Internet & wifi", icoon: "wifi", foto: "assets/diensten/internet.jpg",
      kop: "Snel en stabiel internet, in elke kamer",
      tekst: "Vast internet, glasvezelsnelheid of een Flybox zonder installatie. Gratis opstart en een wifi-modem inbegrepen.",
      voordelen: ["Onbeperkt internet", "Wifi-modem inbegrepen", "Gratis opstart"],
      diensten: [
        { id: "internet-300", naam: "Internet tot 300 Mbps", badge: "300 Mbps", populair: true, tekst: "Snel en onbeperkt internet voor het hele gezin.",
          voordelen: ["Onbeperkt surfen", "Wifi-modem inbegrepen", "Gratis opstart"], prijs: 38.99, ipv: 53, eenheid: "mnd", actie: { type: "dienst" } },
        { id: "internet-giga", naam: "Giga-internet tot 1 Gbps", badge: "1 Gbps", tekst: "De snelste verbinding voor gamen, streamen en thuiswerken.",
          voordelen: ["Tot 1 Gbps", "Levenslange korting", "Gratis opstart"], prijs: 41.63, eenheid: "mnd", noot: "in een pack met minstens 1 gsm", actie: { type: "pack", int: "livebox-giga" } },
        { id: "flybox-5g", naam: "5G-Flybox voor thuis", badge: "Zonder kabel", tekst: "Internet via het 5G-netwerk: stekker in en klaar, zonder installatie.",
          voordelen: ["Geen technieker nodig", "Wifi 6 voor tot 128 toestellen", "Ideaal voor huurders"], prijs: null, eenheid: "eenmalig", actie: { type: "product", id: "tp-link-archer-nx200-5g-flybox" } },
        { id: "flybox-mobiel", naam: "Mobiele Flybox", badge: "Onderweg", tekst: "Uw eigen wifi op reis, in de auto of op kot.",
          voordelen: ["Past in uw broekzak", "Tot 32 toestellen tegelijk", "Batterij voor een hele dag"], prijs: null, eenheid: "eenmalig", actie: { type: "product", id: "tp-link-m7750-4g-plus-mobiele-flybox" } },
        { id: "wifi-versterker", naam: "Wifi-versterker", badge: "Hele huis", tekst: "Wifi tot in elke kamer, zonder dode zones.",
          voordelen: ["In 2 minuten geïnstalleerd", "Werkt met elk modem", "Mesh-sets ook beschikbaar"], prijs: null, eenheid: "eenmalig", actie: { type: "product", id: "tp-link-re450-wifi-versterker" } },
        { id: "tweede-verblijf", naam: "Internet voor een tweede verblijf", badge: "Flexibel", tekst: "Onbeperkte data via een Flybox, voor een vakantiewoning of studentenkot.",
          voordelen: ["Onbeperkte data", "Geen installatie nodig", "Ook voor enkele maanden"], prijs: 29.99, ipv: 40, eenheid: "mnd", actie: { type: "dienst" } }
      ]
    },
    {
      id: "tv", titel: "Televisie", icoon: "laptop", foto: "assets/diensten/tv.jpg",
      kop: "Al uw zenders, live en wanneer u wilt",
      tekst: "Live tv, terugkijken en opnemen op uw tv, tablet of smartphone.",
      voordelen: ["Terugkijken en opnemen", "Kijken op elk scherm", "Netflix mogelijk"],
      diensten: [
        { id: "tv-app", naam: "Tv via app", badge: "20 zenders", tekst: "De basiszenders via een app op uw smart-tv, tablet of gsm. Geen decoder nodig.",
          voordelen: ["20 basiszenders", "Geen extra kastje", "Kijken waar u wilt"], prijs: 6.99, ipv: 10, eenheid: "mnd", actie: { type: "dienst" } },
        { id: "tv-decoder", naam: "Digitale tv met decoder", badge: "Alle zenders", populair: true, tekst: "Alle zenders en programma's die u wenst, met een tv-box van de nieuwste generatie.",
          voordelen: ["Alle zenders", "Opnemen en terugkijken", "Vaste prijs"], prijs: 20, eenheid: "mnd", noot: "in een pack met internet", actie: { type: "pack", extras: ["tv"] } },
        { id: "tv-netflix", naam: "Tv met Netflix", badge: "Netflix", tekst: "Alle zenders plus Netflix Standard, samen op één factuur.",
          voordelen: ["Netflix Standard inbegrepen", "Alle zenders", "Eén factuur"], prijs: 23.99, ipv: 32, eenheid: "mnd", actie: { type: "dienst" } },
        { id: "streaming", naam: "Korting op Netflix of Disney+", badge: "Streaming", tekst: "Bij internet tot 500 Mbps of 1 Gbps betaalt u minder voor uw streamingabonnement.",
          voordelen: ["€6,99 korting per maand", "Levenslang bij Giga-internet", "Uw eigen account blijft"], prijs: -6.99, eenheid: "mnd", noot: "bij Livebox Up of Giga", actie: { type: "pack", int: "livebox-giga", extras: ["streaming"] } }
      ]
    },
    {
      id: "energie", titel: "Energie", icoon: "bolt", foto: "assets/diensten/energie.jpg",
      kop: "Elektriciteit en gas van Mega",
      tekst: "Officiële tarieven van Mega (tariefkaarten Vlaanderen, december 2026, incl. 6% btw), 100% groene stroom. Wij regelen de overstap, zonder onderbreking.",
      voordelen: ["Officiële Mega-tarieven", "100% groene stroom", "Wij regelen de overstap"],
      // prijs = energieprijs Mega na de productkorting (c€/kWh, incl. btw); ipv = prijs op de tariefkaart vóór korting
      // jaar = geschatte jaarprijs volgens de officiële V-test (VREG), 3.500 kWh stroom / 17.000 kWh gas, alles inbegrepen
      diensten: [
        { id: "elektriciteit", naam: "Mega Online Flex", badge: "Stroom variabel", populair: true, tekst: "Variabel contract van Mega voor 2 jaar, 100% groene stroom. U beheert alles online en ontvangt uw facturen per e-mail.",
          voordelen: ["Vaste vergoeding €45 per jaar", "Prijs volgt de markt (maandelijks)", "± €1.489 per jaar alles inbegrepen*"], prijs: 0.1889, ipv: 0.226, eenheid: "kwh", noot: "energieprijs na Mega-korting · netkosten en heffingen apart", actie: { type: "dienst" } },
        { id: "groene-stroom", naam: "Mega Cosy Green Fixed", badge: "Stroom vast", tekst: "Vaste prijs voor 2 jaar bij Mega, 100% groene stroom, met persoonlijke service online of per telefoon.",
          voordelen: ["Vaste prijs voor 2 jaar", "€175 korting (eenmalig)", "± €1.453 per jaar alles inbegrepen*"], prijs: 0.2373, eenheid: "kwh", noot: "vaste vergoeding €145 per jaar · netkosten en heffingen apart", actie: { type: "dienst" } },
        { id: "aardgas", naam: "Mega Online Flex gas", badge: "Gas variabel", tekst: "Variabel gascontract van Mega voor 2 jaar, volledig online.",
          voordelen: ["Vaste vergoeding €45 per jaar", "Prijs volgt de markt (maandelijks)", "± €2.211 per jaar alles inbegrepen*"], prijs: 0.0896, ipv: 0.0991, eenheid: "kwh", noot: "energieprijs na Mega-korting · netkosten en heffingen apart", actie: { type: "dienst" } },
        { id: "aardgas-vast", naam: "Mega Zen 3 jaar vast", badge: "Gas vast", tekst: "Vaste gasprijs voor 3 jaar bij Mega: zekerheid, ook als de markt stijgt.",
          voordelen: ["Vaste prijs voor 3 jaar", "€144 korting (eenmalig)", "± €2.150 per jaar alles inbegrepen*"], prijs: 0.0917, eenheid: "kwh", noot: "vaste vergoeding €110 per jaar · netkosten en heffingen apart", actie: { type: "dienst" } },
        { id: "energie-advies", naam: "Zonnepanelen & dynamisch contract", badge: "Advies", tekst: "Wij berekenen gratis welk contract het meest oplevert voor uw zonnepanelen, batterij of laadpaal.",
          voordelen: ["Persoonlijke berekening", "Beste injectievergoeding", "Vrijblijvend"], prijs: 0, eenheid: "gratis", actie: { type: "dienst" } }
      ]
    },
    {
      id: "packs", titel: "Packs", icoon: "bag", foto: "assets/diensten/packs.jpg",
      kop: "Alles samen, het voordeligst",
      tekst: "Internet en gsm in één pack: hoe meer u combineert, hoe meer u bespaart. Tv kan erbij.",
      voordelen: ["Grootste korting", "Eén factuur", "Eén vast aanspreekpunt"],
      diensten: [
        { id: "pack-start", naam: "Internet + 1 gsm", badge: "Start", tekst: "Internet tot 300 Mbps met een gsm-abonnement van 80 GB.",
          voordelen: ["Internet tot 300 Mbps", "1 gsm met 80 GB", "Gratis opstart"], prijs: null, eenheid: "mnd", actie: { type: "pack", int: "livebox", L: 0, M: 1 } },
        { id: "pack-giga", naam: "Giga-internet + 1 gsm", badge: "Topdeal", populair: true, tekst: "Internet tot 1 Gbps met een gsm van 140 GB. Korting levenslang.",
          voordelen: ["Internet tot 1 Gbps", "1 gsm met 140 GB", "Levenslange korting"], prijs: null, eenheid: "mnd", actie: { type: "pack", int: "livebox-giga", L: 1, M: 0 } },
        { id: "pack-gezin", naam: "Gezin: internet + tv + 2 gsm's", badge: "Alles-in-één", tekst: "Internet tot 500 Mbps, tv met alle zenders en 2 gsm's van 80 GB.",
          voordelen: ["Internet tot 500 Mbps", "Tv met alle zenders", "2 gsm's met 80 GB"], prijs: null, eenheid: "mnd", actie: { type: "pack", int: "livebox-up", L: 0, M: 2, extras: ["tv"] } }
      ]
    }
  ],
  waarom: [
    ["handshake", "Zelfde dienst, lagere prijs", "Wij vergelijken de grote aanbieders en kiezen het voordeligste voor u."],
    ["shield", "Wij regelen alles", "Opzeggen, overstappen en installatie: u hoeft niets te doen."],
    ["clock", "Vergelijking in 5 minuten", "Upload uw factuur en ontvang uw vergelijking per e-mail."],
    ["user", "Eén vast aanspreekpunt", "Persoonlijk advies, bij u thuis of online. Ook na de overstap."]
  ],
  voorwaarden: "Prijzen per maand incl. btw, tenzij anders vermeld. Doorstreepte prijs = officieel tarief van de grote operatoren in december 2026. Packprijzen volgens de actuele tarieventabel van onze partner (internet + minstens 1 gsm, domiciliëring, nieuwe klanten). Energie: officiële tariefkaarten van Mega voor Vlaanderen (december 2026, incl. 6% btw); de getoonde kWh-prijs is de energieprijs, netkosten van Fluvius en heffingen komen erbij. *Jaarprijs alles inbegrepen = schatting van de officiële V-test (VREG) bij 3.500 kWh stroom (digitale meter) of 17.000 kWh gas. Onder voorbehoud van wijzigingen."
};
