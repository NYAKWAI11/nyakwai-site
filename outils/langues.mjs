/* Les quatre langues du site (même fichier dans les deux dépôts).
   Les pages s'écrivent en français dans construire.mjs ; ce module en tire les versions en/, de/ et zh/
   d'après langues/en.json, de.json et zh.json : la phrase française, puis sa traduction.
   Une phrase française retouchée perd sa traduction : elle s'affiche en français et son nom sort
   à la construction. Il suffit alors de l'ajouter aux trois fichiers.
   Les messages WhatsApp restent en français, langue de l'équipe, avec la langue du visiteur à la fin. */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
const LGS = { fr: ['FR', 'Français', 'fr_CI', 'fr'], en: ['EN', 'English', 'en_GB', 'en'], de: ['DE', 'Deutsch', 'de_DE', 'de'], zh: ['中文', '中文', 'zh_CN', 'zh-Hans'] };
const AUTRES = ['en', 'de', 'zh'], NOMS = { en: 'anglais', de: 'allemand', zh: 'chinois' };
const ICI = new URL('.', import.meta.url), D = Object.fromEntries(AUTRES.map(l => [l, JSON.parse(readFileSync(new URL('langues/' + l + '.json', ICI)))]));
/* phrases posées par les scripts (formulaire, liste, agrandissement…) ; « ~ » : morceau d'une phrase composée */
const SCRIPTS = JSON.parse(readFileSync(new URL('langues/scripts.json', ICI)));
const manque = new Set(), net = s => s.replace(/\s+/g, ' ').trim(), mot = t => /[a-zà-ÿ]{2}/i.test(t.replace(/&\w+;/g, ''));
function dit(t, l) {
  const k = net(t); if (!mot(k)) return t;
  if (k in D[l]) return t.replace(t.trim(), () => D[l][k]);
  manque.add(k); return t;
}
const coupe = (t, l) => t.split(' · ').map(x => dit(x, l)).join(' · ');
function traduire(h, l, site) {
  let [tete, corps] = h.split('<body');
  tete = tete.replace(/<title>([^<]*)</, (m, t) => '<title>' + coupe(t, l) + '<')
    .replace(/(<meta (?:name="description"|property="og:(?:title|description)") content=")([^"]*)"/g, (m, a, t) => a + (t in D[l] ? D[l][t] : coupe(t, l)) + '"')
    .replace('"fr_CI"', `"${LGS[l][2]}"`).replace('<html lang="fr"', `<html lang="${LGS[l][3]}"`)
    .replace(/<script type="application\/ld\+json">\{"@context":"[^"]*","@type":"FAQPage"[^\n]*<\/script>/, '')
    .replace(new RegExp(`(rel="canonical" href="|og:url" content=")${site}`, 'g'), (m, a) => a + site + l + '/');
  corps = corps.replace(/<(script|style|svg)\b[\s\S]*?<\/\1(?=>)|>([^<>]+)(?=<)/g, (m, b, t) => b ? m : '>' + dit(t, l))
    .replace(/( (?:alt|aria-label|placeholder|title)=")([^"]+)"/g, (m, a, t) => a + dit(t, l) + '"')
    .replace(/href="https:\/\/(terrecuite\.ci|mienyakwaiso\.com)\/(?!images)/g, (m, s) => `href="https://${s}/${l}/`)
    .replace(/(href="https:\/\/wa\.me\/\d+\?text=[^"]*)"/g, (m, a) => a + encodeURIComponent('\n(Langue du client : ' + NOMS[l] + ')') + '"');
  const Z = /data-racine="([^"]*)"/.exec(tete)[1];
  corps = corps.replace(/<script src="[^"]*site\.js/, m => `<script src="${Z}mots.js?v=1" defer></script>` + m);
  return (tete + '<body' + corps).replace(/(["' ])((?:\.\.\/)?)(images\/|site\.css|site\.js|agrandir\.js|prospection\.js|actualites\/)/g, '$1../$2$3');
}
const poser = (u, h, ici) => { const f = new URL(u, ici); mkdirSync(new URL('.', f), { recursive: true }); writeFileSync(f, h); };
export function ecrire(u, h, site, ici) {
  const Z = u.includes('/') ? '../' : '', chemin = u.replace(/index\.html$/, '');
  const barre = l => `<details class="langues"><summary aria-label="${{ fr: 'Langue : français', en: 'Language: English', de: 'Sprache: Deutsch', zh: '语言：中文' }[l]}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg><span class="lo">${LGS[l][1]}</span><span class="ct">${LGS[l][0]}</span><svg class="ch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></summary><ul>${Object.keys(LGS).map(x => `<li><a href="${(Z + (l === 'fr' ? '' : '../') + (x === 'fr' ? '' : x + '/') + chemin) || './'}" lang="${LGS[x][3]}" hreflang="${LGS[x][3]}"${x === l ? ' aria-current="true"' : ''}>${LGS[x][1]}</a></li>`).join('')}</ul></details>`;
  const alt = Object.keys(LGS).map(x => `<link rel="alternate" hreflang="${LGS[x][3]}" href="${site}${x === 'fr' ? '' : x + '/'}${chemin}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${site}${chemin}">\n`;
  const fini = (p, l) => p.replace('<!--LANGUES-->', () => barre(l)).replace('<!--HREFLANG-->', () => alt);
  poser(u, fini(h, 'fr'), ici);
  for (const l of AUTRES) poser(l + '/' + u, fini(traduire(h, l, site), l), ici);
}
export function finir(index, site, ici) {
  const json = i => '[\n' + i.map(x => JSON.stringify(x)).join(',\n') + '\n]\n', nu = s => s.replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  poser('recherche.json', json(index), ici);
  const arts = new Set(), ann = JSON.parse(readFileSync(new URL('langues/annonces.json', ICI)));
  for (const f of readdirSync(ici)) if (f.endsWith('.html')) for (const m of readFileSync(new URL(f, ici), 'utf8').matchAll(/data-article="([^"]+)"/g)) arts.add(m[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"'));
  for (const l of AUTRES) {
    poser(l + '/recherche.json', json(index.map(x => ({ u: x.u, t: dit(x.t, l), d: dit(x.d, l), x: nu(/<main[\s\S]*<\/main>/.exec(readFileSync(new URL(l + '/' + (x.u === './' ? 'index.html' : x.u.endsWith('/') ? x.u + 'index.html' : x.u), ici), 'utf8'))[0]).slice(0, 6000) }))), ici);
    const M = {}; for (const k of SCRIPTS) M[k] = D[l][k] ?? (manque.add(k), k); for (const k of arts) if (D[l][k]) M[k] = D[l][k];
    for (const a of ann) M[a.fr] = a[l];
    poser(l + '/mots.js', 'window.MOTS=' + JSON.stringify(M) + ';\n', ici);
  }
  const u = ['', 'en/', 'de/', 'zh/'].flatMap(l => index.map(x => `<url><loc>${site}${l}${x.u === './' ? '' : x.u}</loc></url>`));
  poser('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${u.join('\n')}\n</urlset>\n`, ici);
  rmSync(new URL('langues/manque.json', ICI), { force: true });
  if (manque.size) { console.log(manque.size + ' phrases sans traduction'); writeFileSync(new URL('langues/manque.json', ICI), JSON.stringify([...manque], null, 0)); }
}
