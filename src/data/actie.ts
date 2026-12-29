// Actiepopup: 5% korting bij aanmelding voor de nieuwsbrief.
// `endpoint` is het webhookadres van het Make-scenario (zie kortingscode-make/).
// Leeg = de popup staat uit en komt niet op de site.
export const actie = {
  endpoint: 'https://hook.eu1.make.com/sqfhj7lnqojj7kb8i2mvvwdxlsvhctdf',
  // Actieperiode. Pas bij een nieuwe actie ook de datums in Make aan.
  start: '2027-01-01T00:00:00+01:00',
  eind: '2027-01-31T23:59:59+01:00',
  geldigTot: '31 januari 2027',
  wachtSeconden: 12,        // pas tonen nadat de bezoeker even op de site is
  opnieuwNaDagen: 30,       // na wegklikken zo lang niet meer tonen
  nietOp: ['/contact/', '/privacy/', '/voorwaarden/'],
};
