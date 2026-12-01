# AGENTS.md

Project rules for AI coding agents. Read this before making any changes.

## Project overview
A full-stack web app built with Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, and Supabase. Deployed on Vercel.

## Stack
- Next.js (App Router) + TypeScript (strict)
- Tailwind CSS + shadcn/ui
- Supabase (Auth, Postgres, Storage, Realtime)
- Vercel (hosting + previews)
- Optional: Stripe / Lemon Squeezy (payments), Resend (email), Zod (validation)

## Commands
- Install: `npm install`
- Dev: `npm run dev` (http://localhost:3000)
- Lint: `npm run lint`
- Typecheck: `npx tsc --noEmit`
- Build: `npm run build`
- Format: `npm run format` (if configured)

## Repository structure
- src/app/                 # routes, layouts, pages, route handlers
- src/components/ui/       # shadcn/ui primitives (do not edit lightly)
- src/components/          # app-specific components
- src/lib/supabase/        # server.ts and client.ts clients
- src/lib/                 # utilities, validations, server-only helpers
- supabase/                # migrations, config

## Core rules

### Server vs Client
- Default to **Server Components**.
- Add `'use client'` only when you need hooks, event handlers, or browser APIs.
- Never import server-only code (database clients, service role keys, etc.) into Client Components.

### Supabase & Security (mandatory)
- Enable **Row Level Security (RLS)** on every public table in the same migration that creates it.
- Scope all policies to `auth.uid() = user_id` (or equivalent tenant membership). Never use `USING (true)` or `WITH CHECK (true)` as a general policy.
- Use the **anon key** only in the browser. Keep the **service_role key** strictly server-side.
- Prefer `getUser()` over `getSession()` for authentication checks.
- Storage buckets private by default; use signed URLs for private files.
- Validate all external input with Zod at the boundary (Server Actions, route handlers).

### Coding conventions
- Be succinct ! Short clear code is the absolute goal.
- Use Server Actions for mutations whenever possible.
- Keep business logic out of page.tsx files — extract to lib/ or dedicated modules.
- Prefer composition over large monolithic components.
- Use the `@/` path alias for imports.
- Add loading.tsx and error.tsx for major routes when appropriate.

### Git & workflow
- Commit before every large AI-driven change.
- Prefer small, focused commits with clear messages.
- One feature per branch. Do not work directly on main for non-trivial changes.
- Never commit `.env*`, secrets, or node_modules.
- Review diffs before accepting AI changes.

### Verification
Before considering a task done:
- The change works in the browser (`npm run dev`).
- Typecheck and lint pass.
- Security rules above are still satisfied (especially RLS and secrets).
- For UI changes, verify on mobile width.

## What not to do
- Do not disable RLS to “make it work.”
- Do not put secrets or the service_role key in client code or `NEXT_PUBLIC_` variables.
- Do not invent data or mock credentials in production paths.
- Do not make large unrelated refactors while implementing a feature.
- Do not skip reading existing patterns in the codebase before writing new ones.

## Notes for agents
- Prefer incremental changes over rewriting large sections.
- Wait for the developper to commit between each steps
- When unsure about architecture, ask rather than assume.
- If you add a new table, always include the RLS policy in the same migration.