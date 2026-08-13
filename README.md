# Family Tree

A polished, interactive genealogy website you fully manage yourself — add relatives, edit
profiles, attach photos, and leave notes — with a public read-only tree hosted for free on
**GitHub Pages**, backed by a free **Supabase** project for the database, auth, and photo storage.

---

## Why a backend is required (read this first)

GitHub Pages only serves static files — HTML, CSS, and JavaScript that anyone can view in their
browser's dev tools. **There is no way to hide an "admin password" inside frontend code**: anyone
could open the JavaScript and either find the password or simply call the save function directly,
bypassing your UI entirely. Any tutorial that tells you to gate admin features with a hard-coded
frontend password is not actually secure.

So this project uses **Supabase** (a free, hosted Postgres database + authentication + file
storage service) as the real backend, while the website itself is still a static site on GitHub
Pages:

- **Auth** — you log in with a real email/password account through Supabase Auth. The site checks
  your session token, not a string in the JavaScript bundle.
- **Row Level Security (RLS)** — every table (`people`, `relationships`, `comments`, `settings`)
  has database-level policies that check `is_admin()` before allowing any insert/update/delete.
  This check runs **inside Postgres**, server-side, for every request — it is enforced even if
  someone bypasses the UI and calls the Supabase API directly. Visitors (not logged in, or logged
  in but not in the `admins` table) can only ever `SELECT` (read).
- **Storage policies** — the `photos` bucket is publicly readable but only admins can upload,
  replace, or delete files, enforced the same way.
- The Supabase **anon key** used in the frontend is meant to be public — it identifies your
  project, it does not grant elevated access. Real protection comes entirely from the RLS
  policies in `supabase/schema.sql`.

This is the standard, recommended pattern for "static frontend + admin-editable data," and it's
free at this scale (Supabase's free tier comfortably covers a family tree).

---

## Tech stack

React + TypeScript + Vite + Tailwind CSS, `d3-hierarchy`/`d3-zoom` for the tree layout and
pan/zoom, Supabase (Postgres + Auth + Storage), deployed via GitHub Actions to GitHub Pages.

---

## 1. Create your Supabase project

1. Go to [supabase.com](https://supabase.com), sign up, and click **New project**. Pick any name
   and a strong database password (you won't need the password day-to-day). Choose a region close
   to you. Wait ~2 minutes for it to provision.
2. In the left sidebar go to **SQL Editor -> New query**, paste in the entire contents of
   [`supabase/schema.sql`](./supabase/schema.sql) from this repo, and click **Run**. This creates
   all tables, security policies, the `photos` storage bucket, and a small example family tree.
3. Go to **Project Settings -> API**. Copy the **Project URL** and the **anon public** key — you'll
   need these in step 3 below.

## 2. Create your admin account

1. In Supabase go to **Authentication -> Providers** and make sure **Email** is enabled. Also open
   **Authentication -> Settings** and turn **off "Allow new users to sign up"** — this app has no
   public sign-up screen, but disabling it in Supabase too is good defense in depth so nobody can
   ever create an account outside your control.
2. Go to **Authentication -> Users -> Add user -> Create new user**. Enter your email and a strong
   password, and confirm the email automatically (there's a checkbox for that, since there's no
   public sign-up flow to send a confirmation link through).
3. Copy the new user's **UID** (shown in the users list).
4. Back in **SQL Editor**, run:
   ```sql
   insert into admins (user_id) values ('PASTE-THE-UID-HERE');
   ```
   This is what makes that account an administrator — being logged in alone is not enough, you
   must also have a row in `admins`. This is intentional: it means you can safely enable Supabase
   Auth without worrying about anyone self-promoting to admin.

## 3. Run the site locally

Requires [Node.js](https://nodejs.org) 18+.

```bash
npm install
cp .env.example .env
# edit .env and paste your Project URL and anon key from step 1.3
npm run dev
```

Open the printed local URL. Click **Admin** in the header, sign in with the account from step 2,
and click **Edit Mode** to start building your tree. The example family (Grandfather, Grandmother,
Father, Mother, Son, Daughter) is there so you can see how everything works — delete it from
**Dashboard -> Settings -> Delete Example Data** whenever you're ready.

## 4. Deploy to GitHub Pages

1. Push this project to a new GitHub repository.
2. In the repo, go to **Settings -> Pages** and set **Source** to **GitHub Actions**.
3. Go to **Settings -> Secrets and variables -> Actions -> New repository secret** and add two
   secrets (same values as your `.env`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Push to the `main` branch (or run the "Deploy to GitHub Pages" workflow manually from the
   **Actions** tab). The included workflow (`.github/workflows/deploy.yml`) builds the site and
   publishes it automatically. Your site will be live at
   `https://YOUR-USERNAME.github.io/YOUR-REPO-NAME/`.

Because the anon key is meant to be public (see security section above), it's fine that it ends up
in the built JavaScript bundle. **Never** create or commit a Supabase *service role* key anywhere
in this project — it is not needed and would bypass RLS entirely.

---

## Using the site

### Visitors (anyone, no login)
View the tree, zoom/pan/drag, use **Search**, click any person for their full profile, and read
public comments. No edit controls are shown to visitors, and even if they were, the database would
reject any write attempt from a non-admin session.

### You (administrator)
1. Click **Admin** and sign in.
2. Toggle **Edit Mode**. Hovering a person card now shows quick actions: add parent, add spouse,
   add child, edit, delete. The same actions are available from a person's profile panel.
3. Use **Dashboard** for a full admin view: manage every person, every relationship (add/remove
   directly), every comment, site settings, and backups (export/import JSON, export people as CSV).

### Data validation built in
- A person can't be made their own parent/child, and circular ancestry (a loop of parents) is
  rejected.
- Duplicate relationships are rejected.
- Deleting a person always asks for confirmation and tells you how many child relationships they
  have, but only ever deletes that one person's own record, relationships, and comments — it never
  cascades to delete their children or other relatives.

---

## Database schema

**people** — `id, full_name, nickname, gender, birth_date, death_date, photo_url, biography, is_example, created_at, updated_at`

**relationships** — `id, person_id, related_person_id, relationship_type ('parent'|'spouse'), created_at`
A `parent` row means `person_id` is a parent of `related_person_id`. Spouse rows are symmetric.
Siblings aren't stored directly — they're derived from sharing a parent.

**comments** — `id, person_id, comment_text, author, is_public, created_at, updated_at`

**settings** — single row: `site_title, tree_name`

**admins** — `user_id` (references `auth.users`) — marks who is allowed to edit.

Full definitions, indexes, and RLS policies are in [`supabase/schema.sql`](./supabase/schema.sql).

---

## Known limitations

- The tree layout places each person once based on their recorded parents; a married-in spouse
  with no parents recorded in the tree is shown attached beside their partner. If **both** spouses
  in a couple have their own parents recorded (two fully-documented family lines merging), that
  person may appear in two places in the diagram since a single 2D layout can't perfectly merge
  two ancestries — their data and relationships are still fully correct; only the diagram's
  automatic positioning is a simplification.
- Import is designed to restore a backup into an *empty* tree (it preserves original IDs so
  relationships still line up). Importing into a tree that already has data can create duplicates.

## Project structure

```
src/
  components/     UI components (tree, cards, modals, dashboard, etc.)
  contexts/       Auth + theme React contexts
  hooks/          useFamilyData — all Supabase reads/writes
  lib/            Supabase client
  utils/          Tree layout algorithm, validation, export/import
supabase/
  schema.sql      Full DB schema, RLS policies, storage policies, seed data
.github/workflows/
  deploy.yml      Build + deploy to GitHub Pages on push to main
```
