# SmartFacility

# PROJECT: SMART SCHOOL FACILITY ISSUE REPORTING AND MANAGEMENT SYSTEM

Build a complete, modern, responsive frontend web application for a thesis project titled:

**"Development of an Intelligent School Facility Issue Reporting Support with Matching Algorithm and Status Tracking"**

The application will be used by a school community to report facility problems, intelligently recommend appropriate maintenance personnel, manage assignments, and monitor issue resolution.

## 1. TECHNOLOGY AND DEVELOPMENT REQUIREMENTS

- Use React + TypeScript.
- Use Tailwind CSS and shadcn/ui components.
- Use Lucide React icons.
- Use reusable components and a clean folder structure.
- Use React Router for navigation.
- Use mock data and localStorage for frontend demonstration.
- Do NOT implement a real backend, database, authentication API, or actual AI service.
- All functionality must be simulated on the frontend.
- Structure the application so a backend and matching algorithm can be integrated later.
- Ensure all pages, buttons, tables, filters, dialogs, and forms work.
- Make the application fully responsive for desktop, tablet, and mobile.

## 2. DESIGN SYSTEM

Create a professional school management SaaS interface.

Visual direction:
- Clean, modern, minimal, and professional.
- Primary color: Navy blue (#1E3A5F).
- Secondary color: Blue (#2563EB).
- Background: Light gray (#F8FAFC).
- White cards with subtle borders and soft shadows.
- Use rounded corners, consistent spacing, and readable typography.
- Use Lucide icons instead of excessive illustrations.
- Use consistent status badges:
  - Pending: Yellow
  - Assigned: Blue
  - In Progress: Purple
  - Resolved: Green
  - Rejected: Red

Create a collapsible sidebar, top navigation bar, notification icon, user profile menu, and breadcrumb navigation.

Application name: **FacilityCare**

Include a simple FacilityCare logo using a building or maintenance icon.

## 3. USER ROLES AND INTERFACES

Create four frontend user roles:

1. Administrator
2. Maintenance Personnel
3. Student
4. Teacher / Staff

Provide a demonstration login screen with role-based demo accounts. Users can select a role or use predefined demo credentials. No real authentication is necessary.

Each role must have its own dashboard and navigation.

## 4. ADMINISTRATOR DASHBOARD

Create a comprehensive dashboard containing:

Summary cards:
- Total Reports
- Pending Reports
- Assigned Issues
- In Progress
- Resolved Issues
- Available Maintenance Personnel

Dashboard charts:
- Reports by Category (bar chart)
- Issue Status Distribution (donut chart)
- Monthly Issue Reports (line chart)

Additional sections:
- Recent Issue Reports
- Urgent and High-Priority Issues
- Recently Assigned Personnel
- Personnel Availability Overview

Add a quick action button for reviewing new reports.

## 5. ISSUE REPORT MANAGEMENT

Create a complete issue management page with a searchable and filterable table.

Table columns:
- Report ID
- Issue Title
- Category
- Building / Location
- Reported By
- Priority
- Assigned Personnel
- Date Reported
- Status
- Actions

Issue categories:
- Electrical
- Plumbing
- Carpentry
- HVAC / Ventilation
- Furniture
- Cleaning and Sanitation
- Structural Damage
- Internet / Network
- Safety and Security
- Other

Priority levels:
- Low
- Medium
- High
- Urgent

Provide:
- Search by issue title or report ID.
- Filter by category, priority, date, and status.
- Sortable columns.
- Pagination.
- View report details.
- Edit report.
- Delete report with confirmation.
- Assign personnel.
- View matching recommendations.

## 6. INTELLIGENT PERSONNEL MATCHING INTERFACE

This is the main distinguishing feature of the thesis.

Create a dedicated Matching Recommendations page and integrate matching recommendations into the issue details page.

When an administrator opens an unassigned report, display a matching analysis panel.

Show:
- Report category and required expertise.
- Issue location.
- Issue priority.
- Recommended maintenance personnel.
- Matching percentage or score.
- Expertise compatibility.
- Personnel availability.
- Current workload.
- Location suitability.

Example matching result:

Issue: Broken Electrical Outlet

Recommended personnel:
- Juan Dela Cruz – 95% Match
- Pedro Santos – 82% Match
- Mark Reyes – 67% Match

Display the recommendations in ranked cards.

Include a visual matching score indicator and a breakdown of matching criteria.

Use this simulated weighted scoring model for frontend demonstration:

- Expertise Match: 40%
- Availability: 25%
- Workload: 20%
- Location Suitability: 15%

The scores must be generated consistently from the mock personnel data, not randomly every time the page renders.

Provide:
- View Personnel Profile.
- Assign Recommended Personnel.
- Manually Select Another Personnel.
- Confirm Assignment.

Clearly label this as a simulated matching recommendation. Keep the scoring logic in a separate utility module for future replacement with the actual thesis algorithm.

## 7. MAINTENANCE PERSONNEL MANAGEMENT

Create a personnel management page.

Display:
- Personnel Name
- Profile Image or Avatar
- Employee ID
- Specialization
- Skills
- Assigned Tasks
- Current Workload
- Availability
- Contact Information

Sample specializations:
- Electrician
- Plumber
- Carpenter
- General Maintenance
- HVAC Technician
- IT Technician
- Cleaning Personnel

Availability:
- Available
- Busy
- Unavailable

Include:
- Add Personnel
- Edit Personnel
- View Profile
- Manage Skills and Specializations
- Update Availability
- View Assigned Tasks

Create a personnel profile page showing their workload, completed tasks, active tasks, and assignment history.

## 8. ISSUE DETAILS AND STATUS TRACKING

When viewing an issue, show a complete report details page.

Include:
- Report ID
- Issue Title
- Description
- Category
- Priority
- Building
- Room / Specific Location
- Attached Image
- Reporter Information
- Assigned Personnel
- Date Submitted

Create a visual status timeline:

1. Report Submitted
2. Under Review
3. Personnel Assigned
4. Work in Progress
5. Issue Resolved

Display timestamps and notes for every status update.

Allow authorized administrators and assigned personnel to update the status.

Personnel should be able to add progress notes and upload resolution photos.

When an issue is resolved, display the resolution description and completion date.

## 9. STUDENT AND TEACHER / STAFF PORTAL

Create a simple, user-friendly reporter dashboard.

Dashboard summary:
- My Total Reports
- Pending
- In Progress
- Resolved

Create a prominent "Report a Facility Issue" button.

Issue submission form fields:
- Issue Title
- Issue Category
- Description
- Building
- Room Number / Specific Location
- Priority
- Upload Image
- Submit Report

Include validation, success notifications, and a confirmation screen.

After submission, generate a simulated report ID.

Create a "My Reports" page with:
- Report ID
- Issue Title
- Date Submitted
- Current Status
- Assigned Personnel
- View Details button

Reporters must be able to view the status timeline and resolution details of their own reports.

Include a feedback section for resolved reports with a 1–5 star rating and optional comments.

## 10. MAINTENANCE PERSONNEL PORTAL

Create a separate dashboard for maintenance personnel.

Summary cards:
- Assigned Tasks
- Pending Tasks
- In Progress
- Completed Tasks

Create a task list with priority badges and issue locations.

Personnel can:
- View assigned issue details.
- Accept or acknowledge assignments.
- Update status to In Progress.
- Add work progress notes.
- Upload completion photos.
- Submit a resolution description.
- Mark an issue as Resolved.

Personnel must only see their own assigned tasks.

## 11. NOTIFICATIONS

Create a notification center with simulated notifications for:

- New issue submitted.
- Personnel assigned.
- Assignment updated.
- Work started.
- Issue resolved.
- Report status changed.

Include unread indicators and mark-as-read functionality.

## 12. ADDITIONAL ADMINISTRATOR PAGES

Create these additional pages:

**A. Building and Location Management**
- Manage school buildings.
- Manage floors.
- Manage rooms.
- Add, edit, and delete locations.

**B. Reports and Analytics**
- Reports by category.
- Reports by building.
- Monthly report trends.
- Resolution time statistics.
- Personnel performance.
- Export reports as CSV (frontend implementation).

**C. User Management**
- Manage student, teacher, staff, and administrator accounts.
- View account details.
- Activate or deactivate demo accounts.

**D. Settings**
- School information.
- Issue categories.
- Priority configuration.
- Notification preferences.
- System profile.

## 13. SAMPLE DEMONSTRATION DATA

Populate the application with realistic school facility reports, including:

1. Broken electrical outlet – Building A, Room 204 – Urgent.
2. Leaking faucet – Building B, Comfort Room – Medium.
3. Broken classroom chair – Building A, Room 102 – Low.
4. Non-functional ceiling fan – Building C, Room 301 – High.
5. Damaged classroom ceiling – Building B, Room 205 – High.
6. Poor internet connection – Computer Laboratory – Medium.
7. Broken classroom door lock – Building C, Room 105 – High.
8. Clogged drainage – School Canteen – Medium.

Create realistic sample personnel with different specializations, availability statuses, workloads, and locations.

## 14. INTERACTION AND FUNCTIONALITY REQUIREMENTS

This must be a working frontend prototype, not a static UI mockup.

Implement:
- Functional sidebar navigation.
- Role-based dashboards.
- Working report submission.
- Dynamic issue lists.
- Working search and filters.
- Working personnel assignment.
- Simulated matching recommendations.
- Status updates and timeline tracking.
- Notification interactions.
- CRUD operations for demo records.
- Persistent frontend data using localStorage.
- Responsive layouts.
- Loading, empty, and error states.
- Confirmation dialogs and toast notifications.

All changes made during the demonstration should persist after refreshing the page using localStorage.

Ensure that updating a report in one interface reflects in the relevant other interfaces.

## 15. IMPORTANT DEVELOPMENT INSTRUCTIONS

Prioritize the frontend and user experience.

Do not waste implementation time building a real backend or complex authentication system.

Do not create dead buttons, non-functional links, or placeholder pages.

The matching algorithm must be represented through a realistic, explainable frontend simulation that can later be replaced by an actual algorithm.

Organize the project into reusable components, pages, hooks, mock data, and utility functions.

Make the final result look like a polished, production-quality school facility management SaaS application suitable for a Computer Science undergraduate thesis defense.

**Build the entire application, including all role-based interfaces and pages, rather than generating only a landing page or dashboard.**

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/42abec18-0346-47cd-9115-36a07ca2f3b1).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
