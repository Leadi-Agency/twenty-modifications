// OPENBAAR: deze map staat op https://github.com/Leadi-Agency/twenty-modifications (de broncode van onze aangepaste
// versie, AGPL artikel 13). Zet er geen klantnamen, interne details of geheimen in, ook niet in comments.
//
// Zet de huisstijl van Leadi op een Twenty-image: tabblad-icoon, titel, inlog- en laadscherm (zonder de links naar
// de voorwaarden van Twenty, met een link naar de broncode) en het logo in mails.
// Draait bij het bouwen van het image. Klopt er iets niet meer met een nieuwe Twenty-versie, dan faalt de bouw: zo wordt
// de update-PR rood, niet de deploy. Geen eigen thema en geen herkleuring: ingetogen.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const server = '/app/packages/twenty-server';
const front = `${server}/dist/front`;
const svg = readFileSync(new URL('./beeldmerk.svg', import.meta.url));
const png = readFileSync(new URL('./beeldmerk.png', import.meta.url));
// In mails staat het logo op een vaste url van Twenty; wij verwijzen naar dezelfde afbeelding op onze eigen server.
const eigenServer = process.env.CRM_URL ?? 'https://app.crm.leadi.app';

// Waar de broncode van deze laag openbaar staat; het inlogscherm linkt ernaar.
const broncode = 'https://github.com/Leadi-Agency/twenty-modifications';

const stop = (wat) => { throw new Error(`HUISSTIJL: ${wat} niet gevonden. Herzie huisstijl/pas-toe.mjs voor deze Twenty-versie`); };
const alle = (map) => readdirSync(map).flatMap((n) => { const p = join(map, n); return statSync(p).isDirectory() ? alle(p) : [p]; });
let n = 0;
/** Vervangt in de bestanden; minstens `nodig` bestanden moeten de tekst hebben, anders faalt de bouw. */
const vervang = (wat, bestanden, van, naar, nodig = 1) => {
  let raak = 0;
  for (const b of bestanden) {
    const oud = readFileSync(b, 'utf8');
    const nieuw = oud.replaceAll(van, naar);
    if (nieuw !== oud) { writeFileSync(b, nieuw); raak++; }
  }
  if (raak < nodig) stop(`${wat} (${raak} van ${nodig} bestanden)`);
  n += raak;
};

// 1. Iconen: elk bestand houdt zijn naam. Hieronder vallen het tabblad en het logo op het inlogscherm (192 px).
// ponytail: overal hetzelfde vierkant van 512 px, de browser schaalt. Het image heeft geen beeldpakket; per maat renderen als het scherp moet op een startscherm.
const iconen = alle(`${front}/images/icons`).filter((f) => f.endsWith('.png'));
if (!iconen.some((f) => f.endsWith('android-launchericon-192-192.png')) || !iconen.some((f) => f.endsWith('android-launchericon-48-48.png'))) stop('het icoon voor tabblad of inlogscherm');
for (const f of iconen) writeFileSync(f, png);
n += iconen.length;
// Het achtergrondlogo van de onboarding en het laadscherm is een svg op een vaste plek.
const kader = `${front}/images/integrations/twenty-logo.svg`;
if (!statSync(kader, { throwIfNoEntry: false })) stop('images/integrations/twenty-logo.svg');
writeFileSync(kader, svg);

// 2. Titels
const assets = alle(`${front}/assets`).filter((f) => f.endsWith('.js'));
const index = `${front}/index.html`;
vervang('titel in index.html', [index], '<title>Twenty</title>', '<title>Leadi</title>');
vervang('deeltitels in index.html', [index], 'content="Twenty"', 'content="Leadi"');
vervang('omschrijving in index.html', [index], 'A modern open-source CRM', 'CRM van Leadi, gebouwd op Twenty');
vervang('naam in manifest.json', [`${front}/manifest.json`], '"Twenty"', '"Leadi"');
vervang('standaardtitel in de app', assets, 'default:return"Twenty"', 'default:return"Leadi"');
// Alleen Nederlands en Engels: de talen waarin wij werken. Ze moeten allebei raak zijn (2 bestanden).
const taal = assets.filter((f) => /\/(nl-NL|en)-[^/]+\.js$/.test(f));
vervang('titel "pagina niet gevonden"', taal, '| Twenty', '| Leadi', 2);
vervang('welkomsttekst', taal, /Wel(kom bij|come to) Twenty/g, (t) => t.replace('Twenty', 'Leadi'), 2);

// 3. Inlogscherm: het werkruimtelogo is ook het beeldmerk van Leadi, dus het kleine tweede logo zou een herhaling zijn.
const klasse = assets.map((f) => /name:"StyledSecondaryLogoContainer",class:"([a-z0-9]+)"/i.exec(readFileSync(f, 'utf8'))?.[1]).find(Boolean) ?? stop('het tweede logo op het inlogscherm');
vervang('het eind van <head>', [index], '</head>', `<style>.${klasse}{display:none!important}</style></head>`);

// 3b. Inlogscherm: de links Privacybeleid en Dienstvoorwaarden wijzen naar Twenty en gaan niet over onze dienst.
// Op het hoofdadres is het een hele zin, in een werkruimte een rij met twee links.
// ponytail: verbergen met css, de bundel blijft heel; display:none haalt ze ook uit de tabvolgorde. De knop "SSO omzeilen" in dezelfde rij blijft.
const voet = assets.filter((f) => { const s = readFileSync(f, 'utf8'); return s.includes('"privacy-policy"') && s.includes('"terms"'); });
if (voet.length !== 1) stop(`de voetregel van het inlogscherm (${voet.length} bestanden met de links)`);
const voetBron = readFileSync(voet[0], 'utf8');
const [zin, rij, punt] = ['StyledCopyContainer', 'StyledLinksContainer', 'StyledSeparator']
  .map((naam) => new RegExp(`name:"${naam}",class:"([a-z0-9]+)"`, 'i').exec(voetBron)?.[1] ?? stop(`${naam} in de voetregel van het inlogscherm`));
vervang('het eind van <head>', [index], '</head>', `<style>.${zin},.${rij} a,.${rij} .${punt}{display:none!important}</style></head>`);

// 3c. Inlogscherm: link naar de broncode van deze aangepaste versie (AGPL artikel 13), klein onderaan het scherm.
// Vaste html in index.html, buiten de app; de css toont hem op elk scherm met het kader van het inloggen (mailadres,
// wachtwoord, wachtwoord herstellen, toegang geven), niet in de app zelf.
// De kleur volgt het thema van Twenty (contrast 5,6:1 op licht, 8,2:1 op donker); bestaat die kleur niet meer, dan faalt de bouw.
// ponytail: wie ingelogd blijft ziet de link pas bij de volgende keer inloggen; een link in de app zelf vraagt een aanpassing van de bundel.
const inlog = assets.map((f) => /name:"StyledAuthContent",class:"([a-z0-9]+)"/i.exec(readFileSync(f, 'utf8'))?.[1]).find(Boolean) ?? stop('het kader van het inlogscherm (StyledAuthContent)');
const kleur = '--t-font-color-secondary';
if (!alle(`${front}/assets`).some((f) => f.endsWith('.css') && readFileSync(f, 'utf8').includes(kleur))) stop(`de themakleur ${kleur}`);
vervang('het eind van <head>', [index], '</head>', `<style>#leadi-broncode{display:none;position:fixed;bottom:24px;left:50%;transform:translateX(-50%);color:var(${kleur});font-size:var(--t-font-size-sm,12px);text-decoration:none}#leadi-broncode:hover{text-decoration:underline}body:has(.${inlog}) #leadi-broncode{display:block}</style></head>`);
vervang('het eind van <body>', [index], '</body>', `<a id="leadi-broncode" href="${broncode}" target="_blank" rel="noopener">Broncode</a></body>`);

// 4. Mails: het logo. De afzender is een instelling (EMAIL_FROM_NAME).
const mails = alle('/app/packages/twenty-emails/dist').filter((f) => /\.(js|mjs)$/.test(f));
vervang('logo in mails', mails, 'https://app.twenty.com/images/icons/windows11/Square150x150Logo.scale-100.png', `${eigenServer}/images/icons/windows11/Square150x150Logo.scale-100.png`);
console.log(`HUISSTIJL toegepast: ${n} bestanden, tweede logo .${klasse}, voetregel .${zin} en .${rij}, link naar ${broncode}`);
