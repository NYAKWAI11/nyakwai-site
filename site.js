/* Commun à mienyakwaiso.com et terrecuite.ci (même fichier dans les deux dépôts) : menu, recherche, barre, jour et nuit,
   accueil, avant/après, annonces, filtres, liste de matériaux, maisons, calcul du mur. Chaque partie se tait si la page ne la porte pas. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var R = document.documentElement.getAttribute('data-racine') || '';
  var calme = matchMedia('(prefers-reduced-motion:reduce)').matches;
  function el(n, c, t) { var e = document.createElement(n); if (c) e.className = c; if (t) e.textContent = t; return e; }

  /* ---- langue de la page : les phrases posées par les scripts passent par MOTS (langues/mots, construit avec les pages).
     Les messages WhatsApp restent en français, langue de l'équipe, avec la langue du visiteur à la fin. ---- */
  var M = window.MOTS || {}, LG = document.documentElement.lang.slice(0, 2), LOC = { fr: 'fr-FR', en: 'en-GB', de: 'de-DE', zh: 'zh-CN' }[LG];
  var SUF = { en: '\n(Langue du client : anglais)', de: '\n(Langue du client : allemand)', zh: '\n(Langue du client : chinois)' }[LG] || '';
  function FR(n) { return n.toLocaleString('fr-FR', { maximumFractionDigits: 1 }); }
  function T(s) { return Object.prototype.hasOwnProperty.call(M, s) ? M[s] : s; }
  if (LG !== 'fr') {
    var BOUTS = Object.keys(M).filter(function (k) { return k.charAt(0) === '~'; });
    var dit = function (t) { var k = t.trim(); if (!k) return t; if (T(k) !== k) return t.replace(k, function () { return T(k); }); BOUTS.forEach(function (b) { t = t.replace(b.slice(1), function () { return M[b]; }); }); return t; };
    var passe = function (n) {
      if (n.nodeType === 3) {
        var o = n.parentNode; if (!o || /^(SCRIPT|STYLE|TEXTAREA)$/.test(o.nodeName)) return;
        var v = dit(n.data); if (v === n.data) return;
        if (o.nodeName === 'OPTION' && !o.hasAttribute('value')) o.setAttribute('value', n.data);
        n.data = v; return;
      }
      if (n.nodeType !== 1) return;
      ['aria-label', 'placeholder', 'alt', 'title'].forEach(function (a) { var x = n.getAttribute(a); if (x) { var y = dit(x); if (y !== x) n.setAttribute(a, y); } });
      [].slice.call(n.childNodes).forEach(passe);
    };
    new MutationObserver(function (l) { l.forEach(function (x) { if (x.type === 'childList') [].forEach.call(x.addedNodes, passe); else passe(x.target); }); })
      .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'placeholder', 'alt'] });
  }
  /* le menu des langues se referme quand on touche ailleurs, ou par Échap */
  var lgs = $('.langues');
  if (lgs) {
    document.addEventListener('click', function (e) { if (!lgs.contains(e.target)) lgs.open = false; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lgs.open) { lgs.open = false; $('summary', lgs).focus(); } });
    addEventListener('pageshow', function () { lgs.open = false; });
  }
  /* changer de langue garde l'endroit de la page où l'on était */
  $$('.langues a').forEach(function (a) { a.addEventListener('click', function () { a.hash = location.hash; try { sessionStorage.setItem('mkw-ou', scrollY / document.body.scrollHeight); } catch (e) { /* stockage refusé */ } }); });
  try { var ou = sessionStorage.getItem('mkw-ou'); if (ou !== null) { sessionStorage.removeItem('mkw-ou'); if (+ou > 0.02) scrollTo({ top: ou * document.body.scrollHeight, behavior: 'instant' }); } } catch (e) { /* stockage refusé */ }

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

  /* ---- la barre s'efface quand on descend, revient dès qu'on remonte ---- */
  var tete = $('.tete'), avant = scrollY;
  addEventListener('scroll', function () {
    var y = scrollY, tenue = y < 160 || menu.classList.contains('ouvert') || $('.volet.ouvert') || tete.matches(':focus-within');
    if (tenue || y < avant - 4) tete.classList.remove('haut'); else if (y > avant + 4) tete.classList.add('haut');
    avant = y;
  }, { passive: true });
  tete.addEventListener('focusin', function () { tete.classList.remove('haut'); });

  /* ---- jour et nuit, gardé dans ce navigateur ---- */
  var H = document.documentElement, nuits = $$('.bascule');
  var ditNuit = function () { nuits.forEach(function (b) { b.setAttribute('aria-pressed', H.classList.contains('nuit')); }); };
  nuits.forEach(function (b) { b.addEventListener('click', function () { var n = H.classList.toggle('nuit'); ditNuit(); try { localStorage.setItem('mkw-nuit', n ? '1' : '0'); } catch (e) { /* stockage refusé */ } }); });
  ditNuit();

  /* ---- le magasin est-il ouvert ? L'heure de Toumodi est l'heure universelle ---- */
  var hor = $('.horaire');
  if (hor) (function etat() {
    var d = new Date(), j = d.getUTCDay(), m = d.getUTCHours() * 60 + d.getUTCMinutes(), o = j > 0 && m >= 450 && m < 1050;
    $('b', hor).textContent = o ? 'Magasin ouvert' : 'Magasin fermé';
    $('small', hor).textContent = o ? 'jusqu\'à 17 h 30' : (j === 6 && m >= 1050) || (j === 0) ? 'ouvre lundi à 7 h 30' : 'ouvre à 7 h 30';
    hor.title = 'Horaires habituels, hors jours fériés'; hor.hidden = false; setTimeout(etat, 60000);
  })();

  /* ---- photos d'accueil en fondu : la première tout de suite, les autres une fois la page prête ---- */
  var fond = $('[data-fondu]');
  if (fond) {
    var vues = $$('img', fond), ici = 0, hero = $('.accueil'), pause = $('.pause'), marche = !calme, tour;
    var suivante = function () {
      var k = (ici + 1) % vues.length, v = vues[k];
      if (v.dataset.src) { if (v.dataset.srcset) { v.sizes = '100vw'; v.srcset = v.dataset.srcset; } v.src = v.dataset.src; v.removeAttribute('data-src'); v.classList.add('part'); }
      v.decode().then(function () { if (!marche) return; vues[ici].classList.remove('la'); vues[ici].classList.add('part'); v.classList.remove('part'); v.classList.add('la'); ici = k; var dit = $('.illus', hero); if (dit) dit.hidden = !v.hasAttribute('data-illus'); }).catch(function () { /* photo absente : on garde la précédente */ });
    };
    var regle = function () { clearInterval(tour); if (marche) tour = setInterval(function () { if (!document.hidden) suivante(); }, 6000); hero.classList.toggle('fige', !marche); pause.setAttribute('aria-label', marche ? 'Arrêter le défilement des photos' : 'Reprendre le défilement des photos'); $('svg', pause).innerHTML = marche ? '<path d="M8 5v14M16 5v14"/>' : '<path d="M8 5l11 7-11 7z"/>'; };
    pause.addEventListener('click', function () { marche = !marche; regle(); });
    regle();
  }

  /* ---- notre signature : la lumière suit le doigt sur la photo de nos briques.
     Le relief est lu dans la photo elle-même (clair = bosse, sombre = creux), puis éclairé en direct par la carte
     graphique. Sans elle, la photo reste là, simplement immobile. ---- */
  var lum = $('[data-lumiere]');
  if (lum && 'IntersectionObserver' in window) {
    var guet = new IntersectionObserver(function (l) { if (l[0].isIntersecting) { guet.disconnect(); allume(); } }, { rootMargin: '500px' });
    guet.observe(lum);
  }
  function allume() {
    var k = el('canvas'), g = k.getContext('webgl2', { antialias: false, powerPreference: 'low-power' }); if (!g) return;
    k.setAttribute('aria-hidden', 'true');
    var forme = function (t, s) { var o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, prog = g.createProgram();
    g.attachShader(prog, forme(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}'));
    g.attachShader(prog, forme(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform sampler2D m;uniform vec2 taille,photo,soleil;uniform vec3 teinte;uniform float haut,fond;out vec4 c;' +
      'float h(vec2 u,float n){return dot(textureLod(m,u,n).rgb,vec3(.33,.45,.22));}' +
      'vec2 pente(vec2 u,float n){vec2 e=exp2(n)/photo;return vec2(h(u+vec2(e.x,0.),n)-h(u-vec2(e.x,0.),n),h(u+vec2(0.,e.y),n)-h(u-vec2(0.,e.y),n));}' +
      'void main(){vec2 p=vec2(gl_FragCoord.x,taille.y-gl_FragCoord.y);float k=max(taille.x/photo.x,taille.y/photo.y);vec2 u=(p-taille*.5)/(photo*k)+.5;' +
      'vec2 d=pente(u,0.5)*1.7+pente(u,2.)*2.4+pente(u,4.)*1.7;vec3 n=normalize(vec3(-d,1.));float a=max(taille.x,taille.y);vec3 v=vec3((soleil*taille-p)/a,haut);float r=length(v);' +
      'float l=max(dot(n,v/r),0.);float port=1./(1.+r*r*5.);vec3 b=pow(texture(m,u).rgb,vec3(1.9));vec3 o=b*(fond+teinte*l*port*4.2)+teinte*pow(l,22.)*port*.05;c=vec4(pow(o,vec3(.52)),1.);}'));
    g.linkProgram(prog); if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
    g.useProgram(prog); var U = function (n) { return g.getUniformLocation(prog, n); }, uT = U('taille'), uP = U('photo'), uS = U('soleil'), uC = U('teinte'), uH = U('haut'), uF = U('fond');
    var im = new Image(); im.src = lum.getAttribute(lum.clientWidth * Math.min(2, devicePixelRatio) > 1100 ? 'data-grande' : 'data-petite');
    /* place du soleil, hauteur, lumière ambiante, teinte */
    var H3 = [[0.12, 0.3, 0.2, 0.2, [1, 0.72, 0.46]], [0.5, 0.08, 0.5, 0.3, [1, 0.97, 0.9]], [0.9, 0.42, 0.16, 0.13, [1, 0.56, 0.3]]];
    var but = H3[0].slice(0, 4).concat(H3[0][4]), la = but.slice(), libre = !calme, vu = false, tourne = false, t0 = performance.now(), bt = $$('.heures button', lum);
    var choisit = function (i) { but = H3[i].slice(0, 4).concat(H3[i][4]); libre = false; bt.forEach(function (b, n) { b.setAttribute('aria-pressed', n === i); }); lance(); };
    var peint = function (t) {
      tourne = false;
      if (libre) { var q = (t - t0) / 5200; but[0] = 0.5 - 0.4 * Math.cos(q); but[1] = 0.38 - 0.24 * Math.sin(q * 1.3); }
      var ecart = 0; la = la.map(function (x, i) { var d = but[i] - x; ecart = Math.max(ecart, Math.abs(d)); return x + d * 0.11; });
      var z = Math.min(1.5, devicePixelRatio || 1), w = Math.round(lum.clientWidth * z), h = Math.round(lum.clientHeight * z);
      if (k.width !== w || k.height !== h) { k.width = w; k.height = h; g.viewport(0, 0, w, h); }
      g.uniform2f(uT, w, h); g.uniform2f(uP, im.naturalWidth, im.naturalHeight); g.uniform2f(uS, la[0], la[1]); g.uniform1f(uH, la[2]); g.uniform1f(uF, la[3]); g.uniform3f(uC, la[4], la[5], la[6]);
      g.drawArrays(g.TRIANGLES, 0, 3); if (vu && (libre || ecart > 0.0008)) lance();
    };
    var lance = function () { if (!tourne && vu && !document.hidden) { tourne = true; requestAnimationFrame(peint); } };
    im.decode().then(function () {
      g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      lum.insertBefore(k, $('.large', lum)); vu = true; peint(t0); lum.classList.add('prete');
      new IntersectionObserver(function (l) { vu = l[0].isIntersecting; lance(); }).observe(lum);
      document.addEventListener('visibilitychange', lance); addEventListener('resize', lance);
      var suit = function (e) { if (e.target.closest('.heures')) return; var r = lum.getBoundingClientRect(); libre = false; but[0] = (e.clientX - r.left) / r.width; but[1] = (e.clientY - r.top) / r.height; but[2] = 0.17; but[3] = 0.16; lance(); };
      lum.addEventListener('pointermove', suit); lum.addEventListener('pointerdown', suit);
      bt.forEach(function (b, i) { b.addEventListener('click', function () { choisit(i); }); });
      k.addEventListener('webglcontextlost', function () { lum.classList.remove('prete'); vu = false; });
    }).catch(function () { /* photo absente : l'image fixe reste */ });
  }

  /* ---- avant / après le feu ---- */
  $$('.feu input').forEach(function (i) { i.addEventListener('input', function () { i.parentNode.style.setProperty('--x', i.value + '%'); }); });

  /* ---- petit calcul d'accueil : 55 briques par m² de mur, vente dès 10 m² ---- */
  $$('.calculette').forEach(function (f) {
    var c = $('input', f), b = $('p b', f), n = $('p span', f), a = $('.btn', f);
    var fais = function () {
      var m = Math.max(0, parseFloat(c.value) || 0), t = Math.ceil(m * 55 - 1e-6);
      b.textContent = t.toLocaleString(LOC); n.textContent = m < 10 ? 'briques. Vente dès 10 m².' : 'briques grand format';
      a.href = 'https://wa.me/2250585794969?text=' + encodeURIComponent('Bonjour, je souhaite mon prix au m² pour des briques de terre cuite.\nSurface de mur : ' + FR(m) + ' m²\nBriques estimées : ' + FR(t) + '\nLieu de livraison : ' + SUF);
    };
    f.addEventListener('input', fais); f.addEventListener('submit', function (e) { e.preventDefault(); }); fais();
  });

  /* ---- apparition douce et chiffres qui montent. Rien n'est caché si le script manque ---- */
  if (!calme && 'IntersectionObserver' in window) {
    var oeil = new IntersectionObserver(function (l) {
      var rang = 0;
      l.forEach(function (x) {
        var e = x.target;
        if (!x.isIntersecting) return;
        if (e.hasAttribute('data-compte')) oeil.unobserve(e); else if (!e.classList.contains('vient')) return;
        if (e.hasAttribute('data-compte')) {
          var fin = +e.textContent, t0 = performance.now();
          requestAnimationFrame(function monte(t) { var k = Math.min(1, Math.max(0, (t - t0) / 1100)); e.textContent = Math.round(fin * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(monte); });
          return;
        }
        e.style.setProperty('--d', Math.min(rang++, 6) * 0.11 + 's'); e.classList.add('vu'); e.classList.remove('vient');
        e.fin = setTimeout(function () { e.classList.remove('vu'); e.style.removeProperty('--d'); }, 1500);
      });
    }, { rootMargin: '0px 0px -6% 0px' });
    /* repassé loin sous l'écran : il reviendra en cascade à la prochaine descente */
    var retour = new IntersectionObserver(function (l) {
      l.forEach(function (x) { var e = x.target; if (!x.isIntersecting && x.boundingClientRect.top > innerHeight && !e.classList.contains('vient')) { clearTimeout(e.fin); e.classList.remove('vu'); e.classList.add('vient'); oeil.unobserve(e); oeil.observe(e); } });
    }, { rootMargin: '0px 0px 80px 0px' });
    $$('.grandes>*,.quatre>*,.trois>*,.six>*,.tuiles>*,.chiffres>*,.jalons>*,.gal__grid>*,.invite__photo,.tetiere,.ligne,.vitrine .fiche-blanche,.question .fiche-blanche,.feu,.deux>*,.encart,.acces>*,.maisons>*,section>.large>h2,section>.large>.sous').forEach(arme);
    /* les annonces arrivent après la page : elles entrent dans la cascade dès qu'elles sont posées */
    $$('[data-annonces]').forEach(function (b) { new MutationObserver(function () { [].forEach.call(b.children, arme); }).observe(b, { childList: true }); });
    function arme(e) {
      if (e.arme || e.closest('.hero,form') || e.parentNode.closest('.vient') || e.getBoundingClientRect().top < innerHeight) return;
      e.arme = 1; e.classList.add('vient'); oeil.observe(e); retour.observe(e);
    }
    $$('[data-compte]').forEach(function (e) { oeil.observe(e); });
  }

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
    var jour = function (d) { return new Date(d).toLocaleDateString(LOC, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
    var parues = function () { return annonces.filter(function (a) { return new Date(a.paraitLe) <= Date.now(); }).sort(function (a, b) { return b.paraitLe.localeCompare(a.paraitLe); }); };
    var photo = function (a) { var i = el('img'); i.src = SRC + encodeURIComponent(a.image); i.alt = 'Affiche : ' + a.titre; i.width = 1080; i.height = 1350; i.loading = 'lazy'; return i; };
    var carte = function (a) {
      var c = el('a', 'carte annonce'); c.href = R + 'actualites.html#' + a.id;
      var p = el('div', 'ph affiche'); p.appendChild(photo(a)); c.appendChild(p);
      var d = el('div', 'in'); d.appendChild(el('time', '', jour(a.paraitLe))); d.appendChild(el('h3', '', a.titre));
      var t = a.texte.replace(/\s+/g, ' '); d.appendChild(el('p', '', t.length > 130 ? t.slice(0, 130).replace(/\s\S*$/, '') + '…' : t));
      var s = el('span', 'suite'); s.appendChild(el('u', '', 'Lire la suite')); d.appendChild(s); c.appendChild(d); return c;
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
        /* les dossiers complètent la rangée : trois cartes, ou six quand il y a plus de trois annonces */
        if (!complet) $$('.dossier', z).forEach(function (d, i) { d.hidden = i >= (place.length > 3 ? 6 : 3) - place.length; });
      });
      if (location.hash) { var c = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (c && c.closest('[data-annonces]')) c.scrollIntoView(); }
    };
    var relit = function () { fetch(SRC + 'actualites.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (l) { annonces = l.map(function (a) { a.titre = T(a.titre); a.texte = T(a.texte); return a; }); dessine(); }).catch(function () { /* la liste manque : les dossiers restent */ }); };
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
      envoi.href = WA + encodeURIComponent('Bonjour, je souhaite un devis quincaillerie. Voici ma liste :\n' + (liste2.length ? liste2.map(function (x) { return '- ' + x.n + (x.q ? ' : ' + x.q : ''); }).join('\n') : '- ') + '\nLieu de livraison : ' + ville.value + SUF);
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
      var m = Math.max(0, Math.round(parseFloat(h.value) || 0)), n = m * 104, nom = prise.getAttribute('data-nom');
      $('#h-nom').textContent = T(nom) + ' · ' + m + ' m²'; $('#h-n').textContent = n.toLocaleString(LOC);
      $('#h-wa').href = WA + encodeURIComponent('Bonjour, je souhaite une étude pour ma maison.\nFormat : ' + nom + ' (' + prise.getAttribute('data-det') + ')\nSurface habitable : ' + m + ' m²\nBriques estimées : ' + FR(n) + '\nLieu du terrain : ' + SUF);
    };
    maisons.forEach(function (c) { c.addEventListener('click', function () { prise = c; maisons.forEach(function (o) { o.setAttribute('aria-pressed', o === c); }); h.value = c.getAttribute('data-m2'); compte(); }); });
    h.addEventListener('input', compte); compte();
    /* venu de l'accueil : maisons.html#140 choisit la maison de 140 m² */
    maisons.forEach(function (c) { if ('#' + c.getAttribute('data-m2') === location.hash) c.click(); });
  }

  /* ---- le calcul et le dessin du mur ---- */
  var f = $('#calcul');
  if (f) {
    var PAR_M2 = 55, MINI = 10, PORTE = 0.9 * 2.1, FENETRE = 1.2 * 1.2, toile = $('#mur'), cx = toile.getContext('2d');
    var fmt = function (n, d) { return n.toLocaleString(LOC, { maximumFractionDigits: d || 0 }); };
    var nb = function (n) { var v = parseFloat(String(f[n].value).replace(',', '.')); return v > 0 ? v : 0; };
    /* teintes relevées à l'œil sur nos photos : des rouges, quelques oranges, de rares briques flammées */
    var TEINTES = ['#B9583F', '#C4664A', '#AE4E38', '#CB7352', '#BF6046', '#A84A36', '#C96C4B', '#B65A45', '#D07E5B', '#9C4331', '#6E4038'];
    var hasard = function (i, j) { var x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
    var dessineMur = function () {
      var L = toile.clientWidth, H = toile.clientHeight, k = Math.min(2, window.devicePixelRatio || 1);
      if (!L) return;
      toile.width = L * k; toile.height = H * k; cx.setTransform(k, 0, 0, k, 0, 0);
      var e = L < 600 ? L / 1.5 : L / 2.9, b = 0.227 * e, h = 0.067 * e, j = 0.01 * e, d = +f.pose.value;
      cx.fillStyle = f.joint.value; cx.fillRect(0, 0, L, H);
      for (var r = 0, y = H - h - j; y > -h; y -= h + j, r++) {
        var x = -(b + j) * (d ? (r * d) % 1 : 0);
        for (var c = 0; x < L; x += b + j, c++) {
          var a = hasard(r, c), t = TEINTES[a > 0.95 ? 10 : Math.floor(a / 0.95 * 10)];
          cx.fillStyle = t; cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, b, h, 1.5); else cx.rect(x, y, b, h); cx.fill();
          cx.fillStyle = 'rgba(255,225,200,.15)'; cx.fillRect(x + 1, y, b - 2, 1.5);
          cx.fillStyle = 'rgba(40,10,0,.2)'; cx.fillRect(x + 1, y + h - 2, b - 2, 2);
          for (var g = 0; g < 9; g++) { cx.fillStyle = g % 3 ? 'rgba(60,15,5,.16)' : 'rgba(255,215,190,.16)'; cx.fillRect(x + hasard(r + g, c * 3 + 1) * (b - 4) + 1, y + hasard(c + g, r * 5 + 2) * (h - 4) + 1, 1.5 + g % 3, 1.3); }
        }
      }
    };
    var calcule = function () {
      var direct = f.mode.value === 's';
      $('#par-murs').hidden = direct; $('#par-surface').hidden = !direct;
      var brut = direct ? nb('surface') : nb('longueur') * nb('hauteur'), vide = direct ? 0 : nb('portes') * PORTE + nb('fenetres') * FENETRE;
      var m2 = Math.max(0, Math.round((brut - vide) * 10) / 10), n = Math.ceil(m2 * PAR_M2 - 1e-6);
      $('#r-m2').textContent = fmt(m2, 1) + ' m²'; $('#r-n').textContent = fmt(n);
      $('#r-mini').textContent = m2 < MINI ? 'Nous vendons à partir de ' + MINI + ' m² de mur (550 briques).' : 'Le transport est chiffré à part, selon votre ville.';
      $('#r-wa').href = 'https://wa.me/2250585794969?text=' + encodeURIComponent('Bonjour, je souhaite mon prix au m² pour des briques de terre cuite.\nSurface de mur : ' + FR(m2) + ' m²\nBriques estimées : ' + FR(n) + '\nPose : ' + pose + '\nLieu de livraison : ' + SUF);
    };
    /* le nom de la pose choisie, pour le message */
    var pose = '', nomPose = function () { pose = { 0.5: 'demi-brique', 0.3333: 'tiers de brique', 0: 'joints alignés' }[f.pose.value]; };
    f.addEventListener('input', function () { nomPose(); calcule(); dessineMur(); });
    f.addEventListener('submit', function (e) { e.preventDefault(); });
    new ResizeObserver(dessineMur).observe(toile);
    nomPose(); calcule(); dessineMur();
  }
})();
