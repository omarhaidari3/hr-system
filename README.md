# HR Workspace

One website for the whole company. Everyone signs in with their **work email and password**, and sees the view their role allows:

| Role (`system_role`) | Sees |
|---|---|
| `employee` | Their own workspace: clock in/out, leave, salary advance, official documents, chat with HR, notifications, profile |
| `manager` | Management view: directory, attendance, **approve team leave**, chat. Plus their own employee view |
| `hr_admin` | Everything above, plus salaries, documents, advances, reports, add/edit employees |
| `ceo` | Same as HR admin, but can't add or edit employees |
| `owner` | Everything, including creating other owners |

Built with React + Vite + Tailwind, with Supabase for the database, logins and live updates.

## Project layout

```
src/
  App.jsx                 routes: /login, /forgot-password, /set-password, and the app
  Workspace.jsx           loads the signed-in person's employee record, picks their view
  auth/                   sign-in pages and session hook
  employee/               the employee self-service view
  management/             the management view (one file per tab in tabs/)
  components/             shared pieces: official letter, chat, pop-ups, notifications
  lib/                    Supabase connection, company settings, roles, date helpers
supabase/
  migrations/             database security rules (run in the Supabase SQL editor)
  functions/invite-employee/   server function that emails invitations
```

## First-time setup

1. **Environment file.** Copy `.env.example` to `.env` and fill in your Supabase URL and anon key (Supabase → Project Settings → API). You can also set your company name and details, which are printed on letters.
2. **Owner account.** In the Supabase SQL editor, make sure there's an employee row for *you* with `system_role = 'owner'` (see the bottom of the migration file).
3. **Security rules.** Open `supabase/migrations/20261211000000_secure_access.sql`, paste it into the Supabase SQL editor, and run it.
4. **Turn off public sign-up.** Supabase → Authentication → Sign In / Providers → Email: turn off *Allow new users to sign up*. Only invited employees should get accounts.
5. **Redirect URLs.** Supabase → Authentication → URL Configuration: set *Site URL* to your live site (for example `https://your-app.vercel.app`). Under *Redirect URLs*, add `https://your-app.vercel.app/set-password` and `http://localhost:5174/set-password`.
6. **Invite function.** Deploy it once:
   ```
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase functions deploy invite-employee
   ```
7. **Hosting (Vercel).** Add the same `VITE_...` values from `.env` under Vercel → Project → Settings → Environment Variables, then redeploy.

## Everyday use

- **Adding an employee:** HR clicks *Add employee*, fills in the form, and leaves *Email them an invitation* ticked. The employee gets an email, sets a password, and lands in their own workspace.
- **Forgot password:** anyone can use the *Forgot password?* link on the sign-in page.
- **Blocking access:** edit the employee and untick *Account active*.

## Development

```
npm install
npm run dev      # http://localhost:5174
npm run build
npm run lint
```
