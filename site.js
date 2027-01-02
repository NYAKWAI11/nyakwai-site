/* MIENYAKWAISO ANWANZE SARL — menu, recherche, annonces, filtres, avant/après, liste de matériaux, maisons. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var R = document.documentElement.getAttribute('data-racine') || '';
  function el(n, c, t) { var e = document.createElement(n); if (c) e.className = c; if (t) e.textContent = t; return e; }

  /* ---- grand menu : survol à la souris, clic au doigt et au clavier ---- */
  var menu = $('.menu'), burger = $('.burger'), large = matchMedia('(min-width:1101px)'), attente;
  function ferme(sauf) {
    $$('.menu>div').forEach(function (d) {
      if (d === sauf) return;
      $('.volet', d).classList.remove('ouvert'); $('button', d).setAttribute('aria-expanded', 'false');
    });
  }
  function ouvre(d) { ferme(d); $('.volet', d).classList.add('ouvert'); $('button', d).setAttribute('aria-expanded', 'true'); }
  $$('.menu>div').forEach(function (d) {
    var survole = 0;
    d.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && large.matches) { clearTimeout(attente); attente = setTimeout(function () { survole = Date.now(); ouvre(d); }, 90); } });
    d.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && large.matches) { clearTimeout(attente); attente = setTimeout(ferme, 180); } });
    $('button', d).addEventListener('click', function () {
      clearTimeout(attente);
      /* le clic qui suit juste l'ouverture au survol ne doit pas refermer */
      if ($('.volet', d).classList.contains('ouvert') && Date.now() - survole > 500) ferme(); else ouvre(d);
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var b = $('.menu [aria-expanded=true]'); ferme(); if (b) b.focus();
    if (menu.classList.contains('ouvert')) { bascule(false); burger.focus(); }
  });
  document.addEventListener('click', function (e) { if (large.matches && !e.target.closest('.menu')) ferme(); });
  function bascule(o) { menu.classList.toggle('ouvert', o); burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; }
  burger.addEventListener('click', function () { bascule(!menu.classList.contains('ouvert')); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) bascule(false); });
  large.addEventListener('change', function () { bascule(false); ferme(); });

  /* ---- recherche dans tout le site : la liste ne se charge qu'à la première ouverture ---- */
  var boite = $('.rech'), champ = $('input', boite), liste = $('ul', boite), rien = $('p', boite), pages = null;
  function simple(t) { return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe'); }
  function cherche() {
    if (!pages) return;
    var mots = simple(champ.value).split(/\s+/).filter(Boolean);
    var t = pages.map(function (p) {
      var a = simple(p.t), b = simple(p.x), n = 0;
      for (var i = 0; i < mots.length; i++) { if (a.indexOf(mots[i]) >= 0) n += 5; else if (b.indexOf(mots[i]) >= 0) n += 1; else return null; }
      return { p: p, n: n };
    }).filter(Boolean).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
    liste.textContent = '';
    t.forEach(function (x) { var li = el('li'), a = el('a'); a.href = R + x.p.u; a.appendChild(el('b', '', x.p.t)); a.appendChild(document.createTextNode(x.p.d)); li.appendChild(a); liste.appendChild(li); });
    rien.hidden = t.length > 0;
  }
  $$('[data-rech]').forEach(function (b) {
    b.addEventListener('click', function () {
      boite.showModal(); champ.focus();
      if (!pages) fetch(R + 'recherche.json').then(function (r) { return r.json(); }).then(function (l) { pages = l; cherche(); }).catch(function () { rien.textContent = 'La recherche est indisponible pour le moment.'; rien.hidden = false; });
    });
  });
  champ.addEventListener('input', cherche);
  $('form', boite).addEventListener('submit', function (e) { e.preventDefault(); var a = $('a', liste); if (a) location.href = a.href; });
  $('.ferme', boite).addEventListener('click', function () { boite.close(); });
  boite.addEventListener('click', function (e) { if (e.target === boite) boite.close(); });

  /* ---- points de la mosaïque sur téléphone ---- */
  var mos = $('.mosaique'), pts = $$('.points i');
  if (mos) mos.addEventListener('scroll', function () { var k = Math.round(mos.scrollLeft / mos.clientWidth); pts.forEach(function (p, i) { p.classList.toggle('la', i === k); }); }, { passive: true });

  /* ---- avant / après le feu ---- */
  $$('.feu input').forEach(function (i) { i.addEventListener('input', function () { i.parentNode.style.setProperty('--x', i.value + '%'); }); });

  /* ---- filtres (catalogue, inspirations) ---- */
  $$('[data-filtre]').forEach(function (bloc) {
    var items = $$('[data-c]', bloc), nb = $('.compte b', bloc), mot = $('.filtres input', bloc), choix = '';
    function applique() {
      var q = mot ? simple(mot.value) : '', n = 0;
      items.forEach(function (i) { var v = (!choix || i.getAttribute('data-c').split(' ').indexOf(choix) >= 0) && (!q || simple(i.textContent).indexOf(q) >= 0); i.hidden = !v; if (v) n++; });
      nb.textContent = n;
    }
    $$('.filtres button', bloc).forEach(function (b) {
      b.addEventListener('click', function () { choix = b.value; $$('.filtres button', bloc).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); applique(); });
      var ancre = function () { if (b.value && '#' + b.value === location.hash) { b.click(); bloc.scrollIntoView(); } };
      ancre(); addEventListener('hashchange', ancre);
    });
    if (mot) mot.addEventListener('input', applique);
  });

  /* ---- annonces : la même liste que Facebook et Instagram, chacune à son heure ---- */
  var zones = $$('[data-annonces]');
  if (zones.length) {
    var SRC = zones[0].getAttribute('data-src') || 'https://mienyakwaiso.com/actualites/', annonces = [];
    var jour = function (d) { return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
    var parues = function () { return annonces.filter(function (a) { return new Date(a.paraitLe) <= Date.now(); }).sort(function (a, b) { return b.paraitLe.localeCompare(a.paraitLe); }); };
    var photo = function (a) { var i = el('img'); i.src = SRC + encodeURIComponent(a.image); i.alt = 'Affiche : ' + a.titre; i.width = 1080; i.height = 1350; i.loading = 'lazy'; return i; };
    var carte = function (a) {
      var c = el('a', 'carte annonce'); c.href = R + 'actualites.html#' + a.id;
      var p = el('div', 'ph affiche'); p.appendChild(photo(a)); c.appendChild(p);
      var d = el('div', 'in'); d.appendChild(el('time', '', jour(a.paraitLe))); d.appendChild(el('h3', '', a.titre));
      var t = a.texte.replace(/\s+/g, ' '); d.appendChild(el('p', '', t.length > 130 ? t.slice(0, 130).replace(/\s\S*$/, '') + '…' : t));
      d.appendChild(el('span', 'suite', '→ Lire la suite')); c.appendChild(d); return c;
    };
    var entier = function (a) {
      var s = el('article', 'ligne'); s.id = a.id;
      var p = el('div', 'zoom'); p.appendChild(photo(a)); s.appendChild(p);
      var d = el('div', 'in'); d.appendChild(el('time', '', jour(a.paraitLe))); d.appendChild(el('h2', '', a.titre));
      var t = el('p', '', a.texte); t.style.whiteSpace = 'pre-line'; d.appendChild(t);
      var b = el('div', 'boutons'), v = el('a', 'btn', 'Demander mon devis'); v.href = R + 'contact.html#construire-au-pays';
      v.addEventListener('click', function () { try { sessionStorage.setItem('mkw-campagne', 'annonce ' + a.id); } catch (e) { /* stockage refusé */ } });
      b.appendChild(v); d.appendChild(b); s.appendChild(d); return s;
    };
    var vu = '', dessine = function () {
      var l = parues(), e = l.map(function (a) { return a.id + a.texte + a.image; }).join();
      if (e === vu) return; vu = e;
      zones.forEach(function (z) {
        var complet = z.getAttribute('data-annonces') === 'tout';
        $$('.annonce,article.ligne', z).forEach(function (x) { x.remove(); });
        var place = complet ? l : l.slice(0, 6);
        place.reverse().forEach(function (a) { z.insertBefore(complet ? entier(a) : carte(a), z.firstChild); });
        /* les dossiers complètent la dernière rangée, jamais plus de six cartes en tout */
        if (!complet) $$('.dossier', z).forEach(function (d, i) { d.hidden = i >= Math.max(0, 6 - place.length); });
      });
      if (location.hash) { var c = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (c && c.closest('[data-annonces]')) c.scrollIntoView(); }
    };
    var relit = function () { fetch(SRC + 'actualites.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (l) { annonces = l; dessine(); }).catch(function () { /* la liste manque : les dossiers restent */ }); };
    relit(); setInterval(dessine, 30000); document.addEventListener('visibilitychange', function () { if (!document.hidden) relit(); });
  }

  /* ---- ma liste de matériaux : gardée dans ce navigateur, envoyée par WhatsApp ---- */
  var CLE = 'mkw-liste', liste2 = [], WA = 'https://wa.me/2250585794969?text=';
  try { liste2 = JSON.parse(localStorage.getItem(CLE)) || []; } catch (e) { liste2 = []; }
  if (!Array.isArray(liste2)) liste2 = [];
  function garde() { try { localStorage.setItem(CLE, JSON.stringify(liste2)); } catch (e) { /* stockage refusé : la liste vit le temps de la page */ } pastilles(); }
  function pastilles() { $$('.pastille').forEach(function (p) { p.textContent = liste2.length; p.hidden = !liste2.length; }); }
  function place(n) { for (var i = 0; i < liste2.length; i++) if (liste2[i].n === n) return i; return -1; }
  $$('.ajout[data-article]').forEach(function (b) {
    var n = b.getAttribute('data-article');
    function etat() { var o = place(n) >= 0; b.classList.toggle('mis', o); b.setAttribute('aria-pressed', o); b.textContent = o ? 'Dans ma liste ✓' : '+ Ajouter'; }
    b.addEventListener('click', function () { var i = place(n); if (i >= 0) liste2.splice(i, 1); else liste2.push({ n: n, q: '' }); garde(); etat(); });
    etat();
  });
  pastilles();
  var ml = $('#malist');
  if (ml) {
    var ville = $('#l-ville'), envoi = $('#l-wa');
    var message = function () {
      envoi.href = WA + encodeURIComponent('Bonjour, je souhaite un devis quincaillerie. Voici ma liste :\n' + (liste2.length ? liste2.map(function (x) { return '- ' + x.n + (x.q ? ' : ' + x.q : ''); }).join('\n') : '- ') + '\nLieu de livraison : ' + ville.value);
    };
    var affiche = function () {
      ml.textContent = ''; $('#l-vide').hidden = liste2.length > 0;
      liste2.forEach(function (x, i) {
        var li = el('li'), q = el('input', 'champ'), r = el('button', 'rond', '×');
        li.appendChild(el('b', '', x.n));
        q.value = x.q; q.placeholder = 'Quantité'; q.maxLength = 60; q.setAttribute('aria-label', 'Quantité : ' + x.n);
        q.addEventListener('input', function () { x.q = q.value.trim(); garde(); message(); });
        r.type = 'button'; r.setAttribute('aria-label', 'Retirer : ' + x.n);
        r.addEventListener('click', function () { liste2.splice(i, 1); garde(); affiche(); });
        li.appendChild(q); li.appendChild(r); ml.appendChild(li);
      });
      message();
    };
    ville.addEventListener('input', message);
    $('#l-libre').addEventListener('submit', function (e) {
      e.preventDefault(); var c = $('input', this), t = c.value.trim();
      if (t && place(t) < 0) { liste2.push({ n: t, q: '' }); garde(); affiche(); }
      c.value = ''; c.focus();
    });
    affiche();
  }

  /* ---- choisir sa maison : 104 briques grand format par m² habitable (1,9 m² de mur × 55) ---- */
  var h = $('#h-m2');
  if (h) {
    var maisons = $$('.maison'), prise = maisons[2];
    var compte = function () {
      var m = Math.max(0, Math.round(parseFloat(h.value) || 0)), n = (m * 104).toLocaleString('fr-FR'), nom = prise.getAttribute('data-nom');
      $('#h-nom').textContent = nom + ' · ' + m + ' m²'; $('#h-n').textContent = n;
      $('#h-wa').href = WA + encodeURIComponent('Bonjour, je souhaite une étude pour ma maison.\nFormat : ' + nom + ' (' + prise.getAttribute('data-det') + ')\nSurface habitable : ' + m + ' m²\nBriques estimées : ' + n + '\nLieu du terrain : ');
    };
    maisons.forEach(function (c) { c.addEventListener('click', function () { prise = c; maisons.forEach(function (o) { o.setAttribute('aria-pressed', o === c); }); h.value = c.getAttribute('data-m2'); compte(); }); });
    h.addEventListener('input', compte); compte();
  }
})();
