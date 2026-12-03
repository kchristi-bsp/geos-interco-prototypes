/* Export dialog + column chooser, modelled on Zoho Creator's report Export.
 * Formats: Excel (.xlsx), CSV, TSV, PDF, JSON. Scope: all filtered records or the selection.
 * Columns: pick which fields go in the file (defaults to the columns visible in the list).
 */
(function () {
  const U = window.GEOSUI, G = window.GEOS;
  const esc = U.esc;
  const EYE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const EYE_OFF = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19c-6.4 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9M9.9 5.2A9.1 9.1 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`;
  const DL = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>`;

  const FORMATS = [
    { k: "xlsx", label: "Excel", ext: ".xlsx", hint: "Classeur avec feuilles Données + Sommaire" },
    { k: "csv",  label: "CSV",   ext: ".csv",  hint: "Valeurs séparées par des virgules" },
    { k: "tsv",  label: "TSV",   ext: ".tsv",  hint: "Valeurs séparées par des tabulations" },
    { k: "pdf",  label: "PDF",   ext: ".pdf",  hint: "Tableau paysage, prêt à imprimer" },
    { k: "json", label: "JSON",  ext: ".json", hint: "Pour intégration / API" },
  ];

  function loadScript(src) {
    return new Promise((ok, ko) => {
      if (document.querySelector(`script[src="${src}"]`)) return ok();
      const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = ko; document.head.appendChild(s);
    });
  }
  async function loadPdf() {
    if (!window.jspdf) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
    if (!window.jspdf.jsPDF.API.autoTable) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js");
  }
  function saveBlob(blob, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const plain = (c, r) => { const v = c.get(r); return v == null ? "" : v; };
  const delimited = (cols, rows, sep) => {
    const q = (v) => { const s = String(v); return /["\n\r,\t;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    return "﻿" + [cols.map((c) => q(c.label)).join(sep), ...rows.map((r) => cols.map((c) => q(plain(c, r))).join(sep))].join("\r\n");
  };

  async function run({ format, cols, rows, name, title }) {
    const stamp = new Date().toISOString().slice(0, 10);
    const fn = `${name}-${stamp}`;
    if (format === "csv") return saveBlob(new Blob([delimited(cols, rows, ",")], { type: "text/csv" }), fn + ".csv");
    if (format === "tsv") return saveBlob(new Blob([delimited(cols, rows, "\t")], { type: "text/tab-separated-values" }), fn + ".tsv");
    if (format === "json") return saveBlob(new Blob([JSON.stringify(rows.map((r) => Object.fromEntries(cols.map((c) => [c.label, plain(c, r)]))), null, 2)], { type: "application/json" }), fn + ".json");
    if (format === "xlsx") {
      await G.loadXlsx();
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.map((r) => Object.fromEntries(cols.map((c) => [c.label, plain(c, r)])))), "Données");
      const summary = [];
      G.buildDocs(rows).forEach((d) => d.groups.forEach((g) => summary.push({ Direction: d.direction, Bureau: g.office, Secteur: g.sector, Compte: g.account, Lignes: g.count, Montant: g.amount })));
      if (summary.length) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "Sommaire");
      return XLSX.writeFile(wb, fn + ".xlsx");
    }
    if (format === "pdf") {
      await loadPdf();
      const doc = new window.jspdf.jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
      doc.setFontSize(13); doc.text(title, 40, 36);
      doc.setFontSize(8); doc.setTextColor(110); doc.text(`${rows.length} enregistrements · exporté le ${stamp}`, 40, 50);
      doc.autoTable({
        startY: 60, head: [cols.map((c) => c.label)], body: rows.map((r) => cols.map((c) => String(plain(c, r)))),
        styles: { fontSize: 7.5, cellPadding: 3 }, headStyles: { fillColor: [18, 80, 122] }, alternateRowStyles: { fillColor: [246, 249, 252] },
        margin: { left: 40, right: 40 },
      });
      return doc.save(fn + ".pdf");
    }
  }

  /** Zoho-Creator-style export dialog. */
  function openExport({ columns, visible, rows, selectedIds, name, title }) {
    const selRows = rows.filter((r) => selectedIds.has(r.id));
    let format = "xlsx", scope = selRows.length ? "sel" : "all";
    const chosen = new Set(columns.filter((c) => visible.has(c.key)).map((c) => c.key));
    const bg = document.createElement("div");
    bg.className = "modal-bg";
    bg.innerHTML = `<div class="modal xp" role="dialog" aria-modal="true" aria-labelledby="xpt" style="width:min(640px,100%)">
      <header><h3 id="xpt">Exporter les enregistrements</h3><button class="btn ghost" data-x aria-label="Fermer">✕</button></header>
      <div class="body xp-body">
        <section><h5>Format</h5><div class="xp-formats">${FORMATS.map((f) => `<label class="xp-fmt"><input type="radio" name="xpf" value="${f.k}" ${f.k === format ? "checked" : ""}><span><b>${f.label}</b><small>${f.hint}</small></span></label>`).join("")}</div></section>
        <section><h5>Enregistrements</h5>
          <label class="xp-row"><input type="radio" name="xps" value="all" ${scope === "all" ? "checked" : ""}> Tous les enregistrements filtrés <b>(${rows.length})</b></label>
          <label class="xp-row ${selRows.length ? "" : "dis"}"><input type="radio" name="xps" value="sel" ${scope === "sel" ? "checked" : ""} ${selRows.length ? "" : "disabled"}> Enregistrements sélectionnés <b>(${selRows.length})</b></label></section>
        <section><h5 class="xp-colh"><span>Colonnes <small id="xpcnt"></small></span><span><button class="lnk" data-all>Tout</button> · <button class="lnk" data-none>Aucune</button></span></h5>
          <div class="xp-cols">${columns.map((c) => `<label class="xp-row"><input type="checkbox" value="${c.key}" ${chosen.has(c.key) ? "checked" : ""}> ${esc(c.label)}</label>`).join("")}</div></section>
      </div>
      <footer><button class="btn" data-x>Annuler</button><button class="btn primary" data-go>${DL} Exporter</button></footer></div>`;
    document.body.appendChild(bg);
    const close = () => bg.remove();
    const cnt = () => { bg.querySelector("#xpcnt").textContent = `${chosen.size} / ${columns.length}`; bg.querySelector("[data-go]").disabled = !chosen.size; };
    cnt();
    bg.addEventListener("click", (e) => {
      if (e.target === bg || e.target.closest("[data-x]")) return close();
      if (e.target.closest("[data-all]")) { columns.forEach((c) => chosen.add(c.key)); bg.querySelectorAll(".xp-cols input").forEach((i) => (i.checked = true)); cnt(); }
      if (e.target.closest("[data-none]")) { chosen.clear(); bg.querySelectorAll(".xp-cols input").forEach((i) => (i.checked = false)); cnt(); }
    });
    bg.addEventListener("change", (e) => {
      const t = e.target;
      if (t.name === "xpf") format = t.value;
      else if (t.name === "xps") scope = t.value;
      else if (t.type === "checkbox") { t.checked ? chosen.add(t.value) : chosen.delete(t.value); cnt(); }
    });
    bg.querySelector("[data-go]").onclick = async (e) => {
      const btn = e.currentTarget; btn.disabled = true; btn.textContent = "Export en cours…";
      try {
        await run({ format, cols: columns.filter((c) => chosen.has(c.key)), rows: scope === "sel" ? selRows : rows, name, title });
        close(); U.toast(`Export ${FORMATS.find((f) => f.k === format).label} prêt`);
      } catch (err) { btn.disabled = false; btn.innerHTML = `${DL} Exporter`; U.toast("Export impossible — vérifiez la connexion internet"); }
    };
  }

  /** Eye-icon column chooser dropdown (show / hide list columns). */
  function columnMenu(anchor, columns, visible, onChange) {
    document.querySelectorAll(".colmenu").forEach((m) => m.remove());
    const m = document.createElement("div");
    m.className = "colmenu";
    const draw = () => {
      m.innerHTML = `<div class="cm-h"><b>Colonnes affichées</b><span>${visible.size}/${columns.length}</span></div>
        ${columns.map((c) => `<button class="cm-i ${visible.has(c.key) ? "on" : ""}" data-k="${c.key}" ${c.locked ? "disabled" : ""}>${visible.has(c.key) ? EYE : EYE_OFF}<span>${esc(c.label)}</span></button>`).join("")}
        <div class="cm-f"><button class="lnk" data-reset>Réinitialiser</button></div>`;
    };
    draw();
    const r = anchor.getBoundingClientRect();
    m.style.top = `${r.bottom + window.scrollY + 6}px`;
    m.style.left = `${Math.max(8, Math.min(r.left + window.scrollX, window.innerWidth - 248))}px`;
    document.body.appendChild(m);
    m.addEventListener("click", (e) => {
      e.stopPropagation();
      const b = e.target.closest("[data-k]");
      if (b) { const k = b.dataset.k; visible.has(k) ? visible.delete(k) : visible.add(k); draw(); onChange(); }
      if (e.target.closest("[data-reset]")) { visible.clear(); columns.filter((c) => c.def).forEach((c) => visible.add(c.key)); draw(); onChange(); }
    });
    setTimeout(() => document.addEventListener("click", function off(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener("click", off); } }), 0);
  }

  window.GEOSX = { openExport, columnMenu, EYE, DL };
})();
