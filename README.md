This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Development database seed

The demonstration seed creates three independent Kenyan rabbit-farm tenants and
all supported administrator roles. Run it against a development or test
database only:

```bash
npm run seed
```

The reset is tenant-scoped: it recreates data for the configured seed users
and never drops unrelated collections or records. Seeding is blocked when
`NODE_ENV=production` or `SEED_ENV=production`. Direct invocation requires
explicit confirmation:

```bash
npx tsx database/seed/seed.ts --allow-reset
```

The deterministic demo dataset uses dataset version `SUNGURASMART-DEMO-V2`,
PRNG seed `20261129`, and reference date `2026-11-29`. Override the reference
date only for an intentional dataset variant:

```bash
SEED_REFERENCE_DATE=2026-11-29 npm run seed
```

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
