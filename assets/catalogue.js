/* RepoPop · catalogue des kits : plus récents en premier + bouton « Voir plus » + barre de recherche.
   Ne modifie pas le HTML source (les générateurs continuent d'ajouter leurs cartes
   avant <div class="soon"> / <div class="bientot">). Sans JavaScript, tout reste affiché.
   Recherche : nom, accroche, numéro (« 62 », « D39 »), outils, date… sans tenir compte des accents.
   Lien direct possible : https://repopop.github.io/?q=docker */
(function () {
  var PAR_PAGE = 5;

  var css =
    '.kit.cache{display:none}' +
    '.plus{font:inherit;font-family:var(--display);font-size:16px;letter-spacing:.03em;cursor:pointer;' +
    'color:var(--ink);border:3px solid var(--ink);border-radius:14px;box-shadow:5px 5px 0 var(--ink);' +
    'padding:12px 16px;width:100%;display:flex;justify-content:center;align-items:center;gap:10px;' +
    'transition:transform .12s,box-shadow .12s}' +
    '.plus:hover{transform:translate(-2px,-2px);box-shadow:7px 7px 0 var(--ink)}' +
    '.plus:active{transform:translate(3px,3px);box-shadow:2px 2px 0 var(--ink)}' +
    '.plus small{font-family:inherit;font-size:12px;font-weight:700;background:#fff;border:2px solid var(--ink);' +
    'border-radius:999px;padding:1px 9px}' +
    '#decouverte .plus{background:#FFD60A}#expert .plus{background:#FFB27A}#decode .plus{background:#C6F432}' +
    '.kit.arrive{animation:kitIn .35s ease-out both}' +
    '@keyframes kitIn{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){.kit.arrive{animation:none}}' +
    // Barre de recherche
    '.cherche{position:sticky;top:10px;z-index:5;display:flex;align-items:center;gap:10px;padding:10px 12px}' +
    '.cherche svg{flex:none;width:24px;height:24px}' +
    '.cherche input{flex:1;min-width:0;font:inherit;font-size:17px;font-weight:700;color:var(--ink);' +
    'background:transparent;border:0;outline:0;padding:6px 0}' +
    '.cherche input::placeholder{color:#8A8398;font-weight:500}' +
    '.cherche input::-webkit-search-cancel-button{display:none}' +
    '.cherche:focus-within{box-shadow:8px 8px 0 var(--ink);transform:translate(-2px,-2px)}' +
    '.cherche .efface{flex:none;font:inherit;font-family:var(--display);font-size:13px;cursor:pointer;' +
    'background:var(--yellow);color:var(--ink);border:2px solid var(--ink);border-radius:999px;padding:3px 11px}' +
    '.cherche .nb{flex:none;font-size:13px;font-weight:700;color:var(--muted);white-space:nowrap}' +
    '.rien{border:3px dashed #9B87D6;border-radius:18px;padding:18px;color:#E9E2FF;font-weight:700;text-align:center}' +
    '.kit mark{background:#FFD60A;color:inherit;border-radius:4px;padding:0 2px}';

  // Minuscules, sans accents ni ponctuation superflue.
  function simple(t) {
    return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[’'`]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function init() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var paginations = [];

    var listes = document.querySelectorAll('main section .list');
    Array.prototype.forEach.call(listes, function (liste) {
      var kits = Array.prototype.filter.call(liste.children, function (el) {
        return el.classList.contains('kit');
      });
      var attente = liste.querySelector(':scope > .soon, :scope > .bientot');

      // Plus récents en premier (les générateurs les rangent du plus ancien au plus récent).
      kits.reverse().forEach(function (k) { liste.appendChild(k); });
      if (attente) liste.insertBefore(attente, liste.firstChild);

      var p = { liste: liste, kits: kits, attente: attente, section: liste.closest('section'),
                visibles: PAR_PAGE, bouton: null };
      paginations.push(p);

      if (kits.length <= PAR_PAGE) return;

      kits.forEach(function (k, i) { if (i >= p.visibles) k.classList.add('cache'); });

      var bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'plus';
      liste.appendChild(bouton);
      p.bouton = bouton;

      function majTexte() {
        var reste = kits.length - p.visibles;
        bouton.innerHTML = 'VOIR PLUS DE KITS <small>encore ' + reste + '</small>';
        bouton.setAttribute('aria-label', 'Afficher ' + Math.min(reste, PAR_PAGE) +
          ' kits de plus (' + reste + ' restants)');
      }
      majTexte();

      bouton.addEventListener('click', function () {
        var fin = Math.min(p.visibles + PAR_PAGE, kits.length);
        for (var i = p.visibles; i < fin; i++) {
          kits[i].classList.remove('cache');
          kits[i].classList.add('arrive');
        }
        if (kits[p.visibles]) kits[p.visibles].focus({ preventScroll: true });
        p.visibles = fin;
        if (p.visibles >= kits.length) bouton.hidden = true; else majTexte();
      });
    });

    initRecherche(paginations);
  }

  function initRecherche(paginations) {
    var nav = document.querySelector('nav.fmts');
    if (!nav || !paginations.length) return;

    // Texte cherchable de chaque carte (nom, accroche, numéro, outils, date, dossier).
    var total = 0;
    paginations.forEach(function (p) {
      p.kits.forEach(function (k) {
        var no = (k.querySelector('.no') || {}).textContent || '';
        var num = (no.match(/\d+/) || [''])[0];
        var extra = num ? ' ' + num + ' n' + num + ' no' + num +
          (k.classList.contains('kit-decode') ? ' d' + num + ' d' + ('0' + num).slice(-2) : '') : '';
        k._texte = simple(k.textContent + ' ' + (k.getAttribute('href') || '').replace(/[\/\-.]/g, ' ') + extra);
        k._titre = k.querySelector('h3');
        k._titreOrig = k._titre ? k._titre.textContent : '';
        total++;
      });
    });

    var barre = document.createElement('div');
    barre.className = 'sticker cherche';
    barre.setAttribute('role', 'search');
    barre.innerHTML =
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="27" cy="27" r="17" fill="#fff" stroke="#111" stroke-width="7"/>' +
      '<path d="M40 40 L56 56" stroke="#111" stroke-width="9" stroke-linecap="round"/></svg>' +
      '<input type="search" placeholder="Cherche un kit : docker, photos, IA, n°62…" ' +
      'aria-label="Rechercher un kit" autocomplete="off" spellcheck="false" enterkeyhint="search">' +
      '<span class="nb" aria-live="polite"></span>' +
      '<button type="button" class="efface" hidden aria-label="Effacer la recherche">EFFACER</button>';
    nav.parentNode.insertBefore(barre, nav.nextSibling);

    var rien = document.createElement('div');
    rien.className = 'rien';
    rien.hidden = true;
    barre.parentNode.insertBefore(rien, nav.nextSibling.nextSibling);

    var champ = barre.querySelector('input');
    var nb = barre.querySelector('.nb');
    var efface = barre.querySelector('.efface');

    function surligne(k, mots) {
      if (!k._titre) return;
      var t = k._titreOrig;
      if (!mots.length) { k._titre.textContent = t; return; }
      // Repère dans le titre d'origine les passages qui correspondent (accents ignorés).
      var s = simple(t), marques = [];
      if (s.length !== t.length) { k._titre.textContent = t; return; }
      mots.forEach(function (m) {
        var i = s.indexOf(m);
        if (i >= 0) marques.push([i, i + m.length]);
      });
      if (!marques.length) { k._titre.textContent = t; return; }
      marques.sort(function (a, b) { return a[0] - b[0]; });
      k._titre.textContent = '';
      var pos = 0;
      marques.forEach(function (r) {
        if (r[0] < pos) return;
        k._titre.appendChild(document.createTextNode(t.slice(pos, r[0])));
        var mk = document.createElement('mark');
        mk.textContent = t.slice(r[0], r[1]);
        k._titre.appendChild(mk);
        pos = r[1];
      });
      k._titre.appendChild(document.createTextNode(t.slice(pos)));
    }

    function applique() {
      var q = simple(champ.value);
      var mots = q ? q.split(' ').filter(Boolean) : [];
      efface.hidden = !q;

      if (!mots.length) {
        // Retour à l'affichage normal (pagination conservée).
        paginations.forEach(function (p) {
          p.kits.forEach(function (k, i) {
            k.hidden = false;
            k.classList.toggle('cache', i >= p.visibles);
            surligne(k, []);
          });
          if (p.attente) p.attente.hidden = false;
          if (p.bouton) p.bouton.hidden = p.visibles >= p.kits.length;
          if (p.section) p.section.style.display = '';
        });
        nb.textContent = '';
        rien.hidden = true;
        return;
      }

      var trouves = 0;
      paginations.forEach(function (p) {
        var ici = 0;
        p.kits.forEach(function (k) {
          var ok = mots.every(function (m) { return k._texte.indexOf(m) >= 0; });
          k.hidden = !ok;
          k.classList.remove('cache');
          surligne(k, ok ? mots : []);
          if (ok) ici++;
        });
        trouves += ici;
        if (p.attente) p.attente.hidden = true;
        if (p.bouton) p.bouton.hidden = true;
        if (p.section) p.section.style.display = ici ? '' : 'none';
      });

      nb.textContent = trouves + (trouves > 1 ? ' kits' : ' kit');
      rien.hidden = trouves > 0;
      if (!trouves) {
        rien.textContent = 'Aucun kit pour « ' + champ.value.trim() +
          ' ». Essaie un autre mot (ex. : vidéo, sécurité, Claude) ou propose ce sujet en commentaire !';
      }
    }

    var minuterie;
    champ.addEventListener('input', function () {
      clearTimeout(minuterie);
      minuterie = setTimeout(function () { applique(); majUrl(); }, 80);
    });
    champ.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { champ.value = ''; applique(); majUrl(); }
      if (e.key === 'Enter') champ.blur();
    });
    efface.addEventListener('click', function () {
      champ.value = ''; applique(); majUrl(); champ.focus();
    });

    // Touche « / » pour aller directement dans la recherche (ordinateur).
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== champ &&
          !/^(input|textarea|select)$/i.test((document.activeElement || {}).tagName || '')) {
        e.preventDefault();
        champ.focus();
      }
    });

    // Recherche dans l'adresse : ?q=docker
    function majUrl() {
      if (!window.history || !history.replaceState) return;
      var u = new URL(location.href);
      if (champ.value.trim()) u.searchParams.set('q', champ.value.trim());
      else u.searchParams.delete('q');
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    }
    try {
      var q0 = new URL(location.href).searchParams.get('q');
      if (q0) { champ.value = q0; applique(); }
    } catch (e) { /* vieux navigateur : pas de recherche par l'adresse */ }

    champ.placeholder = 'Cherche parmi ' + total + ' kits : docker, photos, IA, n°62…';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
