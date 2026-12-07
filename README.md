# SmartFacility

SmartFacility is a campus maintenance demo. It gives students and staff a place to report facility problems, helps facility administrators assign work, and lets maintenance personnel track repairs through to completion.

## How the system works

1. **Report a problem:** A student or staff member describes the issue and its location.
2. **Review and assign:** A facility administrator reviews reports and assigns work. The personnel matching feature ranks technicians using skills, availability, workload, location, and past resolutions.
3. **Complete the repair:** The assigned technician updates the work status and can add progress notes or completion details.
4. **Follow up:** The reporter can view the report and provide feedback after it is resolved. Administrators can use dashboards and reports to review maintenance activity.

Typical report statuses are **Pending**, **Assigned**, **In Progress**, and **Resolved**. Reports may also be **Rejected**.

## Who uses it?

- **Reporters:** Submit facility issues, check their reports, and give feedback on completed work.
- **Facility administrators:** Review reports, assign technicians, and monitor maintenance work and reporting information.
- **System administrators:** Manage users, facilities, personnel, settings, and system logs.
- **Maintenance personnel:** View assigned tasks, update their status, and add progress information.

## Run the demo

You need Node.js and npm installed.

```bash
npm install
npm run dev
```

Open the local address printed in the terminal. Use one of the demo accounts below to sign in. These shared demo credentials are for local testing only, not for a production deployment.

### Administrator accounts

| Role | Username | Password |
| :--- | :--- | :--- |
| System administrator | `sysadmin` | `sysadmin` |
| Facility administrator | `admin` | `admin` |

### Maintenance accounts

The maintenance usernames and passwords follow the same pattern: `maintenance01` through `maintenance08`. For example, use `maintenance01` as both the username and password.

| Username | Technician | Specialization | Base location |
| :--- | :--- | :--- | :--- |
| `maintenance01` | Juan Dela Cruz | Electrician | Building A |
| `maintenance02` | Pedro Santos | General Maintenance | Building B |
| `maintenance03` | Mark Reyes | Electrician | Building C |
| `maintenance04` | Ana Villanueva | Plumber | Building B |
| `maintenance05` | Carlo Mendoza | HVAC Technician | Building C |
| `maintenance06` | Liza Ramos | IT Technician | Computer Laboratory |
| `maintenance07` | Ramon Garcia | Carpenter | Building A |
| `maintenance08` | Grace Flores | Cleaning Personnel | School Canteen |

### Reporter accounts

Reporter usernames and passwords also follow the same pattern: `reporter01` through `reporter08`. For example, use `reporter01` as both the username and password.

| Username | Name | Account type |
| :--- | :--- | :--- |
| `reporter01` | Camille Navarro | Student |
| `reporter02` | Prof. Mateo Lim | Faculty / Staff |
| `reporter03` | Elena Bautista | Student |
| `reporter04` | Noel Aquino | Faculty / Staff |
| `reporter05` | Sofia Mercado | Student |
| `reporter06` | Rosa Diaz | Faculty / Staff |
| `reporter07` | Kevin Ocampo | Student |
| `reporter08` | Marites Soriano | Reporter |

## How demo data and sign-in work

The current application uses built-in demo accounts and keeps shared demo application data in the browser's local storage. This is useful for trying the prototype, but it is not a production authentication or shared database setup. Demo changes are stored in that browser and are not automatically shared with other users.

Supabase client and server-authentication helpers are present in the code, but the current sign-in and report data flows do not use Supabase. The generated Supabase database types currently contain no application tables. The SQL seed file sometimes referenced in earlier documentation is not included in this repository, so there is no seed script to run here.

## Technology

- **Application:** React 19, TypeScript, TanStack Start, TanStack Router, and TanStack Query
- **UI:** Tailwind CSS v4, Radix UI, Lucide icons, and Recharts
- **Development and tests:** Vite, Vitest, ESLint, and Prettier
- **Integration scaffolding:** Supabase JS client and server-side authentication helpers

## Project layout

```text
src/
├── components/   # Shared interface and role-specific screens
├── context/      # Shared demo state and browser storage
├── lib/          # Facility-care data types and application logic
├── routes/       # URL routes managed by TanStack Router
└── test/          # Automated tests
```

## Useful commands

```bash
npm run dev       # Start the local development server
npm test          # Run the test suite
npm run lint      # Check code style and common issues
npm run build     # Build the application
```
