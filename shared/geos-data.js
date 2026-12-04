/* GEOS Interco — shared mock data + business rules for the 5 UI prototypes.
 * Mirrors docs/SPEC.md. In the real widget all of this comes from Deluge
 * custom APIs (interco.listLines / preview / invoice); here it is simulated.
 */
(function () {
  // ---- Companies & offices (R-COMPANY: DMV/MTL replaced by QC-LV) ----------
  const COMPANIES = {
    "QC-LV": { code: "QC-LV", name: "GÉOS Québec", books: "GEOS Québec inc.", orgId: "QC_ORG" },
    "SAG":   { code: "SAG",   name: "GÉOS Saguenay", books: "GEOS Saguenay inc.", orgId: "SAG_ORG" },
  };
  // Legacy company records still in Creator → effective company
  const REPLACED_WITH = { "DMV": "QC-LV", "MTL": "QC-LV", "QC-LV": "QC-LV", "SAG": "SAG" };
  const OFFICES = {
    "Québec":        { prefix: "Q", company: "QC-LV" },
    "Montréal":      { prefix: "M", company: "QC-LV" },
    "Drummondville": { prefix: "D", company: "QC-LV" },
    "Saguenay":      { prefix: "S", company: "SAG" },
  };
  const PREFIX_OFFICE = { Q: "Québec", M: "Montréal", D: "Drummondville", S: "Saguenay" };
  // Values of Project.Type_field from the .ds export
  const SECTORS = ["Environnement", "Géotechnique", "Milieu naturel", "Contrôle des matériaux", "Laboratoire", "Administration"];
  // One sector → one GL account (whatever the office); only tags differ
  const SECTOR_ACCOUNT = {
    "Environnement": "4110 Revenus interco - Environnement",
    "Géotechnique": "4120 Revenus interco - Géotechnique",
    "Milieu naturel": "4130 Revenus interco - Milieu naturel",
    "Contrôle des matériaux": "4140 Revenus interco - Contrôle mat.",
    "Laboratoire": "4150 Revenus interco - Laboratoire",
    "Administration": "4190 Revenus interco - Administration",
  };

  const CATS = [
    { key: "HF_PROJ",  label: "Honoraires (Projets)",   en: "Interco Honour Fees (Projects)", short: "HF-P", icon: "⏱", source: "Timelog" },
    { key: "EXP_PROJ", label: "Dépenses (Projets)",     en: "Interco Expenses (Projects)",    short: "EX-P", icon: "🧾", source: "Expense" },
    { key: "HF_ADMIN", label: "Honoraires (ADMIN)",     en: "Interco Honour Fees (Admin)",    short: "HF-A", icon: "⏱", source: "Timelog (ADMIN)" },
    { key: "EXP_ADMIN",label: "Dépenses (ADMIN)",       en: "Interco Expenses (Admin)",       short: "EX-A", icon: "🧾", source: "SF Dépenses" },
    { key: "SUP_ADMIN",label: "Fournisseurs (ADMIN)",   en: "Interco Suppliers (Admin)",      short: "SU-A", icon: "🏭", source: "SF_Depense_Interco" },
  ];

  const ANOMALIES = {
    E_NO_CONTACT: "Contact Books introuvable pour la compagnie",
    E_NO_ACCOUNT: "Compte non configuré pour ce secteur / cette dépense",
    E_NO_OFFICE:  "Bureau du projet ou de l'employé introuvable",
    E_NO_SECTOR:  "Secteur du projet manquant",
    E_NO_WAGE:    "Salaire horaire manquant",
    E_ZERO:       "Montant nul",
  };

  const settings = { markup: 1.75, startDate: "2026-01-01", officeTag: "Bureau", sectorTag: "Secteur d'affaires" };

  // ---- Deterministic mock generator -----------------------------------------
  let seed = 42;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const EMP = [
    { name: "Marie Tremblay", office: "Saguenay", wage: 42.5 },
    { name: "Jean Gagnon", office: "Québec", wage: 38.0 },
    { name: "Sophie Roy", office: "Montréal", wage: 45.25 },
    { name: "Luc Bouchard", office: "Drummondville", wage: 36.75 },
    { name: "Émilie Côté", office: "Saguenay", wage: 33.0 },
    { name: "Patrick Lavoie", office: "Québec", wage: 51.0 },
    { name: "Julie Pelletier", office: "Montréal", wage: 0 /* triggers E_NO_WAGE */ },
    { name: "Marc Girard", office: "Saguenay", wage: 47.8 },
  ];
  const PROJECTS = [
    { num: "Q-0639", name: "Réfection pont Dorchester", sector: "Géotechnique" },
    { num: "Q-0712", name: "Caractérisation site Lévis", sector: "Environnement" },
    { num: "M-0221", name: "Inventaire milieux humides", sector: "Milieu naturel" },
    { num: "D-0154", name: "Contrôle béton A-55", sector: "Contrôle des matériaux" },
    { num: "S-1043", name: "Forage Jonquière", sector: "Géotechnique" },
    { num: "S-1088", name: "Échantillonnage Chicoutimi", sector: "Laboratoire" },
    { num: "S-1102", name: "Évaluation env. phase II", sector: "Environnement" },
    { num: "Q-0801", name: "Étude faune Charlevoix", sector: "" /* E_NO_SECTOR */ },
  ];
  const ADMIN_PROJECTS = [
    { num: "ADMIN-Q", name: "Administration Québec", office: "Québec" },
    { num: "ADMIN-M", name: "Administration Montréal", office: "Montréal" },
    { num: "ADMIN-S", name: "Administration Saguenay", office: "Saguenay" },
    { num: "ADMIN-D", name: "Administration Drummondville", office: "Drummondville" },
  ];
  const EXP_ACCOUNTS = ["5210 Frais de déplacement", "5220 Repas et représentation", "5310 Fournitures de terrain", "5420 Location d'équipement"];
  const SUPPLIERS = [
    { name: "Hydro-Québec", item: "Électricité" },
    { name: "Bell Canada", item: "Télécommunications" },
    { name: "Groupe Bureautique", item: "Fournitures de bureau" },
    { name: "Location Hewitt", item: "Location d'équipement" },
  ];
  const DESCS = ["Kilométrage", "Hébergement", "Repas équipe terrain", "Matériel d'échantillonnage", "Location camion"];

  const officeOfProject = (num) => PREFIX_OFFICE[num[0]] || (ADMIN_PROJECTS.find((p) => p.num === num) || {}).office || "";
  const companyOf = (office) => (OFFICES[office] ? REPLACED_WITH[OFFICES[office].company] : "");

  function dateIn(i) {
    const m = 9 + (i % 3); // Sep–Nov 2026
    const d = 1 + Math.floor(rnd() * 27);
    return `2026-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  }

  const lines = [];
  let idc = 4567000001234500n; // IDs > MAX_SAFE_INTEGER → kept as strings
  const nextId = () => String((idc += 37n));

  function push(l) {
    l.id = nextId();
    l.seller = companyOf(l.sellerOffice);
    l.buyer = companyOf(l.buyerOffice);
    l.direction = l.seller && l.buyer ? `${l.seller}→${l.buyer}` : "";
    l.status = rnd() < 0.18 ? "Facturé" : "À facturer";
    l.invoiceNo = l.status === "Facturé" ? `INT-${l.seller}-${1000 + Math.floor(rnd() * 900)}` : "";
    lines.push(l);
  }

  for (let i = 0; i < 140; i++) {
    const cat = CATS[i % 5].key;
    const emp = pick(EMP);
    if (cat === "HF_PROJ" || cat === "EXP_PROJ") {
      // pick a project in the OTHER company most of the time
      const proj = pick(PROJECTS.filter((p) => companyOf(officeOfProject(p.num)) !== companyOf(emp.office)));
      const base = {
        cat, date: dateIn(i), employee: emp.name, empOffice: emp.office,
        project: proj.num, projectName: proj.name, office: officeOfProject(proj.num), sector: proj.sector,
        sellerOffice: emp.office, buyerOffice: officeOfProject(proj.num),
      };
      if (cat === "HF_PROJ") {
        const hours = Math.round((1 + rnd() * 8) * 4) / 4;
        push({ ...base, hours, wage: emp.wage, account: SECTOR_ACCOUNT[proj.sector] || "", description: `Honoraires ${proj.num}` });
      } else {
        push({ ...base, description: pick(DESCS), account: pick(EXP_ACCOUNTS), baseAmount: Math.round(rnd() * 90000) / 100 + 15 });
      }
    } else if (cat === "HF_ADMIN" || cat === "EXP_ADMIN") {
      const ap = pick(ADMIN_PROJECTS.filter((p) => companyOf(p.office) !== companyOf(emp.office)));
      const base = {
        cat, date: dateIn(i), employee: emp.name, empOffice: emp.office,
        project: ap.num, projectName: ap.name, office: ap.office, sector: "Administration",
        mandate: `Interco - ${ap.office}`, // Type_de_mandat.Bureau (fix #1: buyer = this office's company)
        sellerOffice: emp.office, buyerOffice: ap.office,
      };
      if (cat === "HF_ADMIN") {
        const hours = Math.round((1 + rnd() * 6) * 4) / 4;
        push({ ...base, hours, wage: emp.wage, account: SECTOR_ACCOUNT.Administration, description: "Honoraires ADMIN" });
      } else {
        push({ ...base, description: pick(DESCS), account: pick(EXP_ACCOUNTS), baseAmount: Math.round(rnd() * 60000) / 100 + 10 });
      }
    } else {
      const sup = pick(SUPPLIERS);
      const from = pick(ADMIN_PROJECTS);
      const to = pick(ADMIN_PROJECTS.filter((p) => companyOf(p.office) !== companyOf(from.office)));
      push({
        cat, date: dateIn(i), employee: "—", supplier: sup.name, item: sup.item, empOffice: from.office,
        project: from.num, projectName: from.name, office: to.office, sector: "Administration",
        account: `Achat - ${sup.item}`, description: `${sup.name} — ${sup.item}`,
        baseAmount: Math.round(rnd() * 250000) / 100 + 50,
        sellerOffice: from.office, buyerOffice: to.office,
      });
    }
  }
  // Same-company / different-office lines → reclass journal (case 5)
  for (let i = 0; i < 18; i++) {
    const emp = pick(EMP.filter((e) => e.office !== "Saguenay"));
    const proj = pick(PROJECTS.filter((p) => "QMD".includes(p.num[0]) && officeOfProject(p.num) !== emp.office && p.sector));
    if (!proj) continue;
    lines.push({
      id: nextId(), cat: "RECLASS", date: dateIn(i), employee: emp.name, empOffice: emp.office,
      project: proj.num, projectName: proj.name, office: officeOfProject(proj.num), sector: proj.sector,
      account: pick(EXP_ACCOUNTS), baseAmount: Math.round(rnd() * 80000) / 100 + 20,
      seller: "QC-LV", buyer: "QC-LV", direction: "QC-LV (reclass)", status: "À facturer",
    });
  }
  // Duplicated company record that caused "Vous avez sélectionné 2 organisations similaires"
  lines[3].legacyCompany = "MTL"; lines[11].legacyCompany = "DMV";

  // ---- Business rules --------------------------------------------------------
  const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

  function amountOf(l, s = settings) {
    if (l.hours != null) return round2(l.hours * (l.wage || 0) * s.markup); // Hourly Salary × Hours × markup
    return round2(l.baseAmount || 0);
  }
  function anomaliesOf(l, s = settings) {
    const a = [];
    if (!l.office || !l.empOffice) a.push("E_NO_OFFICE");
    if (l.cat.startsWith("HF") && !l.sector) a.push("E_NO_SECTOR");
    if (l.cat.startsWith("HF") && !l.wage) a.push("E_NO_WAGE");
    if (!l.account) a.push("E_NO_ACCOUNT");
    if (!a.includes("E_NO_WAGE") && amountOf(l, s) <= 0) a.push("E_ZERO");
    return a;
  }
  let version = 0, cache = null, cacheKey = "";
  function enrich(s = settings) {
    const key = version + "|" + s.markup;
    if (cache && key === cacheKey) return cache;
    cacheKey = key;
    return (cache = lines.map((l) => {
      const amount = amountOf(l, s);
      const anomalies = anomaliesOf(l, s);
      const status = l.status === "Facturé" ? "Facturé" : anomalies.length ? "Anomalie" : "À facturer";
      return { ...l, amount, anomalies, status };
    }));
  }

  function applyFilters(rows, f = {}) {
    return rows.filter((r) =>
      (!f.cat || f.cat === "ALL" || r.cat === f.cat) &&
      (!f.from || r.date >= f.from) && (!f.to || r.date <= f.to) &&
      (!f.company || f.company === "ALL" || r.seller === f.company || r.buyer === f.company) &&
      (!f.office || f.office === "ALL" || r.office === f.office) &&
      (!f.empOffice || f.empOffice === "ALL" || r.empOffice === f.empOffice) &&
      (!f.employee || r.employee === f.employee) &&
      (!f.status || f.status === "ALL" || r.status === f.status) &&
      (!f.direction || f.direction === "ALL" || r.direction === f.direction) &&
      (!f.q || (r.project + " " + r.employee + " " + (r.projectName || "") + " " + (r.supplier || "")).toLowerCase().includes(f.q.toLowerCase()))
    );
  }

  /** Group billable lines into one Sales Invoice + Purchase Bill per direction.
   *  Lines are grouped by unique (Office tag + Sector tag + account) — two groups
   *  can share the same GL account but stay separate because their tags differ. */
  function buildDocs(rows) {
    const byDir = {};
    rows.filter((r) => r.status === "À facturer" && r.cat !== "RECLASS").forEach((r) => {
      const d = (byDir[r.direction] = byDir[r.direction] || { direction: r.direction, seller: r.seller, buyer: r.buyer, groups: {}, ids: [], total: 0 });
      const key = `${r.office}|${r.sector}|${r.account}`;
      const g = (d.groups[key] = d.groups[key] || { office: r.office, sector: r.sector, account: r.account, amount: 0, count: 0, cats: new Set() });
      g.amount = round2(g.amount + r.amount); g.count++; g.cats.add(r.cat);
      d.ids.push(r.id); d.total = round2(d.total + r.amount);
    });
    return Object.values(byDir).map((d) => ({
      ...d,
      groups: Object.values(d.groups).sort((a, b) => (a.office + a.sector).localeCompare(b.office + b.sector)),
      sellerName: COMPANIES[d.seller].books, buyerName: COMPANIES[d.buyer].books,
      // fix: contact resolved by Books org ID of the EFFECTIVE company → no "2 organisations similaires"
      customer: COMPANIES[d.buyer].books, vendor: COMPANIES[d.seller].books,
    }));
  }

  /** Employee office ≠ project office (same company) → journal adjustment lines */
  function buildReclass(rows) {
    const groups = {};
    rows.filter((r) => r.cat === "RECLASS" && r.status === "À facturer").forEach((r) => {
      const key = `${r.empOffice}→${r.office}|${r.account}`;
      const g = (groups[key] = groups[key] || { from: r.empOffice, to: r.office, account: r.account, amount: 0, count: 0, ids: [] });
      g.amount = round2(g.amount + r.amount); g.count++; g.ids.push(r.id);
    });
    const entries = Object.values(groups);
    return { entries, total: round2(entries.reduce((s, e) => s + e.amount, 0)) };
  }

  /** Simulated interco.invoice: on success flag every source line as Invoiced (legacy bug: flag never set) */
  let invSeq = 2041;
  function invoice(ids) {
    const set = new Set(ids);
    const created = {};
    lines.forEach((l) => {
      if (!set.has(l.id)) return;
      const no = (created[l.direction] = created[l.direction] || `INT-${l.seller}-${invSeq++}`);
      l.status = "Facturé"; l.invoiceNo = no; l.invoiced = true;
    });
    version++;
    return Object.entries(created).map(([direction, number]) => ({ direction, number, bill: number }));
  }
  function postReclass(ids) {
    const set = new Set(ids); const no = `JE-QC-${invSeq++}`;
    lines.forEach((l) => { if (set.has(l.id)) { l.status = "Facturé"; l.invoiceNo = no; } });
    version++;
    return no;
  }

  const money = (n) => (n || 0).toLocaleString("fr-CA", { style: "currency", currency: "CAD" });
  const catLabel = (k) => (CATS.find((c) => c.key === k) || { label: "Reclassement" }).label;

  function totals(rows) {
    const t = { count: rows.length, toBill: 0, billed: 0, anomalies: 0, byDir: {}, byCat: {} };
    rows.forEach((r) => {
      if (r.status === "Anomalie") t.anomalies++;
      if (r.status === "Facturé") t.billed = round2(t.billed + r.amount);
      if (r.status === "À facturer") {
        t.toBill = round2(t.toBill + r.amount);
        t.byDir[r.direction] = round2((t.byDir[r.direction] || 0) + r.amount);
      }
      const c = (t.byCat[r.cat] = t.byCat[r.cat] || { count: 0, toBill: 0, anomalies: 0 });
      c.count++; if (r.status === "À facturer") c.toBill = round2(c.toBill + r.amount); if (r.status === "Anomalie") c.anomalies++;
    });
    return t;
  }

  /** Excel validation report: Détail + Sommaire + Documents sheets */
  let xlsxLoading = null;
  function loadXlsx() {
    if (window.XLSX) return Promise.resolve();
    return (xlsxLoading = xlsxLoading || new Promise((ok, ko) => {
      const sc = document.createElement("script");
      sc.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
      sc.onload = ok; sc.onerror = () => { xlsxLoading = null; ko(new Error("SheetJS")); };
      document.head.appendChild(sc);
    }));
  }
  // warm the Excel library in the background once the page is idle
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => loadXlsx().catch(() => {}));
  const note = (m) => (window.GEOSUI ? window.GEOSUI.toast(m) : console.warn(m));
  async function exportXlsx(rows, name = "interco-validation") {
    try { await loadXlsx(); } catch (e) { note("Impossible de charger la librairie Excel"); return; }
    const detail = rows.map((r) => ({
      ID: r.id, Catégorie: catLabel(r.cat), Date: r.date, Employé: r.employee, "Bureau employé": r.empOffice,
      Projet: r.project, "Bureau projet": r.office, Secteur: r.sector, Compte: r.account,
      Heures: r.hours ?? "", "Salaire horaire": r.wage ?? "", Majoration: r.hours != null ? settings.markup : "",
      Montant: r.amount, Vendeur: r.seller, Acheteur: r.buyer, Statut: r.status, Anomalies: r.anomalies.join(", "), Facture: r.invoiceNo || "",
    }));
    const summary = [];
    buildDocs(rows).forEach((d) => d.groups.forEach((g) => summary.push({ Direction: d.direction, Bureau: g.office, Secteur: g.sector, Compte: g.account, Lignes: g.count, Montant: g.amount })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(detail), "Détail");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "Sommaire");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(buildReclass(rows).entries.map((e) => ({ "Bureau employé (crédit)": e.from, "Bureau projet (débit)": e.to, Compte: e.account, Lignes: e.count, Montant: e.amount }))), "Reclassement");
    const filename = `${name}-${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, filename);
  }

  window.GEOS = {
    COMPANIES, OFFICES, SECTORS, CATS, ANOMALIES, settings,
    EMPLOYEES: EMP.map((e) => ({ ...e })),
    enrich, applyFilters, loadXlsx, buildDocs, buildReclass, invoice, postReclass, totals, exportXlsx, money, catLabel, round2,
    DIRECTIONS: ["SAG→QC-LV", "QC-LV→SAG"],
  };
})();
