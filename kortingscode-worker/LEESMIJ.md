# Januari-actie: 5% korting bij aanmelding

De popup stuurt het e-mailadres naar een Cloudflare Worker (`worker.js`). Die maakt een
unieke code in Stripe, mailt de code via Brevo en zet het adres in een Brevo-lijst.
De popup staat uit zolang `endpoint` in `src/data/actie.ts` leeg is.

Zet sleutels **nooit** in deze map: de repository is openbaar. Ze horen alleen in Cloudflare.

## 1. Stripe
1. Productcatalogus > Kortingsbonnen: maak een bon van 5%, looptijd "Eenmalig", met als ID `WELKOM5`.
2. Zet bij elke betaallink op de site "Promotiecodes toestaan" aan. Anders kan de klant de code niet invullen.
3. Ontwikkelaars > API-sleutels: maak een **beperkte sleutel** met alleen schrijfrecht op promotiecodes
   (en leesrecht op kortingsbonnen, als Stripe daarom vraagt).

## 2. Brevo
1. Contactlijst "Nieuwsbrief website" is aangemaakt en heeft nummer 3.
2. Verzenddomein is `nieuws.scharloo-install.nl`, los van Microsoft 365. Zet de vier DNS-records
   die Brevo geeft in Cloud86 en laat alle bestaande records staan.
3. Voeg info@nieuws.scharloo-install.nl toe als afzender.
4. Maak een API-sleutel.

## 3. Cloudflare
1. Workers & Pages > maak een Worker en plak de inhoud van `worker.js`.
2. Instellingen > Variabelen en geheimen:

| Naam | Soort | Waarde |
|---|---|---|
| `STRIPE_SECRET_KEY` | geheim | beperkte sleutel uit Stripe |
| `BREVO_API_KEY` | geheim | API-sleutel uit Brevo |
| `STRIPE_COUPON_ID` | tekst | `WELKOM5` |
| `BREVO_LIST_ID` | tekst | `3` |
| `AFZENDER_EMAIL` | tekst | `info@nieuws.scharloo-install.nl` |
| `ANTWOORD_EMAIL` | tekst | `info@scharloo-install.nl` |

3. Publiceer en kopieer het adres (eindigt op `.workers.dev`).

## 4. Popup aanzetten
Vul het adres in bij `endpoint` in `src/data/actie.ts`, commit en push.

## Nieuwe actie
Pas de periode op twee plekken aan: `src/data/actie.ts` en `START`/`EIND` in `worker.js`.
Publiceer daarna ook de Worker opnieuw. Wie al op de lijst staat, krijgt geen tweede code.
