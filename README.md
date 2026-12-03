# UI prototypes — GEOS Interco widget

Five clickable HTML prototypes for choosing the widget layout. They share one mock dataset and the business rules from `docs/SPEC.md` (`shared/geos-data.js`), so only the UI differs.

| # | File | Idea |
|---|---|---|
| 1 | `1-clean-sidebar.html` | Sidebar nav per category + Reclass / History / Settings |
| 2 | `2-dashboard-tiles.html` | Category tiles, direction/office charts, Detail/Summary |
| 3 | `3-split-pane.html` | Invoice lines (Direction → Office × Sector) left, source lines right |
| 4 | `4-wizard-stepper.html` | Select → Validate → Books preview → Done |
| 5 | `5-compact-table.html` | One dense grid for all categories, sort + group |

Open `index.html` (serve the folder, e.g. `python3 -m http.server -d prototypes`).

What every prototype demonstrates:
- the 5 categories (Honour Fees / Expenses for Projects and Admin, Admin Suppliers) + office reclass journal;
- filters by date, company, office, project/employee, status;
- Québec company (QC-LV) = offices Québec, Montréal, Drummondville; Saguenay (SAG) = Saguenay;
- fees = Hourly Salary × Hours × markup (1.75 default, editable);
- Sales Invoice + mirror Purchase Bill per direction, lines grouped by Office tag + Sector tag even with the same GL account;
- anomaly lines (red) are not billable; after confirmation lines become `Facturé` (Invoiced flag fix);
- Excel validation report (Détail / Sommaire / Reclassement sheets).

These are throwaway mockups (plain HTML + mock data). The chosen layout will be rebuilt as the React + Vite + Creator JS SDK v2 widget.
