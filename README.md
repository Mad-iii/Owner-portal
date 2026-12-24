# Owner Portal

A dashboard for store owners: orders, products, customers, analytics and reviews. It is the back office for [Dhanak](https://github.com/Mad-iii/Dhanak) and can hold more than one store.

Live site: https://owner-portal-ten.vercel.app

## Features

- **Orders:** filter by status, see items and address, and move an order from pending to delivered
- **Products:** add, edit, hide and delete, with up to four photos each
- **Customers:** contact details and order history
- **Analytics:** page views, sessions, revenue and top pages
- **Reviews:** filter, delete, and import from CSV
- **Emails:** new order, confirmation, shipped and delivered, through Resend
- Light and dark mode, and a phone layout

## Architecture

```mermaid
flowchart LR
    S1[Dhanak] -->|orders, visits, reviews| I[Ingest and public API]
    S2[BoxIt] -->|orders, visits| I
    I --> D[(PostgreSQL)]
    O[Store owner] -->|sign in| B[Dashboard]
    B <--> D
    B -->|photos| V[Vercel Blob]
    I --> E[Resend emails]
    B -->|status changes| E
```

Each owner sees and changes only their own store.

## Built with

Next.js, Prisma, PostgreSQL (Supabase), NextAuth, Tailwind CSS and Vercel Blob.

## Run it locally

```bash
npm install
# create .env.local with the values below
npm run dev   # http://localhost:3000
```

| Variable | Used for |
| --- | --- |
| `DATABASE_URL` | The app's database connection |
| `DIRECT_URL` | Prisma commands that change the database |
| `AUTH_SECRET` | Signing login sessions |
| `INGEST_SECRET` | Checks orders sent by the storefront (same value in Dhanak) |
| `DHANAK_API_SECRET` | Checks reviews sent by the storefront (same value in Dhanak) |
| `RESEND_API_KEY`, `OWNER_EMAIL` | Order emails |
| `BLOB_READ_WRITE_TOKEN` | Product photo uploads |

## Database security

Run `supabase-rls.sql` in the Supabase SQL editor after creating the tables. It turns on row level security, so Supabase's public key cannot read or change store data.

## License

MIT. See [LICENSE](LICENSE).
