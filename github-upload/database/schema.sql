-- =====================================================
-- Construction Project Management & Progress Tracking
-- PostgreSQL schema (run in Supabase > SQL Editor)
-- =====================================================

DROP VIEW  IF EXISTS project_summary;
DROP TABLE IF EXISTS materials, tasks, projects, workers, clients CASCADE;

CREATE TABLE clients (
  id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name    VARCHAR(100) NOT NULL,
  phone   VARCHAR(20),
  email   VARCHAR(120),
  address VARCHAR(200)
);

CREATE TABLE projects (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  client_id  BIGINT REFERENCES clients(id) ON DELETE SET NULL,
  location   VARCHAR(150),
  start_date DATE,
  end_date   DATE,
  budget     NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (budget >= 0),
  status     VARCHAR(20) NOT NULL DEFAULT 'Planned'
             CHECK (status IN ('Planned','In Progress','On Hold','Completed')),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE workers (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  role       VARCHAR(60),
  phone      VARCHAR(20),
  daily_wage NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (daily_wage >= 0)
);

CREATE TABLE tasks (
  id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  worker_id  BIGINT REFERENCES workers(id) ON DELETE SET NULL,
  title      VARCHAR(150) NOT NULL,
  progress   INT NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  status     VARCHAR(20) NOT NULL DEFAULT 'To Do'
             CHECK (status IN ('To Do','In Progress','Done')),
  due_date   DATE
);

CREATE TABLE materials (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  project_id    BIGINT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name          VARCHAR(100) NOT NULL,
  quantity      NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
  unit_cost     NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  purchase_date DATE
);

-- Indexes on foreign keys (faster joins)
CREATE INDEX idx_projects_client ON projects(client_id);
CREATE INDEX idx_tasks_project   ON tasks(project_id);
CREATE INDEX idx_tasks_worker    ON tasks(worker_id);
CREATE INDEX idx_materials_proj  ON materials(project_id);

-- View: one row per project with aggregates
CREATE VIEW project_summary AS
SELECT p.id, p.name, c.name AS client, p.budget, p.status,
       COUNT(DISTINCT t.id)                      AS total_tasks,
       COALESCE(ROUND(AVG(t.progress), 1), 0)    AS avg_progress,
       COALESCE(m.spend, 0)                      AS spend,
       p.budget - COALESCE(m.spend, 0)           AS remaining_budget
FROM projects p
LEFT JOIN clients c ON c.id = p.client_id
LEFT JOIN tasks   t ON t.project_id = p.id
LEFT JOIN (SELECT project_id, SUM(quantity * unit_cost) AS spend
           FROM materials GROUP BY project_id) m ON m.project_id = p.id
GROUP BY p.id, p.name, c.name, p.budget, p.status, m.spend;

-- Row Level Security (demo policy: public key can read & write).
-- For real use, replace with policies for authenticated users only.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['clients','projects','workers','tasks','materials'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "demo_all_%s" ON %I FOR ALL USING (true) WITH CHECK (true)', t, t);
  END LOOP;
END $$;
GRANT SELECT ON project_summary TO anon;

-- Sample data
INSERT INTO clients (name, phone, email, address) VALUES
 ('Rohit Verma',   '9810012345', 'rohit@example.com',  'Lajpat Nagar, New Delhi'),
 ('Sharma Traders','9811122334', 'sharma@example.com', 'Karol Bagh, New Delhi'),
 ('Anita Kapoor',  '9899887766', 'anita@example.com',  'Dwarka, New Delhi');

INSERT INTO projects (name, client_id, location, start_date, end_date, budget, status) VALUES
 ('Residential Villa - Phase 1', 1, 'Lajpat Nagar', '2026-08-01', '2027-02-28', 4500000, 'In Progress'),
 ('Shop Renovation',             2, 'Karol Bagh',   '2026-09-10', '2026-12-20', 1200000, 'In Progress'),
 ('Boundary Wall & Gate',        3, 'Dwarka',       '2026-06-01', '2026-09-15',  450000, 'Completed');

INSERT INTO workers (name, role, phone, daily_wage) VALUES
 ('Ramesh Kumar', 'Mason',       '9000000001', 900),
 ('Sunil Yadav',  'Electrician', '9000000002', 1000),
 ('Imran Khan',   'Plumber',     '9000000003', 950),
 ('Pooja Devi',   'Site Helper', '9000000004', 600);

INSERT INTO tasks (project_id, worker_id, title, progress, status, due_date) VALUES
 (1, 1, 'Foundation and plinth',     100, 'Done',        '2026-09-30'),
 (1, 1, 'Ground floor brickwork',     60, 'In Progress', '2026-12-15'),
 (1, 2, 'Electrical conduit laying',  30, 'In Progress', '2027-01-10'),
 (2, 3, 'Plumbing rework',            80, 'In Progress', '2026-12-05'),
 (2, 4, 'Debris removal',            100, 'Done',        '2026-09-25'),
 (3, 1, 'Wall construction',         100, 'Done',        '2026-08-30'),
 (3, 4, 'Gate fitting',              100, 'Done',        '2026-09-10');

INSERT INTO materials (project_id, name, quantity, unit_cost, purchase_date) VALUES
 (1, 'Cement (bags)',  400,   420, '2026-08-05'),
 (1, 'Steel (kg)',    3000,    68, '2026-08-12'),
 (1, 'Bricks (nos)', 15000,     9, '2026-10-02'),
 (2, 'Tiles (sq ft)', 1200,    55, '2026-09-20'),
 (3, 'Cement (bags)',  120,   410, '2026-06-05'),
 (3, 'Iron gate',        1, 38000, '2026-08-25');
