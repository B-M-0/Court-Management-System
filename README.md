# Norris

A desktop app for managing a court/sports facility — players, courts, memberships, and equipment loans — built with Tauri, React, and Supabase.

## Features

- **Court Management** — track and organize facility courts
- **Player Management** — manage player records
- **Membership** — handle member accounts and status
- **Equipment Loans** — track loaned equipment
- **Auth** — email/session-based sign-in via Supabase Auth

## Tech stack

- [Tauri 2](https://tauri.app/) — native desktop shell (Rust)
- [React 18](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vite.dev/)
- [Supabase](https://supabase.com/) — auth and database
- [Tailwind CSS 4](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) (Radix primitives)
- [dnd-kit](https://dndkit.com/) — drag and drop

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) and [pnpm](https://pnpm.io/)
- [Rust](https://www.rust-lang.org/tools/install) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your OS
- A [Supabase](https://supabase.com/) project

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

[MIT](LICENSE)
