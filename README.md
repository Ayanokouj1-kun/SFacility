# SmartFacility

**SmartFacility** is a campus facility issue reporting, intelligent technician matching, and maintenance status-tracking system built to streamline how schools handle facility repairs from submission to resolution.

---

## Key Features

- **Smart Issue Reporting & Live Triage**: Students, faculty, and staff can submit facility issues with location, priority, and photo attachments. Incoming drafts are analyzed in real time to suggest categories, urgency levels, and potential duplicate open reports.
- **5-Factor Personnel Matching Engine**: Ranks maintenance personnel against open issues using configurable weighted criteria:
  - **Expertise & Skill Keywords** (35%)
  - **Availability Readiness** (25%)
  - **Active Workload Balance** (20%)
  - **Campus Location Proximity** (10%)
  - **Resolution Track Record** (10%)
- **End-to-End Status & SLA Tracking**: Tracks every report through `Pending → Assigned → In Progress → Resolved` (or `Rejected`), with SLA target windows, technician progress notes, completion photos, and reporter feedback ratings.
- **Role-Based Access Control**: Dedicated workspaces and navigation tailored to each user role, keeping administrative, operational, maintenance, and reporting workflows cleanly separated.
- **Analytics & Reporting**: Visualizes monthly report trends, category breakdowns, building distribution, technician workload, SLA compliance, and supports CSV export.

---

## System Roles & Access Details

Sign in using **Username** and **Password** on the `/login` page.

### 1. Administrators

| Role | Username | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **System Administrator** | `sysadmin` | `sysadmin` | User Management, System Logs, Settings (school profile, custom categories), Facility Management, Personnel Management, Reports & Analytics |
| **Facility Administrator** | `admin` | `admin` | Dashboard, Issue Reports, Issue Assignments, Matching Results (weights & auto-match), Reports & Analytics |

### 2. Maintenance Personnel (`maintenance01` – `maintenance08`)

Linked 1-to-1 to technician profiles (`PER-001` – `PER-008`) for **Maintenance Tracking** (`/tasks`), updating work status, posting progress notes/photos, and resolving assigned issues.

| Username | Password | Technician | Specialization | Base Location |
| :--- | :--- | :--- | :--- | :--- |
| `maintenance01` | `maintenance01` | Juan Dela Cruz | Electrician | Building A |
| `maintenance02` | `maintenance02` | Pedro Santos | General Maintenance | Building B |
| `maintenance03` | `maintenance03` | Mark Reyes | Electrician | Building C |
| `maintenance04` | `maintenance04` | Ana Villanueva | Plumber | Building B |
| `maintenance05` | `maintenance05` | Carlo Mendoza | HVAC Technician | Building C |
| `maintenance06` | `maintenance06` | Liza Ramos | IT Technician | Computer Laboratory |
| `maintenance07` | `maintenance07` | Ramon Garcia | Carpenter | Building A |
| `maintenance08` | `maintenance08` | Grace Flores | Cleaning Personnel | School Canteen |

### 3. Reporters (`reporter01` – `reporter08`)

Used to submit new facility issues (`/report`), track submitted reports (`/my-reports`), and rate completed resolutions.

| Username | Password | Name | Account Class |
| :--- | :--- | :--- | :--- |
| `reporter01` | `reporter01` | Camille Navarro | Student |
| `reporter02` | `reporter02` | Prof. Mateo Lim | Faculty / Staff |
| `reporter03` | `reporter03` | Elena Bautista | Student |
| `reporter04` | `reporter04` | Noel Aquino | Faculty / Staff |
| `reporter05` | `reporter05` | Sofia Mercado | Student |
| `reporter06` | `reporter06` | Rosa Diaz | Faculty / Staff |
| `reporter07` | `reporter07` | Kevin Ocampo | Student |
| `reporter08` | `reporter08` | Marites Soriano | Reporter |

---

## Tech Stack

- **Framework**: React 19, TypeScript, TanStack Start / TanStack Router / TanStack Query
- **Styling & UI**: Tailwind CSS v4, Radix UI primitives, Lucide Icons, Recharts
- **Database & Auth**: Supabase (PostgreSQL + Auth) with local workspace persistence fallback
- **Testing & Tooling**: Vite, Vitest, ESLint, Prettier
- **Hosting**: Vercel

---

## Project Structure

```text
src/
├── components/         # Workspace shell, UI primitives, and role-specific pages
│   ├── admin-pages.tsx       # Users, Personnel, Locations, Analytics, Logs, Settings, Notifications
│   ├── dashboard-pages.tsx   # Role-tailored Bento dashboards
│   ├── issue-pages.tsx       # Issue Reports, Issue Detail, Matching, Assignments
│   ├── maintenance-pages.tsx # Maintenance Tracking & task updates
│   ├── reporter-pages.tsx    # Report submission & My Reports
│   ├── profile-page.tsx      # My Profile & avatar management
│   └── login-page.tsx        # Sign-in screen
├── context/            # FacilityProvider state store & localStorage sync
├── lib/                # Domain model, matching algorithm, triage logic, metadata
├── routes/             # TanStack file-based routes
└── test/               # Vitest unit & routing tests
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Run in development

```bash
npm run dev
```

### 3. Run checks and build

```bash
npx tsc --noEmit
npm test
npm run build
```

### 4. Seed Supabase (optional)

If using a Supabase PostgreSQL instance, run [supabase_seed_live_reports.sql](supabase_seed_live_reports.sql) in the Supabase **SQL Editor** to populate personnel (`PER-001`–`PER-008`), campus locations, categories, maintenance/reporter accounts, 18 sample reports, timelines, progress notes, feedbacks, and notifications.
