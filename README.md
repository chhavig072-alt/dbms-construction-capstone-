https://earnest-cobbler-83f178.netlify.app
# dbms-library-capstone-

# SiteLedger - Construction Project Management & Progress Tracking (DBMS Capstone)

Stack: HTML, CSS, JavaScript + PostgreSQL (Supabase). No Python or server code.

## Folder structure
```
index.html          main page
css/style.css       styling
js/config.js        database URL + anon key (edit this)
js/db.js            data layer (Supabase adapter + demo adapter)
js/app.js           UI logic (CRUD, search, dashboard)
database/schema.sql tables, constraints, indexes, view, sample data
```

## Run instantly (demo mode)
Open `index.html` in a browser. With empty keys in `js/config.js`, data is stored in the browser (localStorage).

## Connect the real database
1. Create a free project at https://supabase.com
2. SQL Editor > New query > paste `database/schema.sql` > Run
3. Project Settings > API > copy Project URL and the anon public key
4. Paste both into `js/config.js`
5. Reload `index.html` - the sidebar now shows "PostgreSQL (Supabase)"

## Deploy (free)
- Netlify: drag and drop the whole folder at app.netlify.com/drop
- GitHub Pages: push the folder to a repo > Settings > Pages

## Notes
- Only the public anon key goes in config.js. Never use the service_role key.
- The demo RLS policy lets anyone with the key read/write. Restrict it before real use.
