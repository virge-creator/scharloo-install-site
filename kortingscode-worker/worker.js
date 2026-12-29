// Cloudflare Worker achter de actiepopup op scharloo-install.nl.
// Per aanmelding: unieke Stripe-kortingscode maken, code mailen via Brevo,
// en het adres aan de Brevo-lijst toevoegen. Eén code per e-mailadres.
//
// Geheimen (nooit in dit bestand zetten): STRIPE_SECRET_KEY, BREVO_API_KEY
// Variabelen: STRIPE_COUPON_ID, BREVO_LIST_ID, AFZENDER_EMAIL, ANTWOORD_EMAIL

const TOEGESTANE_ORIGINS = ['https://scharloo-install.nl', 'https://www.scharloo-install.nl'];
// Actieperiode; de codes verlopen op het einde. Houd gelijk aan src/data/actie.ts.
const START = new Date('2027-01-01T00:00:00+01:00');
const EIND = new Date('2027-01-31T23:59:59+01:00');
// Zonder tekens die op elkaar lijken (0/O, 1/I/L)
const TEKENS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '';
    if (!TOEGESTANE_ORIGINS.includes(origin)) return new Response('Niet toegestaan', { status: 403 });

    const cors = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };
    const antwoord = (status, data) => Response.json(data, { status, headers: cors });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return antwoord(405, { ok: false });

    const nu = new Date();
    if (nu < START || nu > EIND) return antwoord(403, { ok: false, fout: 'periode' });

    let invoer;
    try { invoer = await request.json(); } catch { return antwoord(400, { ok: false }); }

    // Verborgen veld: alleen bots vullen dit in. Doe alsof het gelukt is.
    if (invoer?.website) return antwoord(200, { ok: true });

    const email = String(invoer?.email ?? '').trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(email)) {
      return antwoord(400, { ok: false, fout: 'email' });
    }

    try {
      // Zelfde antwoord bij een bekend adres, zodat niemand kan nagaan wie is aangemeld.
      if (await isAangemeld(email, env)) return antwoord(200, { ok: true });

      const code = await maakCode(env);
      await stuurMail(email, code, env);
      await meldAan(email, env);
      return antwoord(200, { ok: true });
    } catch (fout) {
      console.error(fout.message);
      return antwoord(502, { ok: false });
    }
  },
};

function brevo(pad, env, opties = {}) {
  return fetch('https://api.brevo.com/v3' + pad, {
    ...opties,
    headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
  });
}

async function controleer(res, wat) {
  if (!res.ok) throw new Error(`${wat} mislukt (${res.status}): ${(await res.text()).slice(0, 300)}`);
  return res;
}

async function isAangemeld(email, env) {
  const res = await brevo('/contacts/' + encodeURIComponent(email), env);
  if (res.status === 404) return false;
  await controleer(res, 'Brevo-contact opzoeken');
  const contact = await res.json();
  return (contact.listIds ?? []).includes(Number(env.BREVO_LIST_ID));
}

async function maakCode(env) {
  const willekeurig = crypto.getRandomValues(new Uint32Array(8));
  const code = 'WELKOM-' + [...willekeurig].map((n) => TEKENS[n % TEKENS.length]).join('');
  const res = await fetch('https://api.stripe.com/v1/promotion_codes', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY,
      'Content-Type': 'application/x-www-form-urlencoded',
      // Vastgezet: nieuwere versies gebruiken een andere parameter dan 'coupon'
      'Stripe-Version': '2024-06-20',
    },
    body: new URLSearchParams({
      coupon: env.STRIPE_COUPON_ID,
      code,
      max_redemptions: '1',
      expires_at: String(Math.floor(EIND.getTime() / 1000)),
    }),
  });
  await controleer(res, 'Stripe-code maken');
  return code;
}

async function stuurMail(email, code, env) {
  const datum = EIND.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam' });
  const res = await brevo('/smtp/email', env, {
    method: 'POST',
    body: JSON.stringify({
      sender: { name: 'Scharloo-Install', email: env.AFZENDER_EMAIL },
      replyTo: { name: 'Scharloo-Install', email: env.ANTWOORD_EMAIL },
      to: [{ email }],
      subject: 'Uw code voor 5% korting bij Scharloo-Install',
      htmlContent: mailHtml(code, datum),
      textContent: `Bedankt voor uw aanmelding.\n\nUw persoonlijke kortingscode: ${code}\n\nHiermee krijgt u 5% korting op één online bestelling. De code is geldig tot en met ${datum}.\n\nKies uw product op https://scharloo-install.nl/bestellen/ en vul de code in bij het afrekenen.\n\nVragen? Bel (0182) 79 61 97 of antwoord op deze e-mail.\n\nU staat nu op de lijst voor onze nieuwsbrief met acties en tips. Liever niet? Antwoord met "afmelden".\n\nScharloo-Install B.V., Leeghwaterstraat 33-05, 2811 DT Reeuwijk`,
    }),
  });
  await controleer(res, 'Mail versturen');
}

async function meldAan(email, env) {
  const res = await brevo('/contacts', env, {
    method: 'POST',
    body: JSON.stringify({ email, listIds: [Number(env.BREVO_LIST_ID)], updateEnabled: true }),
  });
  await controleer(res, 'Aanmelden bij Brevo');
}

function mailHtml(code, datum) {
  return `<!doctype html><html lang="nl"><body style="margin:0;background:#f3f4f6;font-family:Arial,sans-serif;color:#111827">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
  <div style="background:#000;border-radius:12px 12px 0 0;padding:24px;text-align:center"><img src="https://scharloo-install.nl/images/logo-scharloo.png" alt="Scharloo-Install" height="70" style="height:70px"></div>
  <div style="background:#fff;border-radius:0 0 12px 12px;padding:32px 24px;font-size:16px;line-height:1.6">
    <h1 style="font-size:22px;margin:0 0 16px">Bedankt voor uw aanmelding</h1>
    <p style="margin:0 0 20px">Met deze persoonlijke code krijgt u 5% korting op één online bestelling:</p>
    <p style="margin:0 0 20px;padding:16px;border:2px dashed #1681de;border-radius:8px;text-align:center;font-size:22px;font-weight:bold;letter-spacing:1px">${code}</p>
    <p style="margin:0 0 24px">Kies uw product en vul de code in bij het afrekenen. De code is geldig tot en met ${datum}.</p>
    <p style="margin:0 0 24px;text-align:center"><a href="https://scharloo-install.nl/bestellen/" style="display:inline-block;background:#1681de;color:#fff;text-decoration:none;font-weight:bold;padding:14px 28px;border-radius:999px">Bekijk het aanbod</a></p>
    <p style="margin:0;color:#4b5563;font-size:14px">Vragen? Bel (0182) 79 61 97 of antwoord op deze e-mail.</p>
    <p style="margin:16px 0 0;color:#4b5563;font-size:14px">U staat nu op de lijst voor onze nieuwsbrief met acties en tips. Liever niet? Antwoord met "afmelden".</p>
  </div>
  <p style="text-align:center;color:#6b7280;font-size:12px;margin:20px 0 0">Scharloo-Install B.V., Leeghwaterstraat 33-05, 2811 DT Reeuwijk</p>
</div></body></html>`;
}
