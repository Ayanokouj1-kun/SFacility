import type { Availability, IssueCategory, IssueReport, Personnel } from "@/lib/facilitycare";

export interface MatchBreakdown {
  expertise: number;
  availability: number;
  workload: number;
  location: number;
  total: number;
}

export interface PersonnelMatch {
  personnel: Personnel;
  breakdown: MatchBreakdown;
}

const availabilityScore: Record<Availability, number> = {
  Available: 100,
  Busy: 55,
  Unavailable: 10,
};

const expertiseAliases: Record<IssueCategory, string[]> = {
  Electrical: ["electrical", "electrician", "wiring", "lighting"],
  Plumbing: ["plumbing", "plumber", "drainage", "water"],
  Carpentry: ["carpentry", "carpenter", "doors", "wood"],
  "HVAC / Ventilation": ["hvac", "ventilation", "fan", "air conditioning"],
  Furniture: ["furniture", "carpentry", "chair", "carpenter"],
  "Cleaning and Sanitation": ["cleaning", "sanitation", "drainage", "waste"],
  "Structural Damage": ["structural", "carpentry", "building", "safety inspection"],
  "Internet / Network": ["internet", "network", "wi-fi", "computer"],
  "Safety and Security": ["safety", "security", "doors", "lock", "carpentry"],
  Other: ["general maintenance", "safety inspection"],
};

function expertiseCompatibility(personnel: Personnel, category: IssueCategory): number {
  const terms = expertiseAliases[category] ?? [];
  const profile = [personnel.specialization, ...personnel.skills].join(" ").toLowerCase();
  const matchingTerms = terms.filter((term) => profile.includes(term));
  if (matchingTerms.length >= 2) return 100;
  if (matchingTerms.length === 1) return 82;
  return 35;
}

function workloadCompatibility(personnel: Personnel, reports: IssueReport[]): number {
  const activeTasks = reports.filter(
    (report) => report.assignedPersonnelId === personnel.id && report.status !== "Resolved" && report.status !== "Rejected",
  ).length;
  const capacity = Math.max(1, personnel.capacity);
  return Math.max(20, Math.round(100 - (activeTasks / capacity) * 80));
}

function locationCompatibility(personnel: Personnel, report: IssueReport): number {
  const base = personnel.baseLocation.toLowerCase();
  const building = report.building.toLowerCase();
  if (base === building) return 100;
  if (base.includes("building") && building.includes("building")) return 78;
  if (base.includes("canteen") && building.includes("canteen")) return 100;
  if (base.includes("computer") && building.includes("computer")) return 100;
  return 55;
}

export function getPersonnelMatches(report: IssueReport, personnel: Personnel[], reports: IssueReport[]): PersonnelMatch[] {
  return personnel
    .map((person) => {
      const expertise = expertiseCompatibility(person, report.category);
      const availability = availabilityScore[person.availability];
      const workload = workloadCompatibility(person, reports);
      const location = locationCompatibility(person, report);
      const total = Math.round(expertise * 0.4 + availability * 0.25 + workload * 0.2 + location * 0.15);
      return { personnel: person, breakdown: { expertise, availability, workload, location, total } };
    })
    .sort((first, second) => second.breakdown.total - first.breakdown.total || first.personnel.name.localeCompare(second.personnel.name));
}