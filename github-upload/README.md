# Construction Project Management and Progress Tracking System

**DBMS Capstone Project**

| | |
|---|---|
| Name | Chhavi Goyal |
| Roll No. | 2501730332 |
| Programme | B.Tech CSE (AI & ML), Semester III |
| University | K.R. Mangalam University, School of Engineering & Technology |
| Live website | https://earnest-cobbler-83f178.netlify.app/ |

## About
A web-based system to manage construction clients, projects, workers, tasks and material expenses.
The front end uses plain HTML, CSS and JavaScript. Data is stored in a PostgreSQL database hosted on Supabase.
No Python or server-side code is used, so it deploys on any static host (Netlify, GitHub Pages, Vercel).

## Features
- Dashboard: project progress, budget vs material spend, projects by status
- Full CRUD (add, view, edit, delete) for Clients, Projects, Workers, Tasks and Materials
- Search on every list
- Responsive layout for desktop and mobile
- Demo mode: runs without a database (data saved in the browser) when no keys are set

## DBMS concepts used
ER modelling, normalisation (1NF to 3NF), primary and foreign keys, ON DELETE CASCADE / SET NULL,
CHECK / NOT NULL / DEFAULT constraints, indexes, a view with joins and aggregates (`project_summary`),
and Row Level Security.

## Database tables
| Table | Purpose |
|---|---|
| clients | Customer details |
| projects | Projects, each linked to a client |
| workers | Worker register with daily wage |
| tasks | Work items linked to a project and a worker, with progress (0 to 100) |
| materials | Material purchases linked to a project |

## Folder structure
```
index.html           main page
css/style.css        styling
js/config.js         Supabase URL and anon (public) key
js/db.js             data layer (Supabase adapter + demo adapter)
js/app.js            UI logic (CRUD, search, dashboard)
database/schema.sql  tables, constraints, indexes, view, security policies, sample data
```

## Set up the database (Supabase)
1. Create a free project at https://supabase.com
2. Open SQL Editor, paste the contents of `database/schema.sql` and click Run
   (if the editor cuts off a long paste, run it in smaller parts: tables, then indexes and view, then security, then sample data)
3. Go to Project Settings > API Keys and copy the Project URL and the anon public key
4. Put both in `js/config.js`:
```js
window.APP_CONFIG = {
  SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
  SUPABASE_ANON_KEY: "YOUR-ANON-PUBLIC-KEY"
};
```
Use only the anon public key. Never put the service_role key in the website.

## Run locally
Open `index.html` in a browser. The sidebar shows "PostgreSQL (Supabase)" when the database is connected, or "Demo mode" if the keys are empty.

## Deploy
- Netlify: drag the project folder (the one containing `index.html`) to https://app.netlify.com/drop
- GitHub Pages: upload the files to a repository, then Settings > Pages > Deploy from branch `main` / root

## Sample queries
```sql
SELECT * FROM project_summary;

SELECT p.name, SUM(m.quantity * m.unit_cost) AS spend
FROM projects p JOIN materials m ON m.project_id = p.id
GROUP BY p.name;
```

## Security note
The demo policies in `schema.sql` allow the public key to read and write all tables. For real use, add user login
(Supabase Auth) and restrict the policies to authenticated users.
