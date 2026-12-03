/* Export dialog + column chooser, modelled on Zoho Creator's report Export.
 * Formats: Excel (.xlsx), CSV, TSV, PDF, JSON. Scope: all filtered records or the selection.
 * Columns: pick which fields go in the file (defaults to the columns visible in the list).
 */
(function () {
  const U = window.GEOSUI, G = window.GEOS;
  const esc = U.esc;
  const EYE = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const EYE_OFF = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19c-6.4 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9M9.9 5.2A9.1 9.1 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`;
  const COLS_ICON = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16M15 4v16"/></svg>`;
  const DL = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>`;

  const FORMATS = [
    { k: "xlsx", label: "Excel", ext: ".xls", hint: "Classeur avec feuilles Données + Sommaire" },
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

  /** Zoho-Creator-style export: a dropdown list of formats under the Export button, same window.
   *  Exports the columns shown in the list; the selected records if any, otherwise all filtered records. */
  function openExport({ anchor, columns, visible, rows, selectedIds, name, title }) {
    document.querySelectorAll(".xmenu, .colmenu").forEach((m) => m.remove());
    if (!anchor) return;
    const selRows = rows.filter((r) => selectedIds.has(r.id));
    const target = selRows.length ? selRows : rows;
    const cols = columns.filter((c) => visible.has(c.key));
    const m = document.createElement("div");
    m.className = "xmenu"; m.setAttribute("role", "menu");
    m.innerHTML = `<div class="xm-h">Exporter ${selRows.length ? `${selRows.length} sélectionné${selRows.length > 1 ? "s" : ""}` : `${rows.length} enregistrement${rows.length > 1 ? "s" : ""}`}</div>` +
      FORMATS.map((f) => `<button class="xm-i" role="menuitem" data-fmt="${f.k}"><span class="xm-ext xm-${f.k}">${f.ext.slice(1).toUpperCase()}</span>${f.label}</button>`).join("");
    const r = anchor.getBoundingClientRect();
    m.style.top = `${r.bottom + window.scrollY + 4}px`;
    m.style.left = `${Math.max(8, Math.min(r.right + window.scrollX - 180, window.innerWidth - 188))}px`;
    document.body.appendChild(m);
    anchor.setAttribute("aria-expanded", "true");
    const close = () => { m.remove(); anchor.setAttribute("aria-expanded", "false"); document.removeEventListener("click", off); document.removeEventListener("keydown", esc_); };
    const off = (ev) => { if (!m.contains(ev.target)) close(); };
    const esc_ = (ev) => { if (ev.key === "Escape") close(); };
    setTimeout(() => { document.addEventListener("click", off); document.addEventListener("keydown", esc_); }, 0);
    m.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-fmt]"); if (!b) return;
      const fmt = FORMATS.find((f) => f.k === b.dataset.fmt);
      b.classList.add("busy");
      try { await run({ format: fmt.k, cols, rows: target, name, title }); close(); U.toast(`Export ${fmt.label} prêt`); }
      catch (err) { b.classList.remove("busy"); U.toast("Export impossible — vérifiez la connexion internet"); }
    });
  }

  /** Eye-icon column chooser dropdown (show / hide list columns). */
  function columnMenu(anchor, columns, visible, onChange) {
    document.querySelectorAll(".colmenu").forEach((m) => m.remove());
    const m = document.createElement("div");
    m.className = "colmenu";
    const draw = () => {
      m.innerHTML = `<div class="cm-h"><b>Colonnes affichées</b><span>${visible.size}/${columns.length}</span></div>
        ${columns.map((c) => `<label class="cm-i ${c.locked ? "lk" : ""}"><input type="checkbox" data-k="${c.key}" ${visible.has(c.key) ? "checked" : ""} ${c.locked ? "disabled" : ""}><span>${esc(c.label)}</span></label>`).join("")}
        <div class="cm-f"><button class="lnk" data-reset>Réinitialiser</button></div>`;
    };
    draw();
    const r = anchor.getBoundingClientRect();
    m.style.top = `${r.bottom + window.scrollY + 6}px`;
    m.style.left = `${Math.max(8, Math.min(r.right + window.scrollX - 240, window.innerWidth - 248))}px`;
    document.body.appendChild(m);
    m.addEventListener("click", (e) => {
      e.stopPropagation();
      if (e.target.closest("[data-reset]")) { visible.clear(); columns.filter((c) => c.def).forEach((c) => visible.add(c.key)); draw(); onChange(); }
    });
    m.addEventListener("change", (e) => {
      const k = e.target.dataset.k; if (!k) return;
      e.target.checked ? visible.add(k) : visible.delete(k);
      m.querySelector(".cm-h span").textContent = `${visible.size}/${columns.length}`; onChange();
    });
    setTimeout(() => document.addEventListener("click", function off(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener("click", off); } }), 0);
  }

  /* ---------- shared column model (list + export) for every prototype ----------
   * cat: a category key, "RECLASS", "HIST" or "MIXED" (several categories in one list). */
  function columnsFor(cat) {
    const mixed = cat === "MIXED" || cat === "HIST";
    const hf = cat.startsWith("HF") || mixed;
    const sup = cat === "SUP_ADMIN";
    return [
      { key: "status", label: "Statut", def: true, locked: true, get: (r) => r.status, html: (r) => U.statusPill(r.status) },
      ...(mixed ? [{ key: "cat", label: "Catégorie", def: true, get: (r) => G.catLabel(r.cat), html: (r) => `<span class="cat ${r.cat}">${esc(G.catLabel(r.cat))}</span>` }] : []),
      { key: "date", label: "Date", def: true, get: (r) => r.date },
      { key: "employee", label: sup ? "Fournisseur" : mixed ? "Employé / fourn." : "Employé", def: true, get: (r) => r.supplier || r.employee },
      { key: "empOffice", label: sup ? "Bureau vendeur" : "Bureau employé", def: cat === "RECLASS" || mixed, get: (r) => r.empOffice },
      { key: "project", label: "Projet", def: true, get: (r) => r.project },
      { key: "projectName", label: "Nom du projet", def: false, get: (r) => r.projectName },
      { key: "office", label: "Bureau projet", def: true, get: (r) => r.office },
      { key: "sector", label: "Secteur", def: cat !== "RECLASS", get: (r) => r.sector || "—" },
      ...(hf ? [
        { key: "hours", label: "Heures", def: !mixed, num: true, get: (r) => r.hours ?? "" },
        { key: "wage", label: "Salaire horaire", def: !mixed, num: true, get: (r) => r.wage ?? "", html: (r) => (r.wage != null ? G.money(r.wage) : "") },
        { key: "markup", label: "Majoration", def: false, num: true, get: (r) => (r.hours != null ? G.settings.markup : "") },
      ] : []),
      ...(!cat.startsWith("HF") ? [{ key: "description", label: "Description", def: false, get: (r) => r.description || "" }] : []),
      ...(sup ? [{ key: "item", label: "Article Books", def: true, get: (r) => r.item }] : []),
      { key: "account", label: "Compte", def: !cat.startsWith("HF") && !sup, get: (r) => r.account },
      { key: "direction", label: "Direction", def: true, get: (r) => r.direction, html: (r) => U.dirHtml(r) },
      { key: "amount", label: "Montant", def: true, locked: true, num: true, get: (r) => r.amount, html: (r) => G.money(r.amount) },
      { key: "anomalies", label: "Anomalie", def: false, get: (r) => U.anomalyText(r) },
      { key: "invoiceNo", label: "N° facture", def: cat === "HIST", get: (r) => r.invoiceNo || "" },
    ];
  }
  const visStore = {};
  /** Visible-column set per page + list, remembered in this browser. */
  function visibleFor(scope, cat) {
    const k = `geos.cols.${scope}.${cat}`;
    if (!visStore[k]) {
      let saved = null; try { saved = JSON.parse(localStorage.getItem(k)); } catch (e) {}
      const keys = new Set(columnsFor(cat).map((c) => c.key));
      visStore[k] = new Set((saved || columnsFor(cat).filter((c) => c.def).map((c) => c.key)).filter((x) => keys.has(x)));
      visStore[k].save = () => { try { localStorage.setItem(k, JSON.stringify([...visStore[k]])); } catch (e) {} };
    }
    return visStore[k];
  }
  const shown = (cat, vis) => columnsFor(cat).filter((c) => vis.has(c.key));
  const headCells = (cols) => cols.map((c) => `<th class="${c.num ? "money" : ""}">${esc(c.label)}</th>`).join("") +
    `<th class="colpick"><button type="button" class="colbtn" data-colpick title="Choisir les colonnes" aria-label="Choisir les colonnes">${COLS_ICON}</button></th>`;
  const rowCells = (cols, r) => cols.map((c) => `<td class="${c.num ? "money" : ""}">${c.html ? c.html(r) : esc(c.get(r) ?? "")}</td>`).join("") + `<td class="colpick"></td>`;

  /** "N enregistrements · M sélectionnés" */
  const countText = (n) => `<b>${n}</b> enregistrement${n > 1 ? "s" : ""}`;
  /** Read-only markup badge, placed beside the companies line */
  const markupBadge = () => `<span class="ro" title="Définie dans Creator › Paramètres (Pourcentage_PSI). Non modifiable depuis le widget.">🔒 Majoration <b>× ${G.settings.markup.toFixed(2).replace(".", ",")}</b></span>`;
  const COMPANIES_LINE = "Québec (QC-LV : Québec, Montréal, Drummondville) ⇄ Saguenay (SAG)";

  window.GEOSX = { COLS_ICON, openExport, columnMenu, columnsFor, visibleFor, shown, headCells, rowCells, countText, markupBadge, COMPANIES_LINE, EYE, DL };
})();
