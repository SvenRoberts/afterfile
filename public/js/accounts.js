// Welke vragen horen bij welk soort account. Alleen deze lijst aanpassen is genoeg: formulier, lijst, overzicht
// en de pagina voor nabestaanden volgen vanzelf. Vraag hier nooit om wachtwoorden, pincodes of herstelzinnen.
const LATER = 'Nog niet besloten';
const f = (key, label, placeholder, extra) => ({ key, label, placeholder, max: 200, ...extra });
const choose = (key, label, ...options) => ({ key, label, options: ['', ...options] });
const name = (placeholder) => f('name', 'Naam', placeholder, { required: true, max: 120 });
const long = (key, label, placeholder) => f(key, label, placeholder, { long: true, max: 4000 });
const notes = (placeholder) => long('notes', 'Toelichting', placeholder);
const action = (...options) => ({ key: 'action', label: 'Wat moet ermee gebeuren?', options: [LATER, ...options] });
const access = (placeholder) => f('access', 'Hoe krijgt iemand toegang?', placeholder, { hint: 'Schrijf op waar het staat, niet de code zelf.' });

export const ACCOUNT_FIELDS = {
  'E-mail': [name('bijv. Gmail privé'), f('username', 'E-mailadres', 'bijv. naam@voorbeeld.nl'), f('where', 'Aanbieder', 'bijv. Gmail, Outlook of KPN'),
    f('recovery', 'Herstellen kan via', 'bijv. mijn mobiele telefoon'), access('bijv. staat in 1Password'),
    action('Belangrijke mail bewaren, daarna sluiten', 'Openhouden tot alles is geregeld', 'Sluiten'), notes('bijv. Hier komen alle rekeningen binnen.')],
  Bank: [name('bijv. Gezamenlijke rekening'), f('where', 'Bank', 'bijv. ING'), choose('account_kind', 'Soort rekening', 'Betaalrekening', 'Spaarrekening', 'En/of-rekening', 'Creditcard', 'Hypotheek of lening', 'Zakelijke rekening'),
    f('number', 'Rekeningnummer', 'bijv. eindigt op 4300', { hint: 'De laatste 4 cijfers zijn genoeg om hem te herkennen.' }), f('person', 'Mederekeninghouder of gemachtigde', 'bijv. Anna, mijn partner'),
    action('Opheffen', 'Op naam van mijn partner zetten', 'Eerst overleggen met de bank'), notes('bijv. De huur en energie gaan hiervan af.')],
  Verzekering: [name('bijv. Uitvaartverzekering'), f('where', 'Verzekeraar', 'bijv. Dela'), choose('insurance_kind', 'Waarvoor?', 'Uitvaart', 'Overlijden of leven', 'Zorg', 'Woning of inboedel', 'Auto of vervoer', 'Aansprakelijkheid', 'Anders'),
    f('number', 'Polisnummer', 'staat op je polis'), f('beneficiary', 'Voor wie is de uitkering?', 'bijv. mijn kinderen'), f('phone', 'Telefoonnummer verzekeraar', 'om het overlijden te melden'), f('papers', 'Waar ligt de polis?', 'bijv. blauwe map in de kast'),
    action('Uitkering aanvragen', 'Opzeggen', 'Op een andere naam zetten'), notes('bijv. Bel hen als eerste, zij regelen de uitvaart.')],
  Pensioen: [name('bijv. Pensioen van mijn werk'), f('where', 'Pensioenfonds of verzekeraar', 'bijv. ABP'), f('employer', 'Opgebouwd bij', 'bijv. Gemeente Heerlen'),
    f('number', 'Klant- of polisnummer', 'staat op je pensioenoverzicht'), f('beneficiary', 'Wie heeft recht op nabestaandenpensioen?', 'bijv. mijn partner'), f('papers', 'Waar liggen de papieren?', 'bijv. ordner Pensioen'),
    action('Overlijden doorgeven', 'Nabestaandenpensioen aanvragen'), notes('')],
  Beleggen: [name('bijv. Beleggingsrekening'), f('where', 'Bank of platform', 'bijv. DEGIRO'), f('number', 'Rekeningnummer', 'bijv. eindigt op 4300', { hint: 'De laatste 4 cijfers zijn genoeg om hem te herkennen.' }), f('username', 'Gebruikersnaam of e-mailadres', 'bijv. naam@voorbeeld.nl'),
    f('person', 'Adviseur of contactpersoon', 'bijv. mijn accountant'), action('Verkopen', 'Overdragen aan mijn erfgenamen', 'Eerst advies vragen'), notes('bijv. Bedoeld voor de studie van de kinderen.')],
  Crypto: [name('bijv. Mijn bitcoin'), choose('wallet_kind', 'Waar staat het?', 'Bij een beurs of app', 'Op een eigen apparaat', 'Op papier', 'Meerdere plekken'), f('where', 'Beurs, app of apparaat', 'bijv. Bitvavo of Ledger'), f('content', 'Welke munten?', 'bijv. bitcoin en ether'),
    f('username', 'E-mailadres van het account', 'als je een beurs gebruikt'), f('location', 'Waar ligt het apparaat?', 'bijv. in de kluis'), f('access', 'Wie of wat geeft toegang?', 'bijv. herstelzin ligt bij de notaris', { hint: 'Schrijf de herstelzin hier nooit op. Alleen waar hij ligt.' }), f('person', 'Wie kan hierbij helpen?', 'bijv. mijn neef Tom'),
    action('Verkopen', 'Overdragen aan mijn erfgenamen', 'Bewaren'), notes('bijv. Doe dit rustig aan en laat je niet door onbekenden helpen.')],
  'Sociale media': [name('bijv. Mijn Instagram'), f('where', 'Platform', 'bijv. Facebook, Instagram of LinkedIn'), f('username', 'Gebruikersnaam of link naar je profiel', 'bijv. @naam'), f('person', 'Wie mag dit regelen?', 'bijv. Anna, ingesteld als contact bij Facebook'),
    action('Herdenkingsstatus aanvragen', 'Verwijderen', 'Laten staan'), long('message', 'Laatste bericht', 'Wat mag er nog geplaatst worden?'), notes('bijv. Sla eerst de foto\'s op.')],
  Cloudopslag: [name('bijv. Familiefoto\'s'), f('where', 'Aanbieder', 'bijv. iCloud, Google Drive of Dropbox'), f('username', 'E-mailadres van het account', 'bijv. naam@voorbeeld.nl'), f('content', 'Wat staat erin?', 'bijv. foto\'s vanaf 2010 en de administratie'), f('beneficiary', 'Voor wie is dit?', 'bijv. mijn kinderen'), access('bijv. mijn laptop is nog ingelogd'),
    action('Downloaden en bewaren', 'Overdragen', 'Verwijderen'), notes('')],
  Abonnement: [name('bijv. Netflix'), f('where', 'Bedrijf', 'bijv. Ziggo'), f('number', 'Klantnummer', 'staat op je factuur'), f('cost', 'Kosten', 'bijv. € 12,99 per maand'), f('paid', 'Wordt betaald van', 'bijv. ING-rekening of PayPal'), f('username', 'E-mailadres van het account', 'bijv. naam@voorbeeld.nl'),
    action('Opzeggen', 'Op een andere naam zetten', 'Laten doorlopen'), notes('bijv. Mijn partner gebruikt dit ook.')],
  'Website of domein': [name('bijv. mijnsite.nl'), f('where', 'Geregistreerd bij', 'bijv. TransIP'), f('username', 'Klantnummer of inlognaam', ''), f('renewal', 'Wordt verlengd in', 'bijv. juni, elk jaar'), f('content', 'Wat hangt eraan vast?', 'bijv. mijn website en e-mail'), f('person', 'Wie kan hierbij helpen?', 'bijv. de bouwer van de site'),
    action('Laten verlopen', 'Overdragen', 'Blijven betalen'), notes('bijv. Laat dit niet verlopen voordat de mail is bewaard.')],
  Wachtwoordmanager: [name('bijv. Mijn wachtwoorden'), f('where', 'App of programma', 'bijv. 1Password of Bitwarden'), f('username', 'E-mailadres van het account', 'bijv. naam@voorbeeld.nl'), f('person', 'Wie heeft noodtoegang?', 'bijv. Anna, ingesteld in de app'), f('papers', 'Waar ligt de noodkit?', 'bijv. bij de notaris', { hint: 'Schrijf het hoofdwachtwoord hier niet op.' }),
    action('Bewaren tot alles is geregeld', 'Daarna verwijderen'), notes('bijv. Begin hier, dit geeft toegang tot de rest.')],
  'Telefoon of computer': [name('bijv. Mijn iPhone'), choose('device_kind', 'Soort apparaat', 'Telefoon', 'Tablet', 'Laptop', 'Vaste computer', 'Externe schijf', 'Anders'), f('location', 'Waar ligt het?', 'bijv. in mijn bureau'), f('username', 'Gekoppeld account', 'bijv. Apple-account naam@voorbeeld.nl'), access('bijv. code staat in 1Password'), f('content', 'Wat staat erop?', 'bijv. foto\'s en mijn administratie'), f('beneficiary', 'Voor wie is het?', 'bijv. mijn zoon'),
    action('Gegevens bewaren, daarna wissen', 'Doorgeven', 'Wissen'), notes('bijv. Zet hem niet uit: er komen sms-codes op binnen.')],
  Overig: [name('bijv. OV-chipkaart'), f('where', 'Website of aanbieder', 'bijv. ov-chipkaart.nl'), f('username', 'Gebruikersnaam of klantnummer', ''), action('Opzeggen of sluiten', 'Overdragen', 'Bewaren'), notes('')],
};
export const ACCOUNT_TYPES = Object.keys(ACCOUNT_FIELDS);
const TYPE = { key: 'type', label: 'Soort', options: ACCOUNT_TYPES, reshape: true };
const ALL = Object.values(ACCOUNT_FIELDS).flat();

// De vragen voor dit account. Staat er al iets in een veld dat niet bij de soort hoort, dan blijft het zichtbaar:
// zo raakt er niets kwijt bij oudere accounts of als iemand de soort wijzigt.
export function accountFields(data = {}) {
  const own = ACCOUNT_FIELDS[data.type] ?? ACCOUNT_FIELDS[data.type ? 'Overig' : ACCOUNT_TYPES[0]];
  const extra = [...new Set(ALL.map((x) => x.key))].filter((k) => data[k] && !own.some((x) => x.key === k)).map((k) => ALL.find((x) => x.key === k));
  const fields = [TYPE, ...own.slice(0, -1), ...extra, own.at(-1)];
  return fields.map((x) => (x.options && data[x.key] && !x.options.includes(data[x.key]) ? { ...x, options: [...x.options, data[x.key]] } : x));
}
// Andere soort gekozen: een keuze die bij de nieuwe soort niet bestaat, vervalt. Getypte tekst blijft staan.
export function reshape(data) {
  const own = ACCOUNT_FIELDS[data.type] ?? [], out = { ...data };
  for (const x of ALL.filter((y) => y.options)) if (out[x.key] && !own.find((y) => y.key === x.key)?.options.includes(out[x.key])) delete out[x.key];
  return out;
}

// Eén vraag per keer: zo begin je meteen, zonder eerst te moeten kiezen. Overslaan mag altijd.
// 'ask' verwijst naar de vragen hierboven; het eerste antwoord is nodig, het tweede niet.
export const STEPS = [
  { type: 'E-mail', name: () => 'Mijn e-mail', title: 'We beginnen met je e-mail.', why: 'Hier komen rekeningen en berichten binnen. Daarom helpt dit je naasten het meest.', mode: 'email',
    ask: [['username', 'Welk e-mailadres gebruik je het meest?'], ['action', 'Wat moet er later mee gebeuren?']] },
  { type: 'Bank', name: (d) => d.where, title: 'Dan je bank.', why: 'Zo weten je naasten wie ze moeten bellen. Een rekeningnummer hoeft niet.',
    ask: [['where', 'Bij welke bank zit je?'], ['action', 'Wat moet er met de rekening gebeuren?']] },
  { type: 'Verzekering', name: () => 'Uitvaartverzekering', set: { insurance_kind: 'Uitvaart' }, title: 'Heb je een uitvaartverzekering?', why: 'Dit is vaak het eerste telefoontje. Zij regelen veel voor je naasten.',
    ask: [['where', 'Bij welke verzekeraar?'], ['papers', 'Waar ligt de polis?']] },
  { type: 'Telefoon of computer', name: () => 'Mijn telefoon', set: { device_kind: 'Telefoon' }, title: 'Nu je telefoon.', why: 'Op je telefoon staan foto\'s, contacten en sms-codes. Je naasten willen er dus bij kunnen.',
    ask: [['access', 'Waar kan iemand de toegangscode vinden?', 'bijv. in de envelop in mijn bureau'], ['action', 'Wat moet er met je telefoon gebeuren?']] },
  { type: 'Sociale media', name: (d) => d.where, title: 'Gebruik je Facebook of Instagram?', why: 'Een profiel blijft staan totdat iemand er iets mee doet.',
    ask: [['where', 'Welke gebruik je?', 'bijv. Facebook'], ['action', 'Wat moet er met je profiel gebeuren?']] },
  { type: 'Abonnement', name: (d) => d.where, title: 'Als laatste: een abonnement.', why: 'Abonnementen lopen door totdat iemand ze opzegt. Begin met één.',
    ask: [['where', 'Welk abonnement heb je?', 'bijv. Ziggo, Netflix of de krant'], ['action', 'Wat moet ermee gebeuren?']] },
];
export const stepFields = (step) => step.ask.map(([key, label, placeholder], i) => ({ ...ACCOUNT_FIELDS[step.type].find((x) => x.key === key), label, required: i === 0, ...(placeholder ? { placeholder } : {}) }));
