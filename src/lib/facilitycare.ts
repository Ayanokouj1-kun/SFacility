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

export type IssueCategory = (typeof issueCategories)[number];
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
    id: "FC-2026-008",
    title: "Broken electrical outlet",
    category: "Electrical",
    description: "The outlet beside the teacher's desk is loose and sparks when a charger is plugged in.",
    building: "Building A",
    location: "Room 204",
    priority: "Urgent",
    status: "Pending",
    reportedById: "USR-003",
    reportedBy: "Alejandra Cruz",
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
    reportedById: "USR-004",
    reportedBy: "Maria Santos",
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
    reportedById: "USR-003",
    reportedBy: "Alejandra Cruz",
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
    reportedById: "USR-004",
    reportedBy: "Maria Santos",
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
    reportedById: "USR-004",
    reportedBy: "Maria Santos",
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
    reportedById: "USR-003",
    reportedBy: "Alejandra Cruz",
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
    reportedById: "USR-004",
    reportedBy: "Maria Santos",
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
    reportedById: "USR-003",
    reportedBy: "Alejandra Cruz",
    reporterRole: "student",
    submittedAt: "2026-11-17T09:20:00.000Z",
    assignedPersonnelId: null,
    resolution: "",
    resolvedAt: null,
  }),
];

export const demoUsers: DemoUser[] = [
  { id: "USR-000", username: "sysadmin", password: "sysadmin", name: "System Administrator", email: "sysadmin@smartfacility.edu", role: "sys_admin", active: true, personnelId: null },
  { id: "USR-001", username: "admin", password: "admin", name: "Facility Administrator", email: "admin@smartfacility.edu", role: "admin", active: true, personnelId: null },
  { id: "USR-002", username: "juan.delacruz", password: "juan.delacruz", name: "Juan Dela Cruz", email: "juan.delacruz@smartfacility.edu", role: "maintenance", active: true, personnelId: "PER-001" },
  { id: "USR-003", username: "alejandra.cruz", password: "alejandra.cruz", name: "Alejandra Cruz", email: "alejandra.cruz@smartfacility.edu", role: "reporter", active: true, personnelId: null },
  { id: "USR-004", username: "maria.santos", password: "maria.santos", name: "Maria Santos", email: "maria.santos@smartfacility.edu", role: "reporter", active: true, personnelId: null },
  { id: "USR-005", username: "pedro.santos", password: "pedro.santos", name: "Pedro Santos", email: "pedro.santos@smartfacility.edu", role: "maintenance", active: true, personnelId: "PER-002" },
  { id: "USR-006", username: "ana.villanueva", password: "ana.villanueva", name: "Ana Villanueva", email: "ana.villanueva@smartfacility.edu", role: "maintenance", active: true, personnelId: "PER-004" },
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
  { id: "NTF-001", title: "Urgent report submitted", description: "Broken electrical outlet · Building A, Room 204", at: "2026-11-26T08:45:00.000Z", read: false, reportId: "FC-2026-008", kind: "New report" },
  { id: "NTF-002", title: "Assignment updated", description: "Leaking faucet assigned to Ana Villanueva", at: "2026-11-25T09:15:00.000Z", read: false, reportId: "FC-2026-007", kind: "Assignment" },
  { id: "NTF-003", title: "Issue resolved", description: "Broken classroom chair · Building A, Room 102", at: "2026-11-24T14:45:00.000Z", read: true, reportId: "FC-2026-006", kind: "Resolved" },
];

export const demoSystemLogs: SystemLogEntry[] = [
  { id: "LOG-001", at: "2026-11-26T08:45:00.000Z", actor: "Alejandra Cruz", actorRole: "reporter", action: "Report Submitted", target: "FC-2026-008", details: "Broken electrical outlet (Urgent) in Building A, Room 204", category: "Report" },
  { id: "LOG-002", at: "2026-11-25T11:15:00.000Z", actor: "Facility Administrator", actorRole: "admin", action: "Personnel Matched", target: "FC-2026-007", details: "Assigned Ana Villanueva (91% match score) via recommended matching", category: "Assignment" },
  { id: "LOG-003", at: "2026-11-25T11:00:00.000Z", actor: "Alejandra Cruz", actorRole: "reporter", action: "Feedback Submitted", target: "FC-2026-006", details: "Rated resolution 5/5 stars", category: "Report" },
  { id: "LOG-004", at: "2026-11-25T10:30:00.000Z", actor: "Ramon Garcia", actorRole: "maintenance", action: "Status Updated", target: "FC-2026-006", details: "Marked issue as Resolved", category: "Status" },
  { id: "LOG-005", at: "2026-11-24T16:45:00.000Z", actor: "Facility Administrator", actorRole: "admin", action: "Personnel Matched", target: "FC-2026-006", details: "Assigned Ramon Garcia (89% match score) via recommended matching", category: "Assignment" },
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