import {
  defaultMatchingWeights,
  type Availability,
  type IssueCategory,
  type IssueReport,
  type MatchingWeights,
  type Personnel,
  type Priority,
} from "@/lib/facilitycare";

export interface MatchBreakdown {
  expertise: number;
  availability: number;
  workload: number;
  location: number;
  trackRecord: number;
  total: number;
}

export interface PersonnelMatch {
  personnel: Personnel;
  breakdown: MatchBreakdown;
  eligible: boolean;
  atCapacity: boolean;
  activeTasks: number;
  matchedSkills: string[];
  reasons: string[];
  warnings: string[];
}

export type MatchingPresetId = "balanced" | "urgent" | "fairness" | "proximity";

export const matchingPresets: Record<
  MatchingPresetId,
  { label: string; description: string; weights: MatchingWeights }
> = {
  balanced: {
    label: "Balanced (Default)",
    description: "Balances skill fit, availability, active workload, proximity, and past resolution quality.",
    weights: { ...defaultMatchingWeights },
  },
  urgent: {
    label: "Rapid Response",
    description: "Prioritizes immediate availability and expertise for urgent or safety-critical issues.",
    weights: { expertise: 35, availability: 35, workload: 15, location: 10, trackRecord: 5 },
  },
  fairness: {
    label: "Workload Fairness",
    description: "Distributes tasks evenly across capable technicians to prevent bottlenecks.",
    weights: { expertise: 30, availability: 20, workload: 35, location: 5, trackRecord: 10 },
  },
  proximity: {
    label: "Zone Proximity",
    description: "Favors technicians already stationed near the reported building or zone.",
    weights: { expertise: 30, availability: 20, workload: 15, location: 25, trackRecord: 10 },
  },
};

const availabilityScore: Record<Availability, number> = {
  Available: 100,
  Busy: 55,
  Unavailable: 0,
};

const priorityWeight: Record<Priority, number> = {
  Urgent: 1.4,
  High: 1.2,
  Medium: 1.0,
  Low: 0.8,
};

const expertiseAliases: Record<IssueCategory, string[]> = {
  Electrical: ["electrical", "electrician", "wiring", "lighting", "outlet", "breaker", "power", "lamp", "switch"],
  Plumbing: ["plumbing", "plumber", "drainage", "water", "faucet", "sink", "pipe", "toilet", "leak"],
  Carpentry: ["carpentry", "carpenter", "doors", "wood", "hinge", "frame", "window", "cabinet"],
  "HVAC / Ventilation": ["hvac", "ventilation", "fan", "air conditioning", "aircon", "ac", "cooling", "exhaust"],
  Furniture: ["furniture", "carpentry", "chair", "desk", "table", "carpenter", "cabinet", "bench"],
  "Cleaning and Sanitation": ["cleaning", "sanitation", "drainage", "waste", "janitorial", "spill", "clog"],
  "Structural Damage": ["structural", "carpentry", "building", "safety inspection", "ceiling", "wall", "roof", "crack"],
  "Internet / Network": ["internet", "network", "wi-fi", "wifi", "computer", "router", "lan", "it technician"],
  "Safety and Security": ["safety", "security", "doors", "lock", "safety inspection", "alarm", "gate", "hazard"],
  Other: ["general maintenance", "safety inspection", "repair"],
};

const zoneAdjacency: Record<string, string[]> = {
  "building a": ["building b", "computer laboratory"],
  "building b": ["building a", "building c", "school canteen"],
  "building c": ["building b", "computer laboratory"],
  "computer laboratory": ["building a", "building c"],
  "school canteen": ["building b", "building a"],
};

export function normalizeWeights(weights: MatchingWeights): MatchingWeights {
  const sum =
    weights.expertise + weights.availability + weights.workload + weights.location + weights.trackRecord;
  if (sum <= 0) return { ...defaultMatchingWeights };
  return {
    expertise: weights.expertise / sum,
    availability: weights.availability / sum,
    workload: weights.workload / sum,
    location: weights.location / sum,
    trackRecord: weights.trackRecord / sum,
  };
}

function expertiseCompatibility(
  personnel: Personnel,
  report: IssueReport,
): { score: number; matchedSkills: string[]; reason: string } {
  const categoryTerms = expertiseAliases[report.category] ?? [];
  const textTokens = `${report.title} ${report.description}`
    .toLowerCase()
    .split(/[^a-z0-9/]+/)
    .filter((token) => token.length >= 3);

  const profileLower = [personnel.specialization, ...personnel.skills].join(" ").toLowerCase();
  const matchedSkills = personnel.skills.filter((skill) => {
    const skillLower = skill.toLowerCase();
    return (
      skillLower.includes(report.category.toLowerCase()) ||
      categoryTerms.some((term) => skillLower.includes(term)) ||
      textTokens.some((token) => skillLower.includes(token))
    );
  });

  const matchingCategoryTerms = categoryTerms.filter((term) => profileLower.includes(term));
  const matchingTextTerms = textTokens.filter((token) => profileLower.includes(token));
  const specializationDirect =
    categoryTerms.some((term) => personnel.specialization.toLowerCase().includes(term)) ||
    personnel.specialization.toLowerCase().includes(report.category.toLowerCase());

  if (specializationDirect && (matchingCategoryTerms.length >= 2 || matchedSkills.length >= 2)) {
    return {
      score: 100,
      matchedSkills,
      reason: `Primary specialization (${personnel.specialization}) and ${matchedSkills.length || matchingCategoryTerms.length} skills match ${report.category}`,
    };
  }
  if (specializationDirect || matchingCategoryTerms.length >= 2) {
    return {
      score: 92,
      matchedSkills,
      reason: `Strong match via ${personnel.specialization}${matchedSkills.length ? ` (${matchedSkills.slice(0, 2).join(", ")})` : ""}`,
    };
  }
  if (matchingCategoryTerms.length === 1 || matchingTextTerms.length >= 1) {
    return {
      score: 76,
      matchedSkills,
      reason: `Cross-trained skill overlap for ${report.category}`,
    };
  }
  if (personnel.specialization.toLowerCase().includes("general")) {
    return {
      score: 58,
      matchedSkills,
      reason: "General maintenance coverage available as backup",
    };
  }
  return {
    score: 25,
    matchedSkills,
    reason: `No direct ${report.category} specialization on profile`,
  };
}

function workloadCompatibility(
  personnel: Personnel,
  reports: IssueReport[],
): { score: number; activeTasks: number; atCapacity: boolean; reason: string } {
  const activeReports = reports.filter(
    (report) =>
      report.assignedPersonnelId === personnel.id &&
      report.status !== "Resolved" &&
      report.status !== "Rejected",
  );
  const activeTasks = activeReports.length;
  const weightedLoad = activeReports.reduce(
    (sum, report) => sum + (priorityWeight[report.priority] ?? 1),
    0,
  );
  const capacity = Math.max(1, personnel.capacity);
  const atCapacity = activeTasks >= capacity;
  const utilization = weightedLoad / capacity;
  const score = atCapacity ? 10 : Math.max(15, Math.round(100 - utilization * 75));

  const reason = atCapacity
    ? `At full capacity (${activeTasks}/${capacity} active tasks)`
    : activeTasks === 0
      ? `Clear queue (0/${capacity} active tasks)`
      : `${activeTasks}/${capacity} active tasks`;

  return { score, activeTasks, atCapacity, reason };
}

function locationCompatibility(
  personnel: Personnel,
  report: IssueReport,
): { score: number; reason: string } {
  const base = personnel.baseLocation.trim().toLowerCase();
  const building = report.building.trim().toLowerCase();

  if (base === building || base.includes(building) || building.includes(base)) {
    return { score: 100, reason: `Stationed directly at ${report.building}` };
  }
  const adjacent = zoneAdjacency[base] ?? [];
  if (adjacent.some((zone) => building.includes(zone))) {
    return { score: 78, reason: `Adjacent zone (${personnel.baseLocation} → ${report.building})` };
  }
  if (base.includes("building") && building.includes("building")) {
    return { score: 68, reason: `Main academic building cluster (${personnel.baseLocation})` };
  }
  return { score: 50, reason: `Cross-campus dispatch from ${personnel.baseLocation}` };
}

function trackRecordCompatibility(
  personnel: Personnel,
  report: IssueReport,
  reports: IssueReport[],
): { score: number; reason: string } {
  const resolvedByPerson = reports.filter(
    (item) => item.assignedPersonnelId === personnel.id && item.status === "Resolved",
  );
  const sameCategoryResolved = resolvedByPerson.filter(
    (item) => item.category === report.category,
  ).length;
  const rated = resolvedByPerson.filter((item) => item.feedback && item.feedback.rating > 0);
  const avgRating = rated.length
    ? rated.reduce((sum, item) => sum + (item.feedback?.rating ?? 0), 0) / rated.length
    : null;

  if (resolvedByPerson.length === 0) {
    return { score: 75, reason: "Neutral baseline (no prior resolved history in demo)" };
  }

  let score = 72 + Math.min(16, sameCategoryResolved * 8 + resolvedByPerson.length * 3);
  if (avgRating !== null) {
    score = Math.round(score * 0.6 + (avgRating / 5) * 100 * 0.4);
  }
  score = Math.min(100, Math.max(40, score));

  const ratingLabel = avgRating !== null ? ` · ${avgRating.toFixed(1)}/5 avg rating` : "";
  return {
    score,
    reason: `${resolvedByPerson.length} resolved task${resolvedByPerson.length === 1 ? "" : "s"}${sameCategoryResolved ? ` (${sameCategoryResolved} in ${report.category})` : ""}${ratingLabel}`,
  };
}

export function getPersonnelMatches(
  report: IssueReport,
  personnel: Personnel[],
  reports: IssueReport[],
  weights: MatchingWeights = defaultMatchingWeights,
): PersonnelMatch[] {
  const normalized = normalizeWeights(weights);

  return personnel
    .map((person) => {
      const exp = expertiseCompatibility(person, report);
      const availScore = availabilityScore[person.availability];
      const work = workloadCompatibility(person, reports);
      const loc = locationCompatibility(person, report);
      const track = trackRecordCompatibility(person, report, reports);

      // Unavailable personnel cannot be recommended as primary matches even if weights favor expertise.
      const availabilityMultiplier = person.availability === "Unavailable" ? 0.45 : 1;
      // Urgent issues slightly favor immediately Available personnel over Busy ones.
      const urgentAvailabilityBonus =
        report.priority === "Urgent" && person.availability === "Available" ? 3 : 0;

      const rawTotal =
        exp.score * normalized.expertise +
        availScore * normalized.availability +
        work.score * normalized.workload +
        loc.score * normalized.location +
        track.score * normalized.trackRecord;

      const total = Math.min(
        100,
        Math.round(rawTotal * availabilityMultiplier + urgentAvailabilityBonus),
      );

      const eligible = person.availability !== "Unavailable" && !work.atCapacity;

      const reasons: string[] = [exp.reason, loc.reason, work.reason];
      if (person.availability === "Available") {
        reasons.push("Currently available for dispatch");
      }
      if (track.score >= 82) {
        reasons.push(track.reason);
      }

      const warnings: string[] = [];
      if (person.availability === "Unavailable") {
        warnings.push("Marked Unavailable — override required to assign");
      } else if (person.availability === "Busy") {
        warnings.push("Currently Busy on active assignments");
      }
      if (work.atCapacity) {
        warnings.push(`At maximum capacity (${work.activeTasks}/${person.capacity} tasks)`);
      }

      return {
        personnel: person,
        breakdown: {
          expertise: exp.score,
          availability: availScore,
          workload: work.score,
          location: loc.score,
          trackRecord: track.score,
          total,
        },
        eligible,
        atCapacity: work.atCapacity,
        activeTasks: work.activeTasks,
        matchedSkills: exp.matchedSkills,
        reasons,
        warnings,
      };
    })
    .sort((first, second) => {
      if (first.eligible !== second.eligible) return first.eligible ? -1 : 1;
      if (second.breakdown.total !== first.breakdown.total) {
        return second.breakdown.total - first.breakdown.total;
      }
      if (first.activeTasks !== second.activeTasks) {
        return first.activeTasks - second.activeTasks;
      }
      return first.personnel.name.localeCompare(second.personnel.name);
    });
}

export interface AutoMatchResult {
  reportId: string;
  personnelId: string;
  personnelName: string;
  score: number;
  reasons: string[];
}

export function planBatchAutoMatches(
  reports: IssueReport[],
  personnel: Personnel[],
  weights: MatchingWeights = defaultMatchingWeights,
): AutoMatchResult[] {
  const priorityOrder: Record<Priority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
  const pendingUnassigned = reports
    .filter((report) => report.status === "Pending" && !report.assignedPersonnelId)
    .sort(
      (a, b) =>
        priorityOrder[a.priority] - priorityOrder[b.priority] ||
        a.submittedAt.localeCompare(b.submittedAt),
    );

  // Simulate updated report assignments during the batch so workload stays balanced across picks.
  const simulatedReports = reports.map((report) => ({ ...report }));
  const assignments: AutoMatchResult[] = [];

  for (const target of pendingUnassigned) {
    const ranked = getPersonnelMatches(target, personnel, simulatedReports, weights);
    const best = ranked.find((candidate) => candidate.eligible);
    if (!best) continue;

    assignments.push({
      reportId: target.id,
      personnelId: best.personnel.id,
      personnelName: best.personnel.name,
      score: best.breakdown.total,
      reasons: best.reasons,
    });

    const idx = simulatedReports.findIndex((item) => item.id === target.id);
    if (idx >= 0) {
      simulatedReports[idx] = {
        ...target,
        assignedPersonnelId: best.personnel.id,
        status: "Assigned",
      };
    }
  }

  return assignments;
}
