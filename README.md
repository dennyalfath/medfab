# MedFab Back Office (PostHog practice app #2)

A small back-office app for a **medical device manufacturer** (masks, oxygen cylinders, regulators, oximeters).
It exists to practise PostHog with a Lumina mindset: login + **identify**, 10 menus, and an event for everything a user does.

- 5 master data menus: Products, Materials, Suppliers, Customers, Storage locations
- 5 transaction menus: Purchase orders, Goods receipts, Production batches, Quality checks, Shipments
- Data lives in the browser (localStorage), so each tester sees their own data. Menu **Reset sample data** (avatar menu) restores it.
- Next.js 15 (App Router) + `posthog-js`. Lumina-style UI.

## Demo accounts

Shared password for all accounts: `medfab123`

| Username | Role | Can do |
|---|---|---|
| planner1, planner2 | Planner | Create and submit purchase orders, plan batches and shipments |
| quality1, quality2 | Quality officer | Accept or return goods receipts, pass or fail quality checks |
| manager1, manager2 | Manager | Approve or reject purchase orders, delete master data |

To use your friends' names, edit `lib/accounts.ts` (`name` and `email`). The **email is the PostHog distinct id**, so each person gets their own profile.
These checks run in the browser, so this is a demo login only, not real security.

## Deploy: GitHub web upload + Vercel

1. Create a new GitHub repository (for example `medfab-backoffice`).
2. Unzip this folder, then in GitHub choose **Add file > Upload files** and drag all files and folders in (not the zip itself). Commit.
3. In Vercel choose **Add New > Project**, import the repository. Framework: Next.js (auto-detected).
4. Before deploying, add Environment Variables:
   - `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` = your project token (starts with `phc_`)
   - `NEXT_PUBLIC_POSTHOG_HOST` = `https://us.i.posthog.com` (or `https://eu.i.posthog.com`, same region as your project)
5. Deploy. After changing env vars later, redeploy.

Without a token the app still works and prints every event to the browser console as `[analytics] ...`, which is handy for checking.

## Run locally (optional)

```
npm install
cp .env.example .env.local   # add your token
npm run dev
```

## What to read next

`TRACKING_PLAN.md` lists every event, its properties and example PostHog insights.
