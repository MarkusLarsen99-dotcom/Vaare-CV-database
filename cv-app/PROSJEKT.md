# Vaare CV-database

Next.js 16 · Prisma 7 + SQLite · Auth.js v5 · Tailwind v4

## Stack
| | |
|---|---|
| Framework | Next.js 16.2.9, App Router, Turbopack |
| DB | Prisma 7 + SQLite via `@prisma/adapter-libsql` |
| Auth | next-auth v5 beta, Credentials + JWT |
| Stil | Tailwind v4, Vaare-farger (se globals.css) |

## Kom i gang
```bash
cd cv-app
npm install
npm run db:migrate   # oppretter dev.db
npm run db:seed      # admin: markus@vaare.pro / vaare2025
npm run dev          # → http://localhost:3000
```

## Struktur
```
cv-app/
├ prisma/
│  ├ schema.prisma       # Employee, Skill, Education, Experience, Project, Language, Certification, User
│  ├ seed.ts             # admin-bruker
│  └ migrations/
├ src/
│  ├ app/
│  │  ├ login/           # innlogging
│  │  ├ dashboard/
│  │  │  ├ layout.tsx    # sidebar-layout (auth-sjekk)
│  │  │  ├ page.tsx      # oversikt + stats
│  │  │  ├ employees/    # liste, [id] detalj, new
│  │  │  └ import/       # filopplasting + Flowcase API-søk
│  │  └ api/
│  │     ├ auth/[...nextauth]/
│  │     ├ employees/[id]/
│  │     ├ import/        # JSON-filopplasting
│  │     └ flowcase/
│  │        ├ search/     # POST til Flowcase v4/search
│  │        └ import/     # GET Flowcase v3/cvs/{uid}/{cvid} → DB
│  ├ lib/
│  │  ├ prisma.ts         # singleton PrismaClient med libsql-adapter
│  │  ├ auth.ts           # NextAuth-config
│  │  ├ flowcase.ts       # parser for Flowcase JSON (håndterer multilingual-objekter)
│  │  └ utils.ts          # cn(), formatPeriod()
│  └ proxy.ts             # auth-middleware (Next.js 16: proxy.ts ikke middleware.ts)
└ .env                    # DATABASE_URL, AUTH_SECRET, FLOWCASE_SUBDOMAIN, FLOWCASE_API_KEY
```

## Vaare-farger (globals.css)
```css
--sjo:      #004548   /* primary */
--fersken:  #FFD9B8
--fersken-1:#FFE8D4   /* border */
--fersken-2:#FFF6ED   /* background */
--energi:   #FC6806   /* accent */
--liv:      #00D1A7
```
Bruk Tailwind-tokens: `bg-primary`, `text-foreground`, `border-border` osv.

## Viktige særtilfeller

**Prisma 7** — ingen `url` i schema.datasource; URL kun i `prisma.config.ts` (migrate) og som `PrismaLibSql({ url })` (runtime). Import fra `@/generated/prisma/client`.

**Next.js 16** — middleware heter `proxy.ts` og eksporterer `proxy`-funksjon. Bruk `await connection()` i route handlers for å sikre runtime-lesing av env-vars.

**Flowcase API** — streng-felt returneres som `{ no: "...", int: "..." }`-objekter. Parser bruker `str()`-hjelpefunksjon som håndterer begge formater. Søk: `POST /api/v4/search`; full CV: `GET /api/v3/cvs/{userId}/{cvId}`.

## npm-scripts
| Script | |
|---|---|
| `db:migrate` | prisma migrate dev |
| `db:seed` | seed admin-bruker |
| `db:generate` | regenerer Prisma-klient |
| `db:studio` | Prisma Studio |
