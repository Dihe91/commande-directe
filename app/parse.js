/* Transforme le texte d'une carte copiée (Deliveroo, Uber Eats…) en catégories et plats.
   Principe : chaque ligne de prix ("12,90 €") termine un plat. Les lignes juste avant
   sont le nom du plat et éventuellement sa description ; celles d'avant sont un titre
   de catégorie et éventuellement une note. Le résultat est à relire dans l'outil d'import. */
(function (global) {
  const PRICE = /^(\d{1,3}(?:[.,]\d{1,2})?)\s*€$/;
  const NOISE = /^(populaire|·\s*populaire|nouveau|épuisé|indisponible|\+|ajouter)$/i;
  const SKIP_SECTIONS = /^(populaires?|les plus commandés|recommandés?|offres?)$/i;

  const isPrice = l => PRICE.test(l.replace(/\s+/g, ' ').trim());
  const toPrice = l => parseFloat(l.match(PRICE)[1].replace(',', '.'));
  // Une description est longue, contient une virgule ou commence par une minuscule ou un chiffre
  const looksDesc = l => l.length > 34 || /,/.test(l) || /^[a-zà-ÿ0-9]/.test(l) || /\d+\s?(g|kg|pi[eè]ces?|pcs)\b/i.test(l);
  // Un titre de catégorie est un mot de carte connu, ou un court pluriel sans chiffre
  const HEAD = /^(menus?|formules?|tacos|sandwich(e)?s|assiettes?|burgers?|paninis?|salades?|desserts?|boissons?|softs?|entr[ée]es?|plats?|pizzas?|couscous|grillades?|wraps?|bowls?|sushis?|makis?|accompagnements?|sauces?|enfants?|kebabs?|frites|snacks?|petit[- ]d[ée]jeuner|boissons chaudes)\b/i;
  const looksHeading = l => HEAD.test(l) || (/s$/i.test(l) && l.split(' ').length <= 3 && !/\d/.test(l));

  function parseMenu(text) {
    const lines = String(text).split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim())
      .filter(l => l && !NOISE.test(l) && !/^·$/.test(l));
    const cats = [];
    let cur = null, buf = [], skipping = false;

    const newCat = (nom, note) => {
      skipping = SKIP_SECTIONS.test(nom);
      cur = { nom, note: note || '', plats: [] };
      if (!skipping) cats.push(cur);
    };

    for (const l of lines) {
      // Carte tapée à la main : "Couscous agneau 23,50 €" sur une seule ligne
      const inline = !isPrice(l) && l.match(/^(.+?)[\s.…:–-]+(\d{1,3}(?:[.,]\d{1,2})?)\s*€$/);
      if (inline) {
        if (buf.length) newCat(buf[0], buf[1]);
        buf = [];
        if (!cur) newCat('Carte');
        if (!skipping) cur.plats.push({ nom: inline[1].trim(), prix: parseFloat(inline[2].replace(',', '.')) });
        continue;
      }
      if (!isPrice(l)) { buf.push(l); continue; }
      const prix = toPrice(l);
      let nom, desc = '';
      const sk = buf.findIndex(x => SKIP_SECTIONS.test(x));
      if (sk >= 0) { newCat(buf[sk]); buf = buf.slice(sk + 1); }
      const n = buf.length;
      if (n === 0) { buf = []; continue; }
      if (n === 1) { nom = buf[0]; }
      else if (n === 2) {
        if (!looksDesc(buf[1]) && looksHeading(buf[0])) { newCat(buf[0]); nom = buf[1]; }
        else { nom = buf[0]; desc = buf[1]; }
      } else if (n === 3) {
        if (looksDesc(buf[2])) { newCat(buf[0]); nom = buf[1]; desc = buf[2]; }
        else { newCat(buf[0], buf[1]); nom = buf[2]; }
      } else {
        // 4 lignes ou plus : on garde les 4 dernières (titre, note, nom, description)
        const b = buf.slice(-4);
        if (looksDesc(b[3])) { newCat(b[0], b[1]); nom = b[2]; desc = b[3]; }
        else { newCat(b[1], b[2]); nom = b[3]; }
      }
      buf = [];
      if (!cur) newCat('Carte');
      if (skipping) continue;
      if (!cur.plats.some(p => p.nom === nom && p.prix === prix)) {
        const p = { nom, prix };
        if (desc) p.desc = desc;
        cur.plats.push(p);
      }
    }
    return cats.filter(c => c.plats.length);
  }

  function slugify(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'restaurant';
  }

  // Devine le nom du restaurant dans le texte copié ("À propos de OUKLA 91")
  function guessName(text) {
    const m = String(text).match(/^\s*(?:À|A) propos de (.+)$/mi);
    return m ? m[1].trim() : '';
  }

  const api = { parseMenu, slugify, guessName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.CDParse = api;
})(this);
