/* Commande Directe : affiche la carte d'un restaurant à partir de restaurants/<id>.json
   et envoie la commande sur le WhatsApp du restaurant. Aucun serveur n'est nécessaire. */
(function () {
  const script = document.currentScript;
  const id = script.dataset.resto;
  const root = new URL('../', script.src);
  const app = document.getElementById('app');

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const eur = n => Number(n).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  const pad = n => String(n).padStart(2, '0');

  // Deux sources possibles : un fichier restaurants/<id>.json, ou la carte rangée dans l'adresse (#d=...)
  // Trois sources : un fichier restaurants/<id>.json, la base Supabase (site/?r=<adresse>),
  // ou la carte rangée dans le lien (#d=...)
  const packed = (location.hash.match(/[#&]d=([A-Za-z0-9_-]+)/) || [])[1];
  const slug = (new URLSearchParams(location.search).get('r') || '').toLowerCase();
  const cfg = window.CD_CONFIG || {};
  const fromDb = s => fetch(cfg.supabaseUrl + '/rest/v1/sites?select=data&active=eq.true&slug=eq.' + encodeURIComponent(s), {
    headers: { apikey: cfg.supabaseAnonKey, Authorization: 'Bearer ' + cfg.supabaseAnonKey }
  }).then(r => r.json()).then(rows => { if (!Array.isArray(rows) || !rows[0]) throw new Error('absent'); return { ...rows[0].data, id: s }; });
  const load = id
    ? fetch(new URL('restaurants/' + id + '.json', root)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    : slug && cfg.supabaseUrl ? fromDb(slug)
    : packed && window.CDCodec ? CDCodec.decode(packed) : Promise.reject(new Error('vide'));
  load.then(start).catch(() => {
    app.innerHTML = '<div class="loading"><p>' + (slug ? 'Ce restaurant n\'est pas en ligne pour le moment.' : 'Ce lien ne contient pas de carte valide.') + '</p><p><a class="btn acc" href="' + new URL('creer/', root) + '">Créer le site de mon restaurant</a></p></div>';
  });
  // Les liens internes (#carte…) font défiler la page sans toucher à l'adresse, qui contient la carte
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const el = document.getElementById(a.getAttribute('href').slice(1));
    if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }); }
  });

  function start(R) {
    document.title = R.nom + ' · ' + R.ville;
    document.documentElement.style.setProperty('--c1', R.couleurs?.principale || '#b8432b');
    document.documentElement.style.setProperty('--c2', R.couleurs?.accent || '#f0a81c');

    // Liste à plat de tous les plats, avec un identifiant stable "catégorie-plat"
    const items = [];
    R.categories.forEach((c, ci) => c.plats.forEach((p, pi) => items.push({ ...p, id: ci + '-' + pi, cat: c.nom, img: p.photo || c.photo || '' })));
    const byId = Object.fromEntries(items.map(x => [x.id, x]));
    const st = { cat: 'Tout', q: '', cart: {} };
    try { st.cart = JSON.parse(localStorage.getItem('cd-cart-' + (R.id || id))) || {}; } catch (e) { st.cart = {}; }
    const save = () => { try { localStorage.setItem('cd-cart-' + (R.id || id), JSON.stringify(st.cart)); } catch (e) {} };

    const pop = items.filter(x => x.populaire).slice(0, 4);
    const ill = R.photosIllustration ? '<p class="small">Photos d\'illustration, non contractuelles.</p>' : '';

    app.innerHTML = `
${R.demo ? '<div class="demo">Démonstration : la commande n\'est pas encore reliée au restaurant.</div>' : ''}
<header class="top"><div class="wrap">
  <a class="logo" href="#haut">${esc(R.nom)}</a>
  <nav><a href="#carte">La carte</a><a href="#infos">Infos pratiques</a><a href="#carte">Commander</a></nav>
</div></header>
<section id="haut" class="band hero"><div class="wrap">
  <div>
    <div class="tags">${(R.tags || []).map(t => `<span>${esc(t)}</span>`).join('')}</div>
    <h1>${esc(R.titre || R.nom)}</h1>
    ${R.intro ? `<p>${esc(R.intro)}</p>` : ''}
    <div class="cta"><a class="btn acc" href="#carte">Commander à emporter</a>${R.livraison ? `<a class="btn ghost" href="${esc(R.livraison)}">Se faire livrer</a>` : ''}</div>
    ${R.note ? `<div class="score"><b>${String(R.note.valeur).replace('.', ',')}</b><span>sur 5 · ${esc(R.note.avis)} avis${R.note.source ? ' sur ' + esc(R.note.source) : ''}</span></div>` : ''}
  </div>
  ${R.photo ? `<figure class="hfig"><img src="${esc(R.photo)}" alt="">${R.photosIllustration ? '<figcaption>Photo d\'illustration</figcaption>' : ''}</figure>` : ''}
</div></section>
${pop.length ? `<section class="band"><div class="wrap"><h2>Les plus commandés</h2>${ill}<div class="picks">${pop.map(p => `
  <div class="pick">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : ''}<div class="in"><h3>${esc(p.nom)}</h3>${p.desc ? `<span class="small">${esc(p.desc)}</span>` : ''}
  <div class="row"><span class="price">${eur(p.prix)}</span><button class="add" data-add="${p.id}" aria-label="Ajouter ${esc(p.nom)}">+</button></div></div></div>`).join('')}</div></div></section>` : ''}
<section id="carte" class="band"><div class="wrap">
  <h2>La carte</h2>
  <div class="carte">
    <div><div class="tools"><input id="q" type="search" placeholder="Chercher un plat…" aria-label="Chercher un plat"><div class="cats" id="cats"></div></div><div id="menu"></div></div>
    <aside class="cart" id="cart" aria-live="polite"></aside>
  </div>
</div></section>
<section id="infos" class="band"><div class="wrap">
  <h2>Infos pratiques</h2>
  <div class="infos">
    <div class="info"><h3>Adresse</h3><p>${R.adresse ? esc(R.adresse) : '<span class="blank">À compléter</span>'}<br>${esc(R.ville)}</p></div>
    <div class="info"><h3>Horaires</h3><p>${R.horaires ? esc(R.horaires) : '<span class="blank">À compléter</span>'}</p></div>
    <div class="info"><h3>Téléphone</h3><p>${R.telephone ? `<a href="tel:${esc(R.telephone.replace(/\s/g, ''))}">${esc(R.telephone)}</a>` : '<span class="blank">À compléter</span>'}</p></div>
  </div>
</div></section>
<footer class="band"><div class="wrap"><div><b>${esc(R.nom)}</b><br>${esc(R.ville)}</div><div class="small" style="color:inherit">Commande en direct, sans commission</div></div></footer>
<div class="mobbar" id="mobbar"></div>
<div class="modal" id="modal" hidden><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="mt" id="sheet"></div></div>`;

    const $ = s => document.getElementById(s);

    function renderCats() {
      $('cats').innerHTML = ['Tout', ...R.categories.map(c => c.nom)].map(c => `<button class="cat" data-c="${esc(c)}" aria-pressed="${st.cat === c}">${esc(c)}</button>`).join('');
    }
    function renderMenu() {
      const q = st.q.trim().toLowerCase();
      const html = R.categories.map((c, ci) => {
        if (st.cat !== 'Tout' && c.nom !== st.cat) return '';
        const rows = items.filter(x => x.cat === c.nom && x.id.startsWith(ci + '-') && (!q || (x.nom + ' ' + (x.desc || '') + ' ' + c.nom).toLowerCase().includes(q)));
        if (!rows.length) return '';
        return `<div class="sec"><h3>${esc(c.nom)}</h3>${c.note ? `<div class="note">${esc(c.note)}</div>` : ''}${rows.map(x => `
          <div class="item${x.img ? '' : ' nophoto'}">${x.img ? `<img class="th" src="${esc(x.img)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : ''}
          <div><b>${esc(x.nom)}</b>${x.desc ? `<small>${esc(x.desc)}</small>` : ''}</div><span class="pr">${eur(x.prix)}</span>
          <button class="add" data-add="${x.id}" aria-label="Ajouter ${esc(x.nom)}">+</button></div>`).join('')}</div>`;
      }).join('');
      $('menu').innerHTML = html || '<p class="sec">Aucun plat ne correspond à votre recherche.</p>';
    }
    const lines = () => Object.entries(st.cart).filter(([k, q]) => q > 0 && byId[k]);
    const total = () => lines().reduce((t, [k, q]) => t + byId[k].prix * q, 0);
    const count = () => lines().reduce((t, [, q]) => t + q, 0);

    function renderCart() {
      const L = lines(), n = count();
      $('cart').innerHTML = `<h3>Votre commande</h3>` + (L.length ? L.map(([k, q]) => `<div class="line"><span>${esc(byId[k].nom)}</span><span class="qty"><button data-dec="${k}" aria-label="Retirer">−</button>${q}<button data-add="${k}" aria-label="Ajouter">+</button></span><b>${eur(byId[k].prix * q)}</b></div>`).join('') : '<p class="small">Ajoutez des plats avec le bouton +.</p>') +
        `<div class="tot"><span>Total</span><b>${eur(total())}</b></div><button class="btn acc" data-checkout style="width:100%" ${n ? '' : 'disabled'}>Commander à emporter</button><p class="small" style="margin-top:10px">Paiement au retrait, sur place.</p>`;
      $('mobbar').innerHTML = n ? `<span>${n} article${n > 1 ? 's' : ''} · <b>${eur(total())}</b></span><button class="btn acc" data-checkout style="min-height:40px">Commander</button>` : '';
      save();
    }

    // Créneaux de retrait : toutes les 15 min, à partir de maintenant + 20 min, sur 3 heures
    function slots() {
      const d = new Date(); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 20);
      d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15);
      const out = [];
      for (let i = 0; i < 12; i++) { out.push(pad(d.getHours()) + ':' + pad(d.getMinutes())); d.setMinutes(d.getMinutes() + 15); }
      return out;
    }
    function orderText(f) {
      const num = Math.random().toString(36).slice(2, 6).toUpperCase();
      return `Nouvelle commande #${num} (à emporter)\n\n` +
        lines().map(([k, q]) => `${q} × ${byId[k].nom} : ${eur(byId[k].prix * q)}`).join('\n') +
        `\n\nTotal : ${eur(total())}\nNom : ${f.nom}\nTéléphone : ${f.tel}\nRetrait : ${f.heure}` + (f.rem ? `\nRemarque : ${f.rem}` : '') + `\n\nPaiement au retrait.`;
    }
    function openCheckout() {
      if (!count()) return;
      $('sheet').innerHTML = `<h2 id="mt">Finaliser la commande</h2>
        <p class="small">${count()} article${count() > 1 ? 's' : ''} · total ${eur(total())}, payé au retrait.</p>
        <form id="f">
          <div class="field"><label for="f-nom">Votre prénom</label><input id="f-nom" required autocomplete="given-name"></div>
          <div class="field"><label for="f-tel">Votre téléphone</label><input id="f-tel" type="tel" required autocomplete="tel"></div>
          <div class="field"><label for="f-heure">Heure de retrait</label><select id="f-heure">${slots().map(s => `<option>${s}</option>`).join('')}</select></div>
          <div class="field"><label for="f-rem">Remarque (sauce, sans oignon…)</label><textarea id="f-rem" rows="2"></textarea></div>
          <div class="actions"><button type="button" class="btn ghost" data-close>Retour</button><button class="btn wa" type="submit">Envoyer sur WhatsApp</button></div>
        </form>`;
      $('modal').hidden = false; $('f-nom').focus();
      $('f').addEventListener('submit', e => {
        e.preventDefault();
        const f = { nom: $('f-nom').value.trim(), tel: $('f-tel').value.trim(), heure: $('f-heure').value, rem: $('f-rem').value.trim() };
        const msg = orderText(f);
        const num = (R.whatsapp || '').replace(/\D/g, '');
        if (num) {
          window.location.href = 'https://wa.me/' + num + '?text=' + encodeURIComponent(msg);
          st.cart = {}; renderCart(); $('modal').hidden = true;
        } else {
          $('sheet').innerHTML = `<h2 id="mt">Aperçu de la commande</h2><p class="small">Démonstration : le numéro WhatsApp du restaurant n'est pas encore configuré. Voici le message qu'il recevra :</p><div class="msg">${esc(msg)}</div><div class="actions"><button class="btn ghost" data-close>Fermer</button><button class="btn acc" data-reset>Nouvelle commande</button></div>`;
        }
      });
    }

    document.addEventListener('click', e => {
      const t = e.target;
      const c = t.closest('[data-c]'); if (c) { st.cat = c.dataset.c; renderCats(); renderMenu(); return; }
      const a = t.closest('[data-add]'); if (a) { const k = a.dataset.add; st.cart[k] = (st.cart[k] || 0) + 1; renderCart(); return; }
      const d = t.closest('[data-dec]'); if (d) { const k = d.dataset.dec; st.cart[k] = Math.max(0, (st.cart[k] || 0) - 1); renderCart(); return; }
      if (t.closest('[data-checkout]')) { openCheckout(); return; }
      if (t.closest('[data-reset]')) { st.cart = {}; renderCart(); $('modal').hidden = true; return; }
      if (t.closest('[data-close]') || t.id === 'modal') { $('modal').hidden = true; }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') $('modal').hidden = true; });
    $('q').addEventListener('input', e => { st.q = e.target.value; if (st.q) { st.cat = 'Tout'; renderCats(); } renderMenu(); });
    renderCats(); renderMenu(); renderCart();
  }
})();
