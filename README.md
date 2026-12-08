# Norris (Prototype)

![Status: prototype](https://img.shields.io/badge/status-prototype-orange)
![Version: 0.1.0](https://img.shields.io/badge/version-0.1.0-lightgrey)

> [!WARNING]
> **This is an early-stage prototype, not production software.**
> It was built to explore ideas and is not maintained or supported. Features are incomplete, the database schema may change without notice, and the code has not been security-reviewed or tested. Don't use it to manage real people's data or to run a real facility.

Norris is a prototype desktop app for managing a court/sports facility (players, courts, memberships and equipment loans). It is built with Tauri, React and Supabase.

## What the prototype does

| Area | State |
| --- | --- |
| Court Management | Working prototype |
| Player Management | Working prototype |
| Membership | Working prototype |
| Equipment Loans | Working prototype |
| Auth (Supabase email sign-in) | Basic: no sign-up flow, password reset or roles |
| Settings | Placeholder only |

## Known limitations

- **No tests.** There is no automated test suite.
- **No schema or migrations in the repo.** You have to create the Supabase tables yourself to match what the components query.
- **Security not hardened.** The Tauri content security policy is turned off (`csp: null`), and there are no role-based permissions.
- **Unsigned builds.** Desktop builds aren't code-signed or set up for auto-update.
- **UI in flux.** Layout, naming and navigation are still placeholders in places (for example, the Settings tab).

## Tech stack

- [Tauri 2](https://tauri.app/): native desktop shell (Rust)
- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vite.dev/)
- [Supabase](https://supabase.com/): auth and database
- [Tailwind CSS 4](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) (Radix primitives)
- [dnd-kit](https://dndkit.com/): drag and drop

## Running it locally

### Prerequisites

- [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/)
- [Rust](https://www.rust-lang.org/tools/install) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS
- A [Supabase](https://supabase.com/) project (use a throwaway or test project, not one with real data)

### Setup

```bash
pnpm install
cp .env.example .env.local
```

Fill in `.env.local` with your Supabase project's URL and anon/publishable key:

```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

### Development

```bash
pnpm tauri dev
```

### Build

```bash
pnpm tauri build
```

## License

[MIT](LICENSE). The software is provided "as is", without warranty of any kind.
