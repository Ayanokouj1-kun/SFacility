export const issueCategories = [
  "Electrical",
  "Plumbing",
  "Carpentry",
  "HVAC / Ventilation",
  "Furniture",
  "Cleaning and Sanitation",
  "Structural Damage",
  "Internet / Network",
  "Safety and Security",
  "Other",
] as const;

export const priorities = ["Low", "Medium", "High", "Urgent"] as const;
export const issueStatuses = ["Pending", "Assigned", "In Progress", "Resolved", "Rejected"] as const;
export const roles = [
  "sys_admin",
  "admin",
  "maintenance",
  "reporter",
  "student",
  "staff",
] as const;
export const availabilityValues = ["Available", "Busy", "Unavailable"] as const;

export type IssueCategory = (typeof issueCategories)[number] | (string & {});
export type Priority = (typeof priorities)[number];
export type IssueStatus = (typeof issueStatuses)[number];
export type Role = (typeof roles)[number];
export type Availability = (typeof availabilityValues)[number];

export interface TimelineEvent {
  status: IssueStatus;
  at: string;
  note: string;
  actor: string;
}

export interface ProgressNote {
  id: string;
  at: string;
  author: string;
  text: string;
  photo?: string;
}

export interface Feedback {
  rating: number;
  comment: string;
  at: string;
}

export interface AssignmentMeta {
  score: number;
  method: "recommended" | "auto" | "manual";
  reasons: string[];
  assignedAt: string;
}

export interface MatchingWeights {
  expertise: number;
  availability: number;
  workload: number;
  location: number;
  trackRecord: number;
}

export const defaultMatchingWeights: MatchingWeights = {
  expertise: 35,
  availability: 25,
  workload: 20,
  location: 10,
  trackRecord: 10,
};

export const SLA_TARGET_HOURS: Record<Priority, number> = {
  Urgent: 24,
  High: 48,
  Medium: 72,
  Low: 168,
};

export interface SlaInfo {
  targetHours: number;
  elapsedHours: number;
  remainingHours: number;
  progressPercent: number;
  status: "On Track" | "Due Soon" | "Overdue" | "Met" | "Closed Late" | "Closed";
  label: string;
}

export interface IssueReport {
  id: string;
  title: string;
  category: IssueCategory;
  description: string;
  building: string;
  location: string;
  priority: Priority;
  status: IssueStatus;
  reportedById: string;
  reportedBy: string;
  reporterRole: "student" | "staff";
  submittedAt: string;
  assignedPersonnelId: string | null;
  assignmentMeta?: AssignmentMeta | null;
  image: string | null;
  timeline: TimelineEvent[];
  progressNotes: ProgressNote[];
  resolution: string;
  resolvedAt: string | null;
  feedback: Feedback | null;
}

export interface Personnel {
  id: string;
  employeeId: string;
  name: string;
  specialization: string;
  skills: string[];
  availability: Availability;
  email: string;
  phone: string;
  baseLocation: string;
  capacity: number;
}

export interface DemoUser {
  id: string;
  username?: string;
  password?: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  personnelId: string | null;
  /** Base-64 data URL of the user's profile photo (stored locally for demo) */
  avatarUrl?: string | null;
}

export interface SchoolLocation {
  id: string;
  building: string;
  floor: string;
  room: string;
  label: string;
  facilityType?: string;
}

export function inferFacilityType(location: Pick<SchoolLocation, "building" | "room" | "facilityType">): string {
  if (location.facilityType) return location.facilityType;
  const text = `${location.building} ${location.room}`.toLowerCase();
  if (text.includes("lab")) return "Laboratory";
  if (text.includes("canteen") || text.includes("wash")) return "Dining & Sanitation";
  if (text.includes("comfort") || text.includes("restroom")) return "Restroom";
  if (text.includes("room")) return "Classroom";
  return "Campus Facility";
}

export interface DemoNotification {
  id: string;
  title: string;
  description: string;
  at: string;
  read: boolean;
  reportId: string | null;
  kind: "New report" | "Assignment" | "Progress" | "Resolved" | "Status";
}

export type SystemLogCategory = "Auth" | "Report" | "Assignment" | "Status" | "System";

export interface SystemLogEntry {
  id: string;
  at: string;
  actor: string;
  actorRole: Role;
  action: string;
  target: string;
  details: string;
  category: SystemLogCategory;
}

export interface FacilityState {
  role: Role;
  currentUserId: string | null;
  isAuthenticated: boolean;
  reports: IssueReport[];
  personnel: Personnel[];
  users: DemoUser[];
  locations: SchoolLocation[];
  notifications: DemoNotification[];
  systemLogs: SystemLogEntry[];
  settings: {
    schoolName: string;
    campus: string;
    emailNotifications: boolean;
    urgentAlerts: boolean;
    enabledCategories: IssueCategory[];
    customCategories?: string[];
    matchingWeights?: MatchingWeights;
  };
}

export const demoPersonnel: Personnel[] = [
  {
    id: "PER-001",
    employeeId: "FC-EMP-1042",
    name: "Juan Dela Cruz",
    specialization: "Electrician",
    skills: ["Electrical", "Safety inspection", "Wiring"],
    availability: "Available",
    email: "juan.delacruz@facilitycare.edu",
    phone: "+63 917 555 0142",
    baseLocation: "Building A",
    capacity: 5,
  },
  {
    id: "PER-002",
    employeeId: "FC-EMP-1047",
    name: "Pedro Santos",
    specialization: "General Maintenance",
    skills: ["Electrical", "Carpentry", "Safety inspection"],
    availability: "Busy",
    email: "pedro.santos@facilitycare.edu",
    phone: "+63 917 555 0147",
    baseLocation: "Building B",
    capacity: 5,
  },
  {
    id: "PER-003",
    employeeId: "FC-EMP-1083",
    name: "Mark Reyes",
    specialization: "Electrician",
    skills: ["Electrical", "Wiring", "Lighting"],
    availability: "Unavailable",
    email: "mark.reyes@facilitycare.edu",
    phone: "+63 917 555 0183",
    baseLocation: "Building C",
    capacity: 4,
  },
  {
    id: "PER-004",
    employeeId: "FC-EMP-1102",
    name: "Ana Villanueva",
    specialization: "Plumber",
    skills: ["Plumbing", "Drainage", "Water systems"],
    availability: "Available",
    email: "ana.villanueva@facilitycare.edu",
    phone: "+63 917 555 0202",
    baseLocation: "Building B",
    capacity: 5,
  },
  {
    id: "PER-005",
    employeeId: "FC-EMP-1116",
    name: "Carlo Mendoza",
    specialization: "HVAC Technician",
    skills: ["HVAC / Ventilation", "Fans", "Air conditioning"],
    availability: "Busy",
    email: "carlo.mendoza@facilitycare.edu",
    phone: "+63 917 555 0216",
    baseLocation: "Building C",
    capacity: 4,
  },
  {
    id: "PER-006",
    employeeId: "FC-EMP-1138",
    name: "Liza Ramos",
    specialization: "IT Technician",
    skills: ["Internet / Network", "Wi-Fi", "Computer labs"],
    availability: "Available",
    email: "liza.ramos@facilitycare.edu",
    phone: "+63 917 555 0238",
    baseLocation: "Computer Laboratory",
    capacity: 4,
  },
  {
    id: "PER-007",
    employeeId: "FC-EMP-1151",
    name: "Ramon Garcia",
    specialization: "Carpenter",
    skills: ["Carpentry", "Furniture", "Doors"],
    availability: "Available",
    email: "ramon.garcia@facilitycare.edu",
    phone: "+63 917 555 0251",
    baseLocation: "Building A",
    capacity: 5,
  },
  {
    id: "PER-008",
    employeeId: "FC-EMP-1194",
    name: "Grace Flores",
    specialization: "Cleaning Personnel",
    skills: ["Cleaning and Sanitation", "Drainage", "Waste management"],
    availability: "Busy",
    email: "grace.flores@facilitycare.edu",
    phone: "+63 917 555 0294",
    baseLocation: "School Canteen",
    capacity: 6,
  },
];

const offsetIso = (baseIso: string, hoursOffset: number): string => {
  const base = new Date(baseIso).getTime();
  return new Date((Number.isNaN(base) ? Date.now() : base) + hoursOffset * 3600000).toISOString();
};

const initialTimeline = (status: IssueStatus, submittedAt: string, resolvedAt: string | null): TimelineEvent[] => {
  const events: TimelineEvent[] = [
    { status: "Pending", at: submittedAt, note: "Issue report submitted for review.", actor: "System" },
  ];
  if (status !== "Pending") {
    events.push({ status: "Assigned", at: offsetIso(submittedAt, 2), note: "Maintenance personnel matched and assigned to this report.", actor: "FacilityCare Admin" });
  }
  if (status === "In Progress" || status === "Resolved") {
    events.push({ status: "In Progress", at: offsetIso(submittedAt, 6), note: "Work acknowledged and started on site.", actor: "Maintenance team" });
  }
  if (status === "Resolved") {
    events.push({ status: "Resolved", at: resolvedAt ?? offsetIso(submittedAt, 32), note: "Repair completed and verified.", actor: "Maintenance team" });
  }
  return events;
};

const createReport = (
  report: Omit<IssueReport, "timeline" | "progressNotes" | "image" | "feedback">,
): IssueReport => ({
  ...report,
  image: null,
  assignmentMeta: report.assignedPersonnelId
    ? {
        score: report.id === "FC-2026-007" ? 91 : report.id === "FC-2026-006" ? 89 : report.id === "FC-2026-005" ? 86 : report.id === "FC-2026-003" ? 93 : 82,
        method: "recommended",
        reasons: ["Matched specialization and campus zone"],
        assignedAt: offsetIso(report.submittedAt, 2),
      }
    : null,
  timeline: initialTimeline(report.status, report.submittedAt, report.resolvedAt),
  progressNotes: [],
  feedback: null,
});

export const demoReports: IssueReport[] = [
  createReport({
    id: "FC-2026-018",
    title: "Flickering fluorescent lights in hallway",
    category: "Electrical",
    description: "Three corridor light fixtures near the staircase flicker continuously and dim during morning assembly.",
    building: "Building A",
    location: "Room 204",
    priority: "High",
    status: "Pending",
    reportedById: "USR-012",
    reportedBy: "Elena Bautista",
    reporterRole: "student",
    submittedAt: "2026-11-28T07:40:00.000Z",
    assignedPersonnelId: null,
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-017",
    title: "Air conditioner dripping water onto lab desks",
    category: "HVAC / Ventilation",
    description: "Condensation is leaking from the split-type AC unit above workstation rows 3 and 4.",
    building: "Computer Laboratory",
    location: "Computer Lab 1",
    priority: "Urgent",
    status: "In Progress",
    reportedById: "USR-013",
    reportedBy: "Noel Aquino",
    reporterRole: "staff",
    submittedAt: "2026-11-27T09:15:00.000Z",
    assignedPersonnelId: "PER-005",
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-016",
    title: "Overflowing trash bins and wet wash floor",
    category: "Cleaning and Sanitation",
    description: "Waste bins near the handwashing station are full and water pooled near the entrance.",
    building: "School Canteen",
    location: "Wash area",
    priority: "Medium",
    status: "Assigned",
    reportedById: "USR-017",
    reportedBy: "Marites Soriano",
    reporterRole: "staff",
    submittedAt: "2026-11-26T11:20:00.000Z",
    assignedPersonnelId: "PER-008",
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-008",
    title: "Broken electrical outlet",
    category: "Electrical",
    description: "The outlet beside the teacher's desk is loose and sparks when a charger is plugged in.",
    building: "Building A",
    location: "Room 204",
    priority: "Urgent",
    status: "Pending",
    reportedById: "USR-010",
    reportedBy: "Camille Navarro",
    reporterRole: "student",
    submittedAt: "2026-11-26T08:45:00.000Z",
    assignedPersonnelId: null,
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-007",
    title: "Leaking faucet",
    category: "Plumbing",
    description: "The sink faucet continues dripping and water is pooling beneath the basin.",
    building: "Building B",
    location: "Comfort Room",
    priority: "Medium",
    status: "Assigned",
    reportedById: "USR-011",
    reportedBy: "Prof. Mateo Lim",
    reporterRole: "staff",
    submittedAt: "2026-11-25T07:25:00.000Z",
    assignedPersonnelId: "PER-004",
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-006",
    title: "Broken classroom chair",
    category: "Furniture",
    description: "One chair has a cracked rear leg and is unsafe to use during class.",
    building: "Building A",
    location: "Room 102",
    priority: "Low",
    status: "Resolved",
    reportedById: "USR-010",
    reportedBy: "Camille Navarro",
    reporterRole: "student",
    submittedAt: "2026-11-22T06:45:00.000Z",
    assignedPersonnelId: "PER-007",
    resolution: "Replaced the damaged rear leg and checked the chair for stability.",
    resolvedAt: "2026-11-24T14:45:00.000Z",
  }),
  createReport({
    id: "FC-2026-005",
    title: "Non-functional ceiling fan",
    category: "HVAC / Ventilation",
    description: "The ceiling fan does not turn on, making the room uncomfortable in afternoon classes.",
    building: "Building C",
    location: "Room 301",
    priority: "High",
    status: "In Progress",
    reportedById: "USR-011",
    reportedBy: "Prof. Mateo Lim",
    reporterRole: "staff",
    submittedAt: "2026-11-21T05:50:00.000Z",
    assignedPersonnelId: "PER-005",
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-004",
    title: "Damaged classroom ceiling",
    category: "Structural Damage",
    description: "A ceiling panel is sagging near the windows after last night's rain.",
    building: "Building B",
    location: "Room 205",
    priority: "High",
    status: "Pending",
    reportedById: "USR-015",
    reportedBy: "Rosa Diaz",
    reporterRole: "staff",
    submittedAt: "2026-11-20T10:05:00.000Z",
    assignedPersonnelId: null,
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-003",
    title: "Poor internet connection",
    category: "Internet / Network",
    description: "Wireless access drops repeatedly across the computer lab during online lessons.",
    building: "Computer Laboratory",
    location: "Computer Lab 1",
    priority: "Medium",
    status: "Assigned",
    reportedById: "USR-014",
    reportedBy: "Sofia Mercado",
    reporterRole: "student",
    submittedAt: "2026-11-19T07:30:00.000Z",
    assignedPersonnelId: "PER-006",
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-002",
    title: "Broken classroom door lock",
    category: "Safety and Security",
    description: "The classroom door lock sticks and does not latch securely after use.",
    building: "Building C",
    location: "Room 105",
    priority: "High",
    status: "In Progress",
    reportedById: "USR-011",
    reportedBy: "Prof. Mateo Lim",
    reporterRole: "staff",
    submittedAt: "2026-11-18T11:40:00.000Z",
    assignedPersonnelId: "PER-001",
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-001",
    title: "Clogged drainage",
    category: "Cleaning and Sanitation",
    description: "Water drains slowly from the floor drain near the canteen wash area.",
    building: "School Canteen",
    location: "Wash area",
    priority: "Medium",
    status: "Pending",
    reportedById: "USR-016",
    reportedBy: "Kevin Ocampo",
    reporterRole: "student",
    submittedAt: "2026-11-17T09:20:00.000Z",
    assignedPersonnelId: null,
    resolution: "",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-015",
    title: "Loose whiteboard mount",
    category: "Furniture",
    description: "The lower bracket of the front whiteboard pulled away from the wall.",
    building: "Building B",
    location: "Room 205",
    priority: "Medium",
    status: "Resolved",
    reportedById: "USR-015",
    reportedBy: "Rosa Diaz",
    reporterRole: "staff",
    submittedAt: "2026-10-28T08:15:00.000Z",
    assignedPersonnelId: "PER-007",
    resolution: "Re-anchored the whiteboard bracket with heavy-duty wall plugs.",
    resolvedAt: "2026-10-29T15:10:00.000Z",
  }),
  createReport({
    id: "FC-2026-014",
    title: "Switch port failure on row 2",
    category: "Internet / Network",
    description: "Six desktop PCs in row 2 show no network link on the wall Ethernet jacks.",
    building: "Computer Laboratory",
    location: "Computer Lab 1",
    priority: "High",
    status: "Resolved",
    reportedById: "USR-013",
    reportedBy: "Noel Aquino",
    reporterRole: "staff",
    submittedAt: "2026-10-14T10:00:00.000Z",
    assignedPersonnelId: "PER-006",
    resolution: "Replaced faulty patch cables and re-terminated port 14 on the lab switch.",
    resolvedAt: "2026-10-15T11:30:00.000Z",
  }),
  createReport({
    id: "FC-2026-013",
    title: "Broken window latch",
    category: "Safety and Security",
    description: "Sliding window latch cannot lock from the inside.",
    building: "Building A",
    location: "Room 102",
    priority: "Medium",
    status: "Resolved",
    reportedById: "USR-012",
    reportedBy: "Elena Bautista",
    reporterRole: "student",
    submittedAt: "2026-09-22T09:10:00.000Z",
    assignedPersonnelId: "PER-002",
    resolution: "Installed replacement sliding window latch and tested alignment.",
    resolvedAt: "2026-09-23T14:00:00.000Z",
  }),
  createReport({
    id: "FC-2026-012",
    title: "Low water pressure in restroom",
    category: "Plumbing",
    description: "Two sinks have weak water flow during peak recess hours.",
    building: "Building B",
    location: "Comfort Room",
    priority: "Low",
    status: "Resolved",
    reportedById: "USR-014",
    reportedBy: "Sofia Mercado",
    reporterRole: "student",
    submittedAt: "2026-09-08T13:20:00.000Z",
    assignedPersonnelId: "PER-004",
    resolution: "Cleaned clogged aerators and opened the main isolation valve fully.",
    resolvedAt: "2026-09-09T10:45:00.000Z",
  }),
  createReport({
    id: "FC-2026-011",
    title: "Duplicate breaker trip request",
    category: "Electrical",
    description: "Reported breaker trip that was already resolved under an earlier ticket.",
    building: "Building C",
    location: "Room 301",
    priority: "Low",
    status: "Rejected",
    reportedById: "USR-016",
    reportedBy: "Kevin Ocampo",
    reporterRole: "student",
    submittedAt: "2026-08-19T14:05:00.000Z",
    assignedPersonnelId: null,
    resolution: "Duplicate report; electrical load was balanced on prior inspection.",
    resolvedAt: null,
  }),
  createReport({
    id: "FC-2026-010",
    title: "Exhaust hood grease buildup",
    category: "Cleaning and Sanitation",
    description: "Canteen kitchen exhaust hood filter requires deep degreasing.",
    building: "School Canteen",
    location: "Wash area",
    priority: "Medium",
    status: "Resolved",
    reportedById: "USR-017",
    reportedBy: "Marites Soriano",
    reporterRole: "staff",
    submittedAt: "2026-07-24T08:30:00.000Z",
    assignedPersonnelId: "PER-008",
    resolution: "Deep-cleaned exhaust hood filters and sanitized surrounding wall tiles.",
    resolvedAt: "2026-07-25T16:00:00.000Z",
  }),
  createReport({
    id: "FC-2026-009",
    title: "Cracked floor tile near doorway",
    category: "Structural Damage",
    description: "One ceramic floor tile near the doorway is cracked and slightly raised.",
    building: "Building C",
    location: "Room 105",
    priority: "Medium",
    status: "Resolved",
    reportedById: "USR-015",
    reportedBy: "Rosa Diaz",
    reporterRole: "staff",
    submittedAt: "2026-06-15T10:15:00.000Z",
    assignedPersonnelId: "PER-002",
    resolution: "Removed cracked tile, leveled mortar bed, and installed replacement tile.",
    resolvedAt: "2026-06-17T11:20:00.000Z",
  }),
];

export const demoUsers: DemoUser[] = [
  { id: "USR-000", username: "sysadmin", password: "sysadmin", name: "System Administrator", email: "sysadmin@fs.ph", role: "sys_admin", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("sysadmin") },
  { id: "USR-001", username: "admin", password: "admin", name: "Facility Administrator", email: "admin@fs.ph", role: "admin", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("admin") },
  { id: "USR-002", username: "maintenance01", password: "maintenance01", name: "Juan Dela Cruz", email: "maintenance01@fs.ph", role: "maintenance", active: true, personnelId: "PER-001", avatarUrl: defaultAvatarUrl("maintenance01") },
  { id: "USR-003", username: "maintenance02", password: "maintenance02", name: "Pedro Santos", email: "maintenance02@fs.ph", role: "maintenance", active: true, personnelId: "PER-002", avatarUrl: defaultAvatarUrl("maintenance02") },
  { id: "USR-004", username: "maintenance03", password: "maintenance03", name: "Mark Reyes", email: "maintenance03@fs.ph", role: "maintenance", active: true, personnelId: "PER-003", avatarUrl: defaultAvatarUrl("maintenance03") },
  { id: "USR-005", username: "maintenance04", password: "maintenance04", name: "Ana Villanueva", email: "maintenance04@fs.ph", role: "maintenance", active: true, personnelId: "PER-004", avatarUrl: defaultAvatarUrl("maintenance04") },
  { id: "USR-006", username: "maintenance05", password: "maintenance05", name: "Carlo Mendoza", email: "maintenance05@fs.ph", role: "maintenance", active: true, personnelId: "PER-005", avatarUrl: defaultAvatarUrl("maintenance05") },
  { id: "USR-007", username: "maintenance06", password: "maintenance06", name: "Liza Ramos", email: "maintenance06@fs.ph", role: "maintenance", active: true, personnelId: "PER-006", avatarUrl: defaultAvatarUrl("maintenance06") },
  { id: "USR-008", username: "maintenance07", password: "maintenance07", name: "Ramon Garcia", email: "maintenance07@fs.ph", role: "maintenance", active: true, personnelId: "PER-007", avatarUrl: defaultAvatarUrl("maintenance07") },
  { id: "USR-009", username: "maintenance08", password: "maintenance08", name: "Grace Flores", email: "maintenance08@fs.ph", role: "maintenance", active: true, personnelId: "PER-008", avatarUrl: defaultAvatarUrl("maintenance08") },
  { id: "USR-010", username: "reporter01", password: "reporter01", name: "Camille Navarro", email: "reporter01@fs.ph", role: "student", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("reporter01") },
  { id: "USR-011", username: "reporter02", password: "reporter02", name: "Prof. Mateo Lim", email: "reporter02@fs.ph", role: "staff", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("reporter02") },
  { id: "USR-012", username: "reporter03", password: "reporter03", name: "Elena Bautista", email: "reporter03@fs.ph", role: "student", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("reporter03") },
  { id: "USR-013", username: "reporter04", password: "reporter04", name: "Noel Aquino", email: "reporter04@fs.ph", role: "staff", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("reporter04") },
  { id: "USR-014", username: "reporter05", password: "reporter05", name: "Sofia Mercado", email: "reporter05@fs.ph", role: "student", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("reporter05") },
  { id: "USR-015", username: "reporter06", password: "reporter06", name: "Rosa Diaz", email: "reporter06@fs.ph", role: "staff", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("reporter06") },
  { id: "USR-016", username: "reporter07", password: "reporter07", name: "Kevin Ocampo", email: "reporter07@fs.ph", role: "student", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("reporter07") },
  { id: "USR-017", username: "reporter08", password: "reporter08", name: "Marites Soriano", email: "reporter08@fs.ph", role: "reporter", active: true, personnelId: null, avatarUrl: defaultAvatarUrl("reporter08") },
];

export const demoLocations: SchoolLocation[] = [
  { id: "LOC-001", building: "Building A", floor: "2nd floor", room: "204", label: "Building A · Room 204" },
  { id: "LOC-002", building: "Building A", floor: "1st floor", room: "102", label: "Building A · Room 102" },
  { id: "LOC-003", building: "Building B", floor: "2nd floor", room: "205", label: "Building B · Room 205" },
  { id: "LOC-004", building: "Building B", floor: "Ground floor", room: "Comfort Room", label: "Building B · Comfort Room" },
  { id: "LOC-005", building: "Building C", floor: "3rd floor", room: "301", label: "Building C · Room 301" },
  { id: "LOC-006", building: "Building C", floor: "1st floor", room: "105", label: "Building C · Room 105" },
  { id: "LOC-007", building: "Computer Laboratory", floor: "2nd floor", room: "Computer Lab 1", label: "Computer Laboratory · Lab 1" },
  { id: "LOC-008", building: "School Canteen", floor: "Ground floor", room: "Wash area", label: "School Canteen · Wash area" },
];

export const demoNotifications: DemoNotification[] = [
  { id: "NTF-001", title: "Urgent report submitted", description: "Air conditioner dripping water onto lab desks · Computer Laboratory", at: "2026-11-27T09:15:00.000Z", read: false, reportId: "FC-2026-017", kind: "New report" },
  { id: "NTF-002", title: "Urgent electrical hazard", description: "Broken electrical outlet · Building A, Room 204", at: "2026-11-26T08:45:00.000Z", read: false, reportId: "FC-2026-008", kind: "New report" },
  { id: "NTF-003", title: "Assignment updated", description: "Overflowing trash bins assigned to Grace Flores", at: "2026-11-26T12:00:00.000Z", read: false, reportId: "FC-2026-016", kind: "Assignment" },
  { id: "NTF-004", title: "Assignment updated", description: "Leaking faucet assigned to Ana Villanueva", at: "2026-11-25T09:15:00.000Z", read: true, reportId: "FC-2026-007", kind: "Assignment" },
  { id: "NTF-005", title: "Issue resolved", description: "Broken classroom chair · Building A, Room 102", at: "2026-11-24T14:45:00.000Z", read: true, reportId: "FC-2026-006", kind: "Resolved" },
];

export const demoSystemLogs: SystemLogEntry[] = [
  { id: "LOG-001", at: "2026-11-28T07:40:00.000Z", actor: "Elena Bautista", actorRole: "student", action: "Report Submitted", target: "FC-2026-018", details: "Flickering fluorescent lights in hallway (High) in Building A, Room 204", category: "Report" },
  { id: "LOG-002", at: "2026-11-27T11:30:00.000Z", actor: "Carlo Mendoza", actorRole: "maintenance", action: "Status Updated", target: "FC-2026-017", details: "Moved AC condensation repair to In Progress", category: "Status" },
  { id: "LOG-003", at: "2026-11-26T08:45:00.000Z", actor: "Camille Navarro", actorRole: "student", action: "Report Submitted", target: "FC-2026-008", details: "Broken electrical outlet (Urgent) in Building A, Room 204", category: "Report" },
  { id: "LOG-004", at: "2026-11-25T11:15:00.000Z", actor: "Facility Administrator", actorRole: "admin", action: "Personnel Matched", target: "FC-2026-007", details: "Assigned Ana Villanueva (91% match score) via recommended matching", category: "Assignment" },
  { id: "LOG-005", at: "2026-11-24T14:45:00.000Z", actor: "Ramon Garcia", actorRole: "maintenance", action: "Status Updated", target: "FC-2026-006", details: "Marked issue as Resolved", category: "Status" },
  { id: "LOG-006", at: "2026-11-18T17:40:00.000Z", actor: "Juan Dela Cruz", actorRole: "maintenance", action: "Status Updated", target: "FC-2026-002", details: "Acknowledged assignment and moved to In Progress", category: "Status" },
  { id: "LOG-007", at: "2026-11-17T08:00:00.000Z", actor: "System Administrator", actorRole: "sys_admin", action: "Settings Configured", target: "Matching Engine", details: "Initialized 5-factor matching weights (35/25/20/10/10)", category: "System" },
];

export function makeDemoState(): FacilityState {
  return {
    role: "admin",
    currentUserId: null,
    isAuthenticated: false,
    reports: demoReports,
    personnel: demoPersonnel,
    users: demoUsers,
    locations: demoLocations,
    notifications: demoNotifications,
    systemLogs: demoSystemLogs,
    settings: {
      schoolName: "Northfield Learning Academy",
      campus: "Main campus",
      emailNotifications: true,
      urgentAlerts: true,
      enabledCategories: [...issueCategories],
      matchingWeights: { ...defaultMatchingWeights },
    },
  };
}

export function formatDurationHours(hours: number): string {
  const abs = Math.abs(hours);
  if (abs < 1) return `${Math.max(1, Math.round(abs * 60))}m`;
  if (abs < 24) return `${Math.round(abs)}h`;
  const days = Math.floor(abs / 24);
  const rem = Math.round(abs % 24);
  return rem > 0 ? `${days}d ${rem}h` : `${days}d`;
}

export function getSlaInfo(report: IssueReport, nowMs = Date.now()): SlaInfo {
  const targetHours = SLA_TARGET_HOURS[report.priority];
  const startMs = new Date(report.submittedAt).getTime();
  const safeStart = Number.isNaN(startMs) ? nowMs : startMs;

  if (report.status === "Rejected") {
    return {
      targetHours,
      elapsedHours: 0,
      remainingHours: 0,
      progressPercent: 100,
      status: "Closed",
      label: "Closed (Rejected)",
    };
  }

  if (report.status === "Resolved") {
    const endMs = report.resolvedAt ? new Date(report.resolvedAt).getTime() : nowMs;
    const elapsedHours = Math.max(0.1, (endMs - safeStart) / 3600000);
    const met = elapsedHours <= targetHours;
    return {
      targetHours,
      elapsedHours,
      remainingHours: targetHours - elapsedHours,
      progressPercent: Math.min(100, Math.round((elapsedHours / targetHours) * 100)),
      status: met ? "Met" : "Closed Late",
      label: met
        ? `Met SLA (${formatDurationHours(elapsedHours)} / ${formatDurationHours(targetHours)})`
        : `Resolved +${formatDurationHours(elapsedHours - targetHours)} past SLA`,
    };
  }

  const elapsedHours = Math.max(0, (nowMs - safeStart) / 3600000);
  const remainingHours = targetHours - elapsedHours;
  const progressPercent = Math.min(100, Math.round((elapsedHours / targetHours) * 100));

  if (remainingHours < 0) {
    return {
      targetHours,
      elapsedHours,
      remainingHours,
      progressPercent: 100,
      status: "Overdue",
      label: `Overdue by ${formatDurationHours(Math.abs(remainingHours))}`,
    };
  }

  if (remainingHours <= targetHours * 0.25) {
    return {
      targetHours,
      elapsedHours,
      remainingHours,
      progressPercent,
      status: "Due Soon",
      label: `${formatDurationHours(remainingHours)} left in SLA`,
    };
  }

  return {
    targetHours,
    elapsedHours,
    remainingHours,
    progressPercent,
    status: "On Track",
    label: `${formatDurationHours(remainingHours)} left (${formatDurationHours(targetHours)} SLA)`,
  };
}

export function formatDate(date: string, includeTime = false): string {
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "—";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(value);
}

export function defaultAvatarUrl(seed: string): string {
  const safeSeed = seed.trim() || "smartfacility";
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${encodeURIComponent(safeSeed)}&backgroundColor=e0e7ff,dbeafe,ede9fe`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function currentUser(state: FacilityState): DemoUser {
  return state.users.find((user) => user.id === state.currentUserId) ?? state.users[0] ?? {
    id: "USR-001",
    name: "Facility Administrator",
    email: "admin@facilitycare.edu",
    role: "admin",
    active: true,
    personnelId: null,
  };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{1,30}[a-z0-9]$/i;

export function nextUserId(users: DemoUser[]): string {
  const max = users.reduce((highest, user) => {
    const match = /^USR-(\d+)$/.exec(user.id);
    return match ? Math.max(highest, Number(match[1])) : highest;
  }, 0);
  return `USR-${String(max + 1).padStart(3, "0")}`;
}

export function normalizeAccount(user: DemoUser): DemoUser {
  const username = (user.username?.trim() ?? "").toLowerCase();
  return {
    ...user,
    id: user.id.trim(),
    username,
    password: user.password ?? "",
    name: user.name.trim().replace(/\s+/g, " "),
    email: user.email.trim().toLowerCase(),
    active: Boolean(user.active),
    personnelId: user.role === "maintenance" ? user.personnelId : null,
    avatarUrl: user.avatarUrl ?? null,
  };
}

export function reporterAffiliation(role: Role): "student" | "staff" {
  return role === "staff" ? "staff" : "student";
}

const OPEN_ASSIGNMENT_STATUSES = new Set<IssueStatus>(["Pending", "Assigned", "In Progress"]);

function personnelHasOpenWork(
  personnelId: string | null,
  reports: { assignedPersonnelId: string | null; status: IssueStatus }[] | undefined,
): boolean {
  if (!personnelId || !reports) return false;
  return reports.some(
    (report) => report.assignedPersonnelId === personnelId && OPEN_ASSIGNMENT_STATUSES.has(report.status),
  );
}

export function accountSaveError(
  draft: DemoUser,
  snapshot: {
    users: DemoUser[];
    personnel: { id: string }[];
    currentUserId: string | null;
    reports?: { assignedPersonnelId: string | null; status: IssueStatus }[];
  },
): string | null {
  const user = normalizeAccount(draft);
  const previous = snapshot.users.find((entry) => entry.id === user.id);
  if (user.name.length < 2) return "Full name must be at least 2 characters.";
  if (!user.username || !USERNAME_PATTERN.test(user.username)) {
    return "Username must be 3–32 characters and use letters, numbers, dots, underscores, or hyphens.";
  }
  if (!EMAIL_PATTERN.test(user.email)) return "Enter a valid email address.";
  if (!previous && !draft.password?.trim()) return "Password is required for a new account.";
  if ((user.password ?? "").trim().length < 4) return "Password must be at least 4 characters.";
  if (!roles.includes(user.role)) return "Choose a valid account role.";

  const usernameTaken = snapshot.users.some(
    (entry) => entry.id !== user.id && (entry.username ?? "").trim().toLowerCase() === user.username,
  );
  if (usernameTaken) return "That username is already in use.";

  const emailTaken = snapshot.users.some(
    (entry) => entry.id !== user.id && entry.email.trim().toLowerCase() === user.email,
  );
  if (emailTaken) return "That email is already in use.";

  if (user.role === "maintenance") {
    if (!user.personnelId) return "Maintenance accounts must be linked to a personnel record.";
    if (!snapshot.personnel.some((person) => person.id === user.personnelId)) return "Select a valid personnel record.";
    const alreadyLinked = snapshot.users.some((entry) => entry.id !== user.id && entry.personnelId === user.personnelId);
    if (alreadyLinked) return "That personnel record is already linked to another account.";
  }

  const releasingPersonnelId =
    previous?.role === "maintenance" &&
    previous.personnelId &&
    (user.role !== "maintenance" || !user.active || user.personnelId !== previous.personnelId)
      ? previous.personnelId
      : null;
  if (personnelHasOpenWork(releasingPersonnelId, snapshot.reports)) {
    return "Reassign this technician's open work orders before changing or deactivating the account.";
  }

  const activeSysAdmins = snapshot.users.filter((entry) => {
    if (entry.id === user.id) return user.role === "sys_admin" && user.active;
    return entry.role === "sys_admin" && entry.active;
  }).length;
  if (activeSysAdmins < 1) return "At least one active system administrator account is required.";
  if (snapshot.currentUserId === user.id && !user.active) {
    return "You cannot deactivate the account you are signed in with.";
  }
  if (snapshot.currentUserId === user.id && previous && previous.role !== user.role) {
    return "You cannot change the role of the account you are signed in with.";
  }
  return null;
}

export function accountDeleteError(
  userId: string,
  snapshot: {
    users: DemoUser[];
    currentUserId: string | null;
    reports?: { assignedPersonnelId: string | null; status: IssueStatus }[];
  },
): string | null {
  const target = snapshot.users.find((entry) => entry.id === userId);
  if (!target) return "Account not found.";
  if (snapshot.currentUserId === userId) {
    return "You cannot delete the account you are signed in with.";
  }
  if (target.role === "maintenance" && personnelHasOpenWork(target.personnelId, snapshot.reports)) {
    return "Reassign this technician's open work orders before deleting the account.";
  }
  if (target.role === "sys_admin") {
    const remainingActiveSysAdmins = snapshot.users.filter(
      (entry) => entry.id !== userId && entry.role === "sys_admin" && entry.active,
    ).length;
    if (remainingActiveSysAdmins < 1) {
      return "At least one active system administrator account is required.";
    }
  }
  return null;
}

export function findLoginAccount(users: DemoUser[], identifier: string): DemoUser | undefined {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) return undefined;
  return users.find((user) => {
    const username = user.username?.trim().toLowerCase() ?? "";
    const email = user.email.trim().toLowerCase();
    return username === normalized || email === normalized;
  });
}

export function loginFailure(user: DemoUser | undefined, password: string): string | null {
  if (!user || (user.password ?? "") !== password) return "Invalid credentials";
  if (!user.active) return "This account is inactive. Ask a system administrator to reactivate it.";
  return null;
}

const retiredSeedUsernames = new Set([
  "juan.delacruz",
  "alejandra.cruz",
  "maria.santos",
  "pedro.santos",
  "ana.villanueva",
]);

export function mergeSavedUsers(seedUsers: DemoUser[], savedUsers: DemoUser[] | undefined): DemoUser[] {
  const activeSaved = (savedUsers ?? []).filter(
    (user) => !retiredSeedUsernames.has((user.username ?? "").trim().toLowerCase()),
  );
  const savedById = new Map(activeSaved.map((user) => [user.id, user]));
  const mergedSeed = seedUsers.map((seedUser) => {
    const savedUser = savedById.get(seedUser.id);
    if (!savedUser) return seedUser;
    return normalizeAccount({
      ...seedUser,
      ...savedUser,
      id: seedUser.id,
      username: savedUser.username?.trim() || seedUser.username || "",
      password: savedUser.password || seedUser.password || "",
      name: savedUser.name?.trim() || seedUser.name,
      email: savedUser.email?.trim() || seedUser.email,
      role: savedUser.role === "reporter" && (seedUser.role === "student" || seedUser.role === "staff") && (savedUser.email.trim().toLowerCase() === seedUser.email.toLowerCase() || !savedUser.email.trim())
        ? seedUser.role
        : roles.includes(savedUser.role) ? savedUser.role : seedUser.role,
      active: typeof savedUser.active === "boolean" ? savedUser.active : seedUser.active,
      personnelId: savedUser.personnelId ?? seedUser.personnelId,
      avatarUrl: savedUser.avatarUrl ?? seedUser.avatarUrl ?? null,
    });
  });
  const custom = activeSaved
    .filter((user) => user.id && !seedUsers.some((seedUser) => seedUser.id === user.id))
    .map((user) => normalizeAccount({
      ...user,
      username: user.username?.trim() || user.email.split("@")[0] || user.id,
      password: user.password ?? "",
      personnelId: user.personnelId ?? null,
      avatarUrl: user.avatarUrl ?? null,
    }));
  return [...mergedSeed, ...custom];
}

function activeUser(users: DemoUser[], userId: string | null | undefined): DemoUser | undefined {
  if (!userId) return undefined;
  return users.find((user) => user.id === userId && user.active);
}

function pickSavedList<T>(keepLive: boolean, liveList: T[] | undefined, savedList: T[] | undefined, fallback: T[]): T[] {
  if (keepLive && liveList) return liveList;
  return Array.isArray(savedList) && savedList.length > 0 ? savedList : fallback;
}

/** Rebuild workspace state from storage without dropping a still-valid sign-in. */
export function restoreFacilityState(
  saved: Partial<FacilityState> | null | undefined,
  live: FacilityState | null,
  markerUserId: string | null,
): FacilityState {
  const defaults = makeDemoState();
  const mergedUsers = mergeSavedUsers(defaults.users, saved?.users);
  const createdDuringLoad = (live?.users ?? []).filter(
    (user) => !mergedUsers.some((entry) => entry.id === user.id),
  );
  const users = [...mergedUsers, ...createdDuringLoad];
  const liveUser = live?.isAuthenticated ? activeUser(users, live.currentUserId) : undefined;
  const savedUser = saved?.isAuthenticated ? activeUser(users, saved.currentUserId) : undefined;
  const markerUser = activeUser(users, markerUserId);
  const sessionUser = liveUser ?? savedUser ?? markerUser ?? null;
  const keepLiveSession = Boolean(liveUser);

  return {
    ...defaults,
    ...(saved ?? {}),
    users,
    reports: pickSavedList(keepLiveSession, live?.reports, saved?.reports, defaults.reports),
    personnel: pickSavedList(keepLiveSession, live?.personnel, saved?.personnel, defaults.personnel),
    locations: pickSavedList(keepLiveSession, live?.locations, saved?.locations, defaults.locations),
    notifications: pickSavedList(keepLiveSession, live?.notifications, saved?.notifications, defaults.notifications),
    systemLogs: pickSavedList(keepLiveSession, live?.systemLogs, saved?.systemLogs, defaults.systemLogs),
    settings: { ...defaults.settings, ...(keepLiveSession ? live?.settings : saved?.settings) },
    isAuthenticated: Boolean(sessionUser),
    currentUserId: sessionUser?.id ?? null,
    role: sessionUser?.role ?? defaults.role,
  };
}