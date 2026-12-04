/* GÉOS form fields: clickable date-range picker + Creator-style lookup */
(function () {
  const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const MS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const DOW = ["L", "M", "M", "J", "V", "S", "D"];
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const fmt = (s) => { if (!s) return "…"; const d = parse(s); return `${d.getDate()} ${MS[d.getMonth()]} ${d.getFullYear()}`; };

  const CAL = '<svg class="fi" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
  const USER = '<svg class="fi" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>';
  const BLD = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V5l8-3 8 3v16M9 21v-4h6v4M8 8h1M12 8h1M16 8h1M8 12h1M12 12h1M16 12h1"/></svg>';
  const CARET = '<svg class="fc" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

  /* ---- one popover open at a time ---- */
  let open = null;
  const closeOpen = () => open && open.close();
  document.addEventListener("pointerdown", (e) => { if (open && !open.pop.contains(e.target) && !open.anchor.contains(e.target)) closeOpen(); }, true);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeOpen(); });
  window.addEventListener("resize", closeOpen);

  function place(pop, anchor) {
    const r = anchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    const left = Math.max(8, Math.min(r.left, innerWidth - w - 8));
    let top = r.bottom + 6;
    if (top + h > innerHeight - 8 && r.top - h - 6 > 8) top = r.top - h - 6;
    pop.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
  }
  function popover(anchor, cls) {
    closeOpen();
    const pop = document.createElement("div");
    pop.className = "fpop " + cls;
    document.body.appendChild(pop);
    anchor.setAttribute("aria-expanded", "true"); anchor.classList.add("open");
    let raf = 0;
    const onScroll = (e) => { if (pop.contains(e.target)) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => place(pop, anchor)); };
    window.addEventListener("scroll", onScroll, true);
    open = { pop, anchor, close() {
      window.removeEventListener("scroll", onScroll, true);
      anchor.setAttribute("aria-expanded", "false"); anchor.classList.remove("open");
      pop.classList.add("out"); setTimeout(() => pop.remove(), 110);
      open = null;
    } };
    return pop;
  }

  /* ---------------- Date range picker ---------------- */
  function presets() {
    const t = new Date(), y = t.getFullYear(), m = t.getMonth(), q = Math.floor(m / 3) * 3;
    const D = (a, b, c) => iso(new Date(a, b, c));
    const back = (n) => { const d = new Date(t); d.setDate(d.getDate() - n + 1); return iso(d); };
    return [
      ["Aujourd'hui", iso(t), iso(t)],
      ["7 derniers jours", back(7), iso(t)],
      ["30 derniers jours", back(30), iso(t)],
      ["Ce mois-ci", D(y, m, 1), D(y, m + 1, 0)],
      ["Mois précédent", D(y, m - 1, 1), D(y, m, 0)],
      ["Ce trimestre", D(y, q, 1), D(y, q + 3, 0)],
      ["Trimestre précédent", D(y, q - 3, 1), D(y, q, 0)],
      ["Cette année", D(y, 0, 1), D(y, 11, 31)],
    ];
  }

  function dateRange(el, { from, to, onChange }) {
    const st = { from, to };
    el.type = "button"; el.classList.add("ffield", "dfield"); el.setAttribute("aria-haspopup", "dialog");
    const paint = () => {
      el.innerHTML = `${CAL}<span class="dv">${fmt(st.from)}</span><span class="da">→</span><span class="dv">${fmt(st.to)}</span>${CARET}`;
      el.setAttribute("aria-label", `Période du ${fmt(st.from)} au ${fmt(st.to)}`);
    };
    paint();
    el.addEventListener("click", () => (open && open.anchor === el ? closeOpen() : show()));

    function show() {
      const pop = popover(el, "dpop");
      let a = st.from, b = st.to, picking = false, hover = null;
      const base = parse(st.from || iso(new Date()));
      let view = new Date(base.getFullYear(), base.getMonth(), 1);
      const today = iso(new Date());
      const P = presets();

      const month = (m0) => {
        const y = m0.getFullYear(), m = m0.getMonth(), lead = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
        let cells = "<span></span>".repeat(lead);
        for (let d = 1; d <= n; d++) { const s = iso(new Date(y, m, d)); cells += `<button type="button" class="dd${s === today ? " td" : ""}" data-d="${s}">${d}</button>`; }
        return `<div class="mo"><div class="mt">${MONTHS[m]} ${y}</div><div class="dw">${DOW.map((d) => `<span>${d}</span>`).join("")}</div><div class="dg">${cells}</div></div>`;
      };
      const render = () => {
        pop.innerHTML = `<div class="dp-pre">${P.map(([l, f, t]) => `<button type="button" data-p="${f}|${t}" class="${f === a && t === b ? "on" : ""}">${l}</button>`).join("")}</div>
          <div class="dp-main"><div class="dp-head"><button type="button" class="dp-nav" data-nav="-1" aria-label="Mois précédent">‹</button><span></span><button type="button" class="dp-nav" data-nav="1" aria-label="Mois suivant">›</button></div>
          <div class="dp-months">${month(view)}${month(new Date(view.getFullYear(), view.getMonth() + 1, 1))}</div>
          <div class="dp-foot"><span class="dp-sum"></span><span class="sp"></span><button type="button" class="btn" data-x>Annuler</button><button type="button" class="btn primary" data-ok>Appliquer</button></div></div>`;
        paintRange();
      };
      // update classes in place → no re-layout of the whole popover on hover
      const paintRange = () => {
        const end = picking ? hover || a : b;
        const [lo, hi] = a && end ? (a <= end ? [a, end] : [end, a]) : [a, a];
        pop.querySelectorAll(".dd").forEach((c) => {
          const s = c.dataset.d;
          c.classList.toggle("edge", s === lo || s === hi);
          c.classList.toggle("lo", s === lo && lo !== hi);
          c.classList.toggle("hi", s === hi && lo !== hi);
          c.classList.toggle("in", !!(lo && hi && s > lo && s < hi));
        });
        pop.querySelector(".dp-sum").innerHTML = `<b>${fmt(a)}</b> → <b>${picking ? "choisir la fin" : fmt(b)}</b>`;
        pop.querySelector("[data-ok]").disabled = picking || !a || !b;
      };
      const apply = () => { st.from = a; st.to = b; paint(); closeOpen(); onChange && onChange(a, b); };

      pop.addEventListener("click", (e) => {
        const d = e.target.closest("[data-d]"), p = e.target.closest("[data-p]"), nv = e.target.closest("[data-nav]");
        if (d) {
          if (!picking) { a = d.dataset.d; b = null; picking = true; hover = a; }
          else { b = d.dataset.d; if (b < a) [a, b] = [b, a]; picking = false; }
          pop.querySelectorAll("[data-p]").forEach((x) => x.classList.remove("on"));
          return paintRange();
        }
        if (p) { [a, b] = p.dataset.p.split("|"); picking = false; return apply(); }
        if (nv) { view = new Date(view.getFullYear(), view.getMonth() + Number(nv.dataset.nav), 1); return render(); }
        if (e.target.closest("[data-x]")) return closeOpen();
        if (e.target.closest("[data-ok]")) return apply();
      });
      pop.addEventListener("pointerover", (e) => { if (!picking) return; const d = e.target.closest("[data-d]"); if (d && d.dataset.d !== hover) { hover = d.dataset.d; paintRange(); } });
      render(); place(pop, el);
    }
    return { set(f, t) { st.from = f; st.to = t; paint(); }, get: () => ({ ...st }) };
  }

  /* ---------------- Lookup (Creator style) ---------------- */
  const initials = (n) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  function lookup(el, { placeholder, items, value, onChange, title }) {
    let v = value || "";
    el.type = "button"; el.classList.add("ffield", "lfield"); el.setAttribute("aria-haspopup", "listbox");
    const paint = () => {
      const it = items.find((i) => i.value === v);
      el.classList.toggle("has", !!it);
      el.innerHTML = `${USER}<span class="${it ? "lv" : "lp"}">${esc(it ? it.label : placeholder)}</span>${it ? `<span class="lx" data-clear role="button" aria-label="Effacer" title="Effacer">×</span>` : CARET}`;
    };
    paint();
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-clear]")) { e.stopPropagation(); v = ""; paint(); closeOpen(); return onChange && onChange(""); }
      open && open.anchor === el ? closeOpen() : show();
    });

    function show() {
      const pop = popover(el, "lpop");
      pop.style.minWidth = Math.max(260, el.offsetWidth) + "px";
      pop.innerHTML = `<div class="lp-h">${esc(title || placeholder)}</div><div class="lp-s"><input type="search" placeholder="Rechercher…" aria-label="Rechercher" autocomplete="off"></div><div class="lp-l" role="listbox"></div><div class="lp-f"></div>`;
      const inp = pop.querySelector("input"), list = pop.querySelector(".lp-l");
      let shown = [], act = 0;
      const draw = () => {
        const q = inp.value.trim().toLowerCase();
        shown = items.filter((i) => !q || (i.label + " " + (i.sub || "")).toLowerCase().includes(q));
        act = Math.max(0, Math.min(act, shown.length - 1));
        list.innerHTML = shown.map((i, k) => `<button type="button" role="option" class="lp-i${i.office ? " off" : ""}${i.value === v ? " sel" : ""}${k === act ? " act" : ""}" data-v="${esc(i.value)}" aria-selected="${i.value === v}"><span class="av">${i.office ? BLD : esc(initials(i.label))}</span><span class="lp-t"><b>${esc(i.label)}</b>${i.sub ? `<small>${esc(i.sub)}</small>` : ""}</span>${i.value === v ? '<span class="ck">✓</span>' : ""}</button>`).join("") || `<div class="lp-e">Aucun résultat</div>`;
        pop.querySelector(".lp-f").textContent = `${shown.length} enregistrement${shown.length > 1 ? "s" : ""}`;
      };
      const choose = (val) => { v = val; paint(); closeOpen(); onChange && onChange(v); };
      inp.addEventListener("input", () => { act = 0; draw(); });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault(); act = (act + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % Math.max(1, shown.length);
          list.querySelectorAll(".lp-i").forEach((b, k) => b.classList.toggle("act", k === act));
          list.querySelector(".act")?.scrollIntoView({ block: "nearest" });
        }
        if (e.key === "Enter" && shown[act]) { e.preventDefault(); choose(shown[act].value); }
      });
      list.addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) choose(b.dataset.v); });
      draw(); place(pop, el); inp.focus({ preventScroll: true });
    }
    return { set(x) { v = x || ""; paint(); } };
  }

  /* ONE employee field: lookup on the Employés table, grouped by Bureau employé.
     Pick a bureau row → all its employees (f.empOffice); pick a person → that employee (f.employee). */
  function employeeLookup(el, f, onChange) {
    const emps = window.GEOS?.EMPLOYEES || [];
    const items = [];
    [...new Set(emps.map((e) => e.office))].sort((a, b) => a.localeCompare(b, "fr")).forEach((o) => {
      const list = emps.filter((e) => e.office === o).sort((a, b) => a.name.localeCompare(b.name, "fr"));
      items.push({ value: "o:" + o, label: "Bureau " + o, sub: `Tous les employés du bureau (${list.length})`, office: true });
      list.forEach((e) => items.push({ value: "e:" + e.name, label: e.name, sub: "Bureau employé : " + o }));
    });
    const cur = f.employee ? "e:" + f.employee : f.empOffice && f.empOffice !== "ALL" ? "o:" + f.empOffice : "";
    return lookup(el, { placeholder: "Employé (tous)", title: "Employés · par bureau", items, value: cur,
      onChange: (v) => { f.employee = v.startsWith("e:") ? v.slice(2) : ""; f.empOffice = v.startsWith("o:") ? v.slice(2) : "ALL"; onChange && onChange(); } });
  }

  /* employees from the Employés table (mock) → lookup items */
  const employeeItems = () => (window.GEOS?.EMPLOYEES || []).map((e) => ({ value: e.name, label: e.name, sub: "Bureau : " + e.office }))
    .sort((x, y) => x.label.localeCompare(y.label, "fr"));

  window.GEOSF = { dateRange, lookup, employeeLookup, employeeItems, closeOpen };
})();
