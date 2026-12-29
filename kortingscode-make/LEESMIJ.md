# Januari-actie: 5% korting bij aanmelding

De popup stuurt het e-mailadres naar een scenario in Make. Dat controleert of het adres al op
de Brevo-lijst staat, maakt een unieke code in Stripe, mailt die via Brevo en zet het adres op
de lijst. De popup staat uit zolang `endpoint` in `src/data/actie.ts` leeg is.

Zet sleutels **nooit** in deze map: de repository is openbaar. Ze horen alleen in Make.
Exporteer het scenario dus ook niet terug naar deze map nadat de sleutels zijn ingevuld.

## Al geregeld
- Stripe: kortingsbon `WELKOM5` en promotiecodes toegestaan bij alle betaallinks.
- Brevo: lijst "Nieuwsbrief website" (nummer 3), afzender `info@nieuws.scharloo-install.nl`.

## Scenario in Make
1. Scenarios > Create a new scenario > menu met drie puntjes > Import Blueprint >
   `januari-actie.blueprint.json`.
2. Klik op de eerste module (webhook), maak een nieuwe webhook aan en kopieer het adres.
3. Vervang `PLAK_HIER_STRIPE_SLEUTEL` in module 3 (laat `Bearer ` ervoor staan; Name blijft
   `Authorization`). Controleer of onder Fields vier regels staan: `promotion[type]` = coupon,
   `promotion[coupon]` = WELKOM5, `max_redemptions` = 1 en `expires_at`. Bij het importeren
   kunnen die wegvallen; vul ze dan met de hand in.
4. Vervang `PLAK_HIER_BREVO_SLEUTEL` in module 2, 4 en 5.
5. Instellingen (tandwiel): Store incomplete executions = Yes, Process data in order = No.
   Anders zet Make het scenario uit na één fout.
6. Sla op en zet het scenario aan.

Sleutels:
- Stripe: beperkte sleutel met alleen schrijfrecht op promotiecodes (en leesrecht op
  kortingsbonnen als Stripe daarom vraagt).
- Brevo: API-sleutel via SMTP & API > API keys.

## Popup aanzetten
Vul het webhookadres in bij `endpoint` in `src/data/actie.ts`, commit en push.

## Nieuwe actie
Pas aan: de datums in `src/data/actie.ts`, de einddatum in het eerste filter in Make,
`expires_at` in module 3 en de datum in de mail (module 4). Wie al op de lijst staat,
krijgt geen tweede code.
