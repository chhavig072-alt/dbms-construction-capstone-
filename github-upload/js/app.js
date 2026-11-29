(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inr = (n) => "\u20B9" + Number(n || 0).toLocaleString("en-IN");
  const slug = (s) => String(s).toLowerCase().replace(/\s+/g, "-");

  const PROJECT_STATUS = ["Planned", "In Progress", "On Hold", "Completed"];
  const TASK_STATUS = ["To Do", "In Progress", "Done"];

  // Each entity describes its table, form fields and list columns.
  const ENT = {
    clients: { label: "Client", title: "Clients", fields: [
      { k: "name", l: "Name", t: "text", req: 1 },
      { k: "phone", l: "Phone", t: "tel" },
      { k: "email", l: "Email", t: "email" },
      { k: "address", l: "Address", t: "text" } ] },
    projects: { label: "Project", title: "Projects", fields: [
      { k: "name", l: "Project name", t: "text", req: 1 },
      { k: "client_id", l: "Client", t: "fk", ref: "clients" },
      { k: "location", l: "Location", t: "text" },
      { k: "start_date", l: "Start date", t: "date" },
      { k: "end_date", l: "End date", t: "date" },
      { k: "budget", l: "Budget (INR)", t: "number", min: 0, req: 1, fmt: "inr" },
      { k: "status", l: "Status", t: "select", opts: PROJECT_STATUS, req: 1 } ] },
    workers: { label: "Worker", title: "Workers", fields: [
      { k: "name", l: "Name", t: "text", req: 1 },
      { k: "role", l: "Role", t: "text" },
      { k: "phone", l: "Phone", t: "tel" },
      { k: "daily_wage", l: "Daily wage (INR)", t: "number", min: 0, req: 1, fmt: "inr" } ] },
    tasks: { label: "Task", title: "Tasks", fields: [
      { k: "title", l: "Task", t: "text", req: 1 },
      { k: "project_id", l: "Project", t: "fk", ref: "projects", req: 1 },
      { k: "worker_id", l: "Assigned to", t: "fk", ref: "workers" },
      { k: "progress", l: "Progress (%)", t: "number", min: 0, max: 100, req: 1, fmt: "progress" },
      { k: "status", l: "Status", t: "select", opts: TASK_STATUS, req: 1 },
      { k: "due_date", l: "Due date", t: "date" } ] },
    materials: { label: "Material", title: "Materials", fields: [
      { k: "name", l: "Material", t: "text", req: 1 },
      { k: "project_id", l: "Project", t: "fk", ref: "projects", req: 1 },
      { k: "quantity", l: "Quantity", t: "number", min: 0.01, req: 1 },
      { k: "unit_cost", l: "Unit cost (INR)", t: "number", min: 0, req: 1, fmt: "inr" },
      { k: "purchase_date", l: "Purchase date", t: "date" } ],
      extra: { l: "Total cost", fn: (r) => inr(r.quantity * r.unit_cost) } }
  };

  let data = {};
  let view = "dashboard";
  let editingId = null;
  let charts = {};

  // ---------- helpers ----------
  function toast(msg, err) {
    const t = $("#toast");
    t.textContent = msg;
    t.className = "toast show" + (err ? " err" : "");
    clearTimeout(toast.h);
    toast.h = setTimeout(() => (t.className = "toast"), 2600);
  }
  const lookup = (table, id) => (data[table] || []).find((r) => r.id === id);
  const refName = (table, id) => { const r = lookup(table, id); return r ? r.name || r.title : "\u2014"; };

  function bar(pct, status) {
    const cls = pct >= 100 || status === "Done" || status === "Completed" ? "done" : pct > 0 ? "live" : "";
    return `<div class="bar ${cls}" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div>`;
  }

  function cell(f, row) {
    const v = row[f.k];
    if (f.t === "fk") return esc(refName(f.ref, v));
    if (f.fmt === "inr") return inr(v);
    if (f.fmt === "progress") return `${esc(v)}%${bar(v, row.status)}`;
    if (f.k === "status") return `<span class="badge ${slug(v)}">${esc(v)}</span>`;
    return v === null || v === undefined || v === "" ? "\u2014" : esc(v);
  }

  async function loadAll() {
    for (const t of DB.tables) data[t] = await DB.list(t);
  }

  // ---------- navigation ----------
  function show(v) {
    view = v;
    document.querySelectorAll("#nav button").forEach((b) => b.classList.toggle("active", b.dataset.view === v));
    $("#sidebar").classList.remove("open");
    const isDash = v === "dashboard";
    $("#dashboard").hidden = !isDash;
    $("#listView").hidden = isDash;
    $("#tools").hidden = isDash;
    $("#viewTitle").textContent = isDash ? "Dashboard" : ENT[v].title;
    $("#search").value = "";
    render();
  }

  function render() { view === "dashboard" ? renderDashboard() : renderTable(); }

  // ---------- list view ----------
  function renderTable() {
    const e = ENT[view];
    const q = $("#search").value.trim().toLowerCase();
    const rows = data[view].filter((r) => {
      if (!q) return true;
      return e.fields.map((f) => (f.t === "fk" ? refName(f.ref, r[f.k]) : r[f.k])).join(" ").toLowerCase().includes(q);
    });
    let head = e.fields.map((f) => `<th>${esc(f.l)}</th>`).join("");
    if (e.extra) head += `<th>${esc(e.extra.l)}</th>`;
    head += "<th></th>";
    const body = rows.map((r) => {
      let tds = e.fields.map((f) => `<td>${cell(f, r)}</td>`).join("");
      if (e.extra) tds += `<td>${e.extra.fn(r)}</td>`;
      tds += `<td class="actions"><button class="btn small" data-edit="${r.id}">Edit</button> <button class="btn small danger" data-del="${r.id}">Delete</button></td>`;
      return `<tr>${tds}</tr>`;
    }).join("");
    $("#table").innerHTML = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`;
    $("#empty").hidden = rows.length > 0;
    $("#empty").textContent = q ? "No records match your search." : "No records yet. Select Add new to create the first one.";
  }

  // ---------- add / edit form ----------
  function openForm(id) {
    const e = ENT[view];
    editingId = id || null;
    const row = id ? lookup(view, id) : {};
    $("#dlgTitle").textContent = (id ? "Edit " : "Add ") + e.label.toLowerCase();
    $("#formError").textContent = "";
    $("#fields").innerHTML = e.fields.map((f) => {
      const val = row[f.k] ?? (f.t === "select" ? f.opts[0] : f.k === "progress" ? 0 : "");
      let input;
      if (f.t === "select") {
        input = `<select id="f_${f.k}" ${f.req ? "required" : ""}>${f.opts.map((o) => `<option ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
      } else if (f.t === "fk") {
        const opts = data[f.ref].map((r) => `<option value="${r.id}" ${r.id === val ? "selected" : ""}>${esc(r.name || r.title)}</option>`).join("");
        input = `<select id="f_${f.k}" ${f.req ? "required" : ""}><option value="">${f.req ? "Choose one" : "None"}</option>${opts}</select>`;
      } else {
        input = `<input id="f_${f.k}" type="${f.t}" value="${esc(val)}" ${f.req ? "required" : ""} ${f.min !== undefined ? `min="${f.min}"` : ""} ${f.max !== undefined ? `max="${f.max}"` : ""} ${f.t === "number" ? 'step="any"' : ""}>`;
      }
      return `<div class="field"><label for="f_${f.k}">${esc(f.l)}${f.req ? " *" : ""}</label>${input}</div>`;
    }).join("");
    $("#dlg").showModal();
  }

  function readForm() {
    const e = ENT[view];
    const out = {};
    for (const f of e.fields) {
      const raw = $("#f_" + f.k).value.trim();
      if (f.req && raw === "") throw new Error(`${f.l} is required.`);
      if (raw === "") out[f.k] = null;
      else if (f.t === "number") {
        const n = Number(raw);
        if (Number.isNaN(n)) throw new Error(`${f.l} must be a number.`);
        if (f.min !== undefined && n < f.min) throw new Error(`${f.l} must be at least ${f.min}.`);
        if (f.max !== undefined && n > f.max) throw new Error(`${f.l} must be at most ${f.max}.`);
        out[f.k] = n;
      } else if (f.t === "fk") out[f.k] = Number(raw);
      else out[f.k] = raw;
    }
    if (view === "projects" && out.start_date && out.end_date && out.end_date < out.start_date)
      throw new Error("End date cannot be before the start date.");
    if (view === "tasks" && out.progress === 100) out.status = "Done";
    return out;
  }

  async function submitForm(ev) {
    ev.preventDefault();
    try {
      const row = readForm();
      if (editingId) await DB.update(view, editingId, row);
      else await DB.insert(view, row);
      $("#dlg").close();
      await loadAll();
      render();
      toast(editingId ? "Changes saved" : "Record added");
    } catch (err) {
      $("#formError").textContent = err.message || "Could not save. Check your connection and try again.";
    }
  }

  async function removeRow(id) {
    const e = ENT[view];
    const extra = view === "projects" ? " Its tasks and materials will be deleted too." : "";
    if (!confirm(`Delete this ${e.label.toLowerCase()}?${extra}`)) return;
    try {
      await DB.remove(view, id);
      await loadAll();
      render();
      toast("Record deleted");
    } catch (err) {
      toast(err.message || "Delete failed", true);
    }
  }

  // ---------- dashboard ----------
  function projectStats() {
    return data.projects.map((p) => {
      const tasks = data.tasks.filter((t) => t.project_id === p.id);
      const progress = tasks.length ? Math.round(tasks.reduce((s, t) => s + t.progress, 0) / tasks.length) : 0;
      const spend = data.materials.filter((m) => m.project_id === p.id).reduce((s, m) => s + m.quantity * m.unit_cost, 0);
      return { ...p, progress, spend, taskCount: tasks.length };
    });
  }

  function renderDashboard() {
    const ps = projectStats();
    const totalBudget = ps.reduce((s, p) => s + Number(p.budget), 0);
    const totalSpend = ps.reduce((s, p) => s + p.spend, 0);
    const active = ps.filter((p) => p.status === "In Progress").length;
    const openTasks = data.tasks.filter((t) => t.status !== "Done").length;
    $("#stats").innerHTML = [
      [ps.length, "Projects"], [active, "In progress"], [openTasks, "Open tasks"],
      [data.workers.length, "Workers"], [inr(totalBudget), "Total budget"], [inr(totalSpend), "Material spend"]
    ].map(([n, l]) => `<div class="stat"><b>${esc(n)}</b><span>${l}</span></div>`).join("");

    $("#progressList").innerHTML = ps.length ? ps.map((p) => `
      <div class="prog">
        <div class="prog-head"><span>${esc(p.name)}</span><small>${p.progress}% &middot; ${p.taskCount} task${p.taskCount === 1 ? "" : "s"}</small></div>
        ${bar(p.progress, p.status)}
      </div>`).join("") : '<p class="empty">Add a project to see its progress here.</p>';

    if (!window.Chart) return;
    Object.values(charts).forEach((c) => c.destroy());
    const short = (s) => (s.length > 18 ? s.slice(0, 16) + "\u2026" : s);
    charts.budget = new Chart($("#budgetChart"), {
      type: "bar",
      data: { labels: ps.map((p) => short(p.name)),
        datasets: [
          { label: "Budget", data: ps.map((p) => Number(p.budget)), backgroundColor: "#1f4268" },
          { label: "Material spend", data: ps.map((p) => p.spend), backgroundColor: "#f2a900" } ] },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
    });
    const counts = PROJECT_STATUS.map((s) => ps.filter((p) => p.status === s).length);
    charts.status = new Chart($("#statusChart"), {
      type: "doughnut",
      data: { labels: PROJECT_STATUS, datasets: [{ data: counts, backgroundColor: ["#7fa3c9", "#f2a900", "#b3362b", "#2f7d4f"] }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "right" } } }
    });
  }

  // ---------- start ----------
  async function init() {
    $("#dbState").innerHTML = DB.mode === "cloud"
      ? "Database: <strong>PostgreSQL (Supabase)</strong>"
      : "Database: <strong>Demo mode</strong><br>Data stays in this browser. Add your Supabase keys in js/config.js to use PostgreSQL.";
    $("#nav").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) show(b.dataset.view); });
    $("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
    $("#addBtn").addEventListener("click", () => openForm());
    $("#cancelBtn").addEventListener("click", () => $("#dlg").close());
    $("#form").addEventListener("submit", submitForm);
    $("#search").addEventListener("input", renderTable);
    $("#table").addEventListener("click", (e) => {
      const ed = e.target.closest("[data-edit]"), dl = e.target.closest("[data-del]");
      if (ed) openForm(Number(ed.dataset.edit));
      if (dl) removeRow(Number(dl.dataset.del));
    });
    try {
      await loadAll();
      show("dashboard");
    } catch (err) {
      toast("Could not reach the database. Check js/config.js and that schema.sql was run.", true);
      console.error(err);
    }
  }
  init();
})();
