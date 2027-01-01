# BugScout

AI-assisted code review workspace built with **Next.js 15 (App Router)**, **Tailwind CSS v4**, **Clerk authentication**, and **Supabase**.

## Features

- **Code Review Workspace (`/review`)**: Submit pasted code or uploaded files for automated static analysis and structured review findings.
- **Supported Languages**: JavaScript, TypeScript, Python, SQL, HTML, and CSS (up to 200,000 characters per submission).
- **Review History (`/history`)**: View and track past code reviews saved in Supabase PostgreSQL.
- **Interactive Settings (`/settings`)**: Manage account preferences, review defaults, and persistent **Light / Dark / System** theming.
- **Authentication**: Protected API routes and user sessions powered by Clerk.

## Tech Stack

- **Framework**: Next.js 15.5 (App Router)
- **Styling**: Tailwind CSS v4
- **Auth**: Clerk
- **Database**: Supabase (PostgreSQL)
- **Language**: TypeScript

## Project Structure

```text
Bug-Scout/
├── docs/                # API contracts (api-contract.md)
├── src/                 # Application routes, components, and utilities
├── supabase/            # Database schema and setup files
├── next.config.ts
├── package.json
└── tsconfig.json
