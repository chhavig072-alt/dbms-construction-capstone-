// Data layer: the UI only calls DB.list / insert / update / remove.
// Two adapters: Supabase (PostgreSQL) and localStorage (demo mode).
(function () {
  const TABLES = ["clients", "projects", "workers", "tasks", "materials"];
  const cfg = window.APP_CONFIG || {};
  const useCloud = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && window.supabase);
  const sb = useCloud ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;

  // ---------- Supabase / PostgreSQL adapter ----------
  const cloud = {
    async list(t) {
      const { data, error } = await sb.from(t).select("*").order("id");
      if (error) throw error;
      return data;
    },
    async insert(t, row) {
      const { error } = await sb.from(t).insert(row);
      if (error) throw error;
    },
    async update(t, id, row) {
      const { error } = await sb.from(t).update(row).eq("id", id);
      if (error) throw error;
    },
    async remove(t, id) {
      const { error } = await sb.from(t).delete().eq("id", id);
      if (error) throw error;
    }
  };

  // ---------- localStorage adapter (demo mode) ----------
  const KEY = "ctpt_db_v1";
  const seed = () => ({
    clients: [
      { id: 1, name: "Rohit Verma", phone: "9810012345", email: "rohit@example.com", address: "Lajpat Nagar, New Delhi" },
      { id: 2, name: "Sharma Traders", phone: "9811122334", email: "sharma@example.com", address: "Karol Bagh, New Delhi" }
    ],
    projects: [
      { id: 1, name: "Residential Villa - Phase 1", client_id: 1, location: "Lajpat Nagar", start_date: "2026-08-01", end_date: "2027-02-28", budget: 4500000, status: "In Progress" },
      { id: 2, name: "Shop Renovation", client_id: 2, location: "Karol Bagh", start_date: "2026-09-10", end_date: "2026-12-20", budget: 1200000, status: "In Progress" }
    ],
    workers: [
      { id: 1, name: "Ramesh Kumar", role: "Mason", phone: "9000000001", daily_wage: 900 },
      { id: 2, name: "Sunil Yadav", role: "Electrician", phone: "9000000002", daily_wage: 1000 }
    ],
    tasks: [
      { id: 1, project_id: 1, worker_id: 1, title: "Foundation and plinth", progress: 100, status: "Done", due_date: "2026-09-30" },
      { id: 2, project_id: 1, worker_id: 2, title: "Electrical conduit laying", progress: 30, status: "In Progress", due_date: "2027-01-10" },
      { id: 3, project_id: 2, worker_id: 1, title: "Wall plastering", progress: 70, status: "In Progress", due_date: "2026-12-05" }
    ],
    materials: [
      { id: 1, project_id: 1, name: "Cement (bags)", quantity: 400, unit_cost: 420, purchase_date: "2026-08-05" },
      { id: 2, project_id: 2, name: "Tiles (sq ft)", quantity: 1200, unit_cost: 55, purchase_date: "2026-09-20" }
    ]
  });
  const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const load = () => {
    try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s); } catch (e) {}
    const s = seed(); save(s); return s;
  };
  const nextId = (rows) => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;

  const local = {
    async list(t) { return load()[t]; },
    async insert(t, row) {
      const d = load(); d[t].push({ id: nextId(d[t]), ...row }); save(d);
    },
    async update(t, id, row) {
      const d = load(); const i = d[t].findIndex(r => r.id === id);
      if (i > -1) d[t][i] = { ...d[t][i], ...row }; save(d);
    },
    async remove(t, id) {
      const d = load();
      d[t] = d[t].filter(r => r.id !== id);
      // mimic the ON DELETE rules of the SQL schema
      if (t === "projects") { d.tasks = d.tasks.filter(r => r.project_id !== id); d.materials = d.materials.filter(r => r.project_id !== id); }
      if (t === "clients")  d.projects.forEach(r => { if (r.client_id === id) r.client_id = null; });
      if (t === "workers")  d.tasks.forEach(r => { if (r.worker_id === id) r.worker_id = null; });
      save(d);
    }
  };

  window.DB = { tables: TABLES, mode: useCloud ? "cloud" : "demo", ...(useCloud ? cloud : local) };
})();
