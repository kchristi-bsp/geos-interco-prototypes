/* Shared preview modal (Sales Invoice + mirror Purchase Bill / Journal) and toast */
(function () {
  const G = window.GEOS;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  function toast(msg) {
    const t = document.createElement("div");
    t.className = "toast"; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 3200);
  }

  function docTable(d, kind) {
    const isBill = kind === "bill";
    return `<div class="doc">
      <h4><span>${isBill ? "Facture d'achat (Bill)" : "Facture de vente"} — org <span class="co-${d[isBill ? "buyer" : "seller"]}">${d[isBill ? "buyer" : "seller"]}</span></span>
      <span>${isBill ? "Fournisseur" : "Client"} : ${esc(isBill ? d.vendor : d.customer)}</span></h4>
      <table><thead><tr><th>Balise Bureau</th><th>Balise Secteur</th><th>Compte</th><th>Lignes</th><th class="money">Montant</th></tr></thead>
      <tbody>${d.groups.map((g) => `<tr><td>${esc(g.office)}</td><td>${esc(g.sector)}</td><td>${esc(g.account)}</td><td>${g.count}</td><td class="money">${G.money(g.amount)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td colspan="4">Total avant taxes</td><td class="money">${G.money(d.total)}</td></tr></tfoot></table></div>`;
  }

  function openPreview(rows, onDone) {
    const docs = G.buildDocs(rows);
    const rc = G.buildReclass(rows);
    if (!docs.length && !rc.entries.length) { toast("Aucune ligne facturable sélectionnée"); return; }
    const bg = document.createElement("div");
    bg.className = "modal-bg";
    bg.innerHTML = `<div class="modal" role="dialog" aria-modal="true">
      <header><h3>Aperçu avant envoi à Zoho Books</h3><button class="btn ghost" data-x>✕</button></header>
      <div class="body">
        ${docs.map((d) => `<h3 style="margin:4px 0 10px">Direction <span class="co-${d.seller}">${d.seller}</span> → <span class="co-${d.buyer}">${d.buyer}</span> · ${d.ids.length} lignes</h3>${docTable(d, "inv")}${docTable(d, "bill")}`).join("")}
        ${rc.entries.length ? `<h3 style="margin:4px 0 10px">Écriture de journal — reclassement inter-bureaux (QC-LV)</h3>
          <div class="doc"><table><thead><tr><th>Compte</th><th>Débit (bureau projet)</th><th>Crédit (bureau employé)</th><th class="money">Montant</th></tr></thead>
          <tbody>${rc.entries.map((e) => `<tr><td>${esc(e.account)}</td><td>${esc(e.to)}</td><td>${esc(e.from)}</td><td class="money">${G.money(e.amount)}</td></tr>`).join("")}</tbody>
          <tfoot><tr><td colspan="3">Total</td><td class="money">${G.money(rc.total)}</td></tr></tfoot></table></div>` : ""}
        <p style="color:var(--muted);font-size:12px">Rien n'est créé avant « Confirmer ». Les lignes partageant un même compte restent séparées lorsque leurs balises Bureau + Secteur diffèrent.</p>
      </div>
      <footer><button class="btn" data-x>Annuler</button><button class="btn primary" data-ok>Confirmer et créer</button></footer></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    bg.querySelectorAll("[data-x]").forEach((b) => (b.onclick = close));
    bg.onclick = (e) => { if (e.target === bg) close(); };
    bg.querySelector("[data-ok]").onclick = () => {
      const res = docs.length ? G.invoice(docs.flatMap((d) => d.ids)) : [];
      const je = rc.entries.length ? G.postReclass(rc.entries.flatMap((e) => e.ids)) : null;
      close();
      toast(`${res.map((r) => r.number).join(", ")}${je ? (res.length ? " · " : "") + je : ""} créé(s) — lignes marquées « Facturé »`);
      onDone && onDone();
    };
  }

  const statusPill = (s) => `<span class="pill st-${s[0]}">${s}</span>`;
  const dirHtml = (r) => r.cat === "RECLASS" ? `<span class="co-QC-LV">${esc(r.empOffice)}→${esc(r.office)}</span>` : `<span class="co-${r.seller}">${r.seller}</span>→<span class="co-${r.buyer}">${r.buyer}</span>`;
  const anomalyText = (r) => r.anomalies.map((a) => G.ANOMALIES[a]).join(" · ");

  const debounce = (fn, ms = 180) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  // batch several triggers in the same tick into one DOM update (no frame wait)
  const frame = (fn) => { let q = false; return () => { if (q) return; q = true; queueMicrotask(() => { q = false; fn(); }); }; };

  /* GÉOS Creator chrome: grey app header + red menu bar, injected at the top of every page */
  function shell() {
    if (document.querySelector(".gshell")) return;
    const items = ["Entrées de temps", "Soumissions", "Gestion de projet", "À approuver / affecter", "Suivi des opérations", "Facturation interco", "Administration", "RH", "Paramètres"];
    const el = document.createElement("div");
    el.className = "gshell";
    el.innerHTML = `<div class="gs-top"><span class="gs-logo" aria-label="Groupe GÉOS"><small>GROUPE</small><span>G<i>É</i>OS</span></span><span class="gs-app">Gestion - Entreprise et projets</span>
      <span class="gs-user"><span>Nathalie · Comptabilité</span><span class="gs-av">GÉOS</span></span></div>
      <nav class="gs-nav" aria-label="Menu de l'application">${items.map((t) => `<span class="${t === "Facturation interco" ? "on" : ""}">${t}</span>`).join("")}</nav>`;
    document.body.prepend(el);
  }
  shell();

  window.GEOSUI = { esc, toast, openPreview, statusPill, dirHtml, anomalyText, debounce, frame };
})();
