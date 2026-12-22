# Matchboard

A private matchday operations board built with React, TypeScript, Vite, dnd-kit and Supabase. The dark layout, mint highlights and compact match information take inspiration from FotMob. Each guest gets an independent, editable set of twelve sample tasks.

## Run

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. Open the URL printed by Vite. Run `npm run build` for static output in `dist` and `npm run preview` to serve the build locally.

The configured checkout uses Supabase. A fresh clone without either environment variable runs a browser-only preview using localStorage. Open **Guest** to see which mode is active. Preview data stays separate from cloud data.

## Supabase setup for a fresh clone

1. Use the existing Matchboard project or create a free Supabase project. For an empty project, run [the migration](supabase/schema.sql) once in SQL Editor and turn on anonymous sign-ins in Authentication → Sign In / Providers. Both steps are already complete on Matchboard.
2. Copy `.env.example` to `.env.local`. Set `VITE_SUPABASE_URL` to the project URL and `VITE_SUPABASE_ANON_KEY` to the **publishable** key. Keep service-role keys and database passwords out of the browser and repository.
3. Restart Vite. For hosting, set both values before building. Use HTTPS. Consider CAPTCHA and anonymous account cleanup before opening access to public traffic.

## Using the board

- Click the board title to rename it. Drag cards across columns, long-press on touch screens, or use the card menu to move them. Keyboard users can focus a card, press Enter and change its status.
- **Team** creates named assignees with colored initials. **Labels** creates custom tags. Choose multiple people and tags in the task editor. These people represent assignments on the guest's board and do not receive invitations.
- Open a task to edit details, change the cover or post a timestamped comment. Comments save immediately. **Save changes** commits other edits and records them in Activity.
- Press **/** to search titles. Combine search with priority, assignee, label and deadline filters. Counts at the top cover the whole board. Column counts reflect the filters.
- Red dates are overdue. Amber covers today through two calendar days ahead in the viewer's timezone. Completed tasks are excluded from urgency.

## Persistence and checks

Supabase Auth restores the browser's anonymous session. Clearing site data can permanently lose access. A new browser profile gets its own board. RLS restricts all three tables by owner. A composite foreign key prevents cross-owner comments. Team and label definitions live in board JSON, task assignments use UUID arrays and each task stores its own activity timeline. The log is a user-facing history, not an immutable audit record.

The save_board function applies changes transactionally with the caller's privileges and rejects stale revisions. Reload to pick up edits from another tab. Tasks are ordered newest first within each column. The initial read fetches the board and its comments together, suitable for small boards. For larger workspaces, paginate and lazy-load discussions.

- `npm test` runs domain and PostgreSQL policy tests locally with PGlite.
- `node --env-file=.env.local tests/cloud.integration.js` exercises two new anonymous sessions against a configured project. It deletes the test board afterward. The two anonymous auth identities remain.
- `npm run build` checks TypeScript and produces the production bundle.

The two football covers are generated artwork. Sample portraits come from Random User (men/32, women/44, men/11, women/68). Icons use Lucide and the type stack prefers locally installed GT Walsheim, with bundled DM Sans as the fallback.
