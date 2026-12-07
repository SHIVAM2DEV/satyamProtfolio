# SATYAM NISHAD — Deployable Graphic Designer Portfolio

A static HTML/CSS/JavaScript portfolio with Supabase for live content, admin authentication, database and image storage. Deploy the folder to Vercel, Netlify or any static host.

## 1. Create Supabase project
1. Create a project at https://supabase.com
2. In Project Settings > API, copy the Project URL and publishable/anon key.
3. Paste them into `config.js`. Use only the browser-safe publishable/anon key. Never expose a `service_role` key.

## 2. Configure database and admin
1. In Supabase Authentication > Providers, keep Email enabled.
2. Disable public sign-ups in Authentication settings.
3. In Authentication > Users, create your own admin user with email/password.
4. Open SQL Editor and run `supabase_setup.sql`.
5. In Authentication > Users, copy your admin user's UUID.
6. In SQL Editor run:
   `insert into public.portfolio_admins(user_id) values ('PASTE-ADMIN-UUID');`
7. If you already ran the SQL, this final INSERT is all you need after creating the admin user.

## 3. Configure browser credentials
Edit `config.js`:
- `SUPABASE_URL`: your Supabase Project URL
- `SUPABASE_ANON_KEY`: your publishable/anon key

Do not put database passwords or service-role keys in browser code.

## 4. Test locally
Use VS Code Live Server or run `python -m http.server 5500` in this folder, then visit:
- Public site: http://localhost:5500/
- Admin: http://localhost:5500/admin.html

## 5. Deploy
1. Push this folder to a GitHub repository.
2. Import the repository in Vercel (Framework Preset: Other; Build Command and Output Directory can remain blank/default for a static site).
3. Deploy. Add your custom domain in Vercel if desired.

## Security notes
- Admin permissions are enforced by Supabase Row Level Security and the `portfolio_admins` allowlist. Frontend login alone does not grant write access.
- Never enable public signup for this single-admin portfolio.
- Keep the Supabase service-role key private; it must never be added to `config.js`.
- Public project images and resume files are served from a public storage bucket. Do not upload private documents.
- This is a production-oriented starter. Before launch, test admin login, upload, edits, deletion and public display on your own Supabase project.

## Customization
Update all profile text, service and skill lists, project cards, contact links, profile image and resume from `admin.html`.
