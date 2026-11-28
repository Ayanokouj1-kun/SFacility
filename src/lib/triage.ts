import {
  SLA_TARGET_HOURS,
  formatDurationHours,
  type IssueCategory,
  type IssueReport,
  type Personnel,
  type Priority,
} from "@/lib/facilitycare";
import { getPersonnelMatches } from "@/lib/matching";

export interface CategorySuggestion {
  category: IssueCategory;
  confidence: number;
  matchedKeywords: string[];
}

export interface PrioritySuggestion {
  priority: Priority;
  reason: string;
  matchedSignals: string[];
}

export interface DuplicateCandidate {
  report: IssueReport;
  similarity: number;
  sameLocation: boolean;
}

export interface IssueTriageAnalysis {
  suggestedCategory: CategorySuggestion | null;
  alternativeCategories: CategorySuggestion[];
  suggestedPriority: PrioritySuggestion | null;
  duplicates: DuplicateCandidate[];
  specialistPreview: {
    availableCount: number;
    busyCount: number;
    topMatchName: string | null;
    topMatchScore: number | null;
  };
  estimatedSlaLabel: string;
}

const categoryKeywords: Record<IssueCategory, { term: string; weight: number }[]> = {
  Electrical: [
    { term: "outlet", weight: 3 },
    { term: "spark", weight: 4 },
    { term: "sparks", weight: 4 },
    { term: "wiring", weight: 3 },
    { term: "wire", weight: 3 },
    { term: "light", weight: 2 },
    { term: "bulb", weight: 3 },
    { term: "fluorescent", weight: 3 },
    { term: "breaker", weight: 4 },
    { term: "switch", weight: 2 },
    { term: "power", weight: 2 },
    { term: "blackout", weight: 4 },
    { term: "electrical", weight: 4 },
    { term: "shock", weight: 3 },
    { term: "flicker", weight: 3 },
    { term: "socket", weight: 3 },
  ],
  Plumbing: [
    { term: "leak", weight: 3 },
    { term: "leaking", weight: 3 },
    { term: "faucet", weight: 4 },
    { term: "sink", weight: 3 },
    { term: "pipe", weight: 3 },
    { term: "toilet", weight: 4 },
    { term: "urinal", weight: 4 },
    { term: "flush", weight: 3 },
    { term: "water", weight: 2 },
    { term: "drip", weight: 3 },
    { term: "dripping", weight: 3 },
    { term: "plumbing", weight: 4 },
    { term: "flood", weight: 3 },
    { term: "flooding", weight: 3 },
    { term: "valve", weight: 3 },
  ],
  Carpentry: [
    { term: "door", weight: 3 },
    { term: "hinge", weight: 4 },
    { term: "wood", weight: 3 },
    { term: "wooden", weight: 3 },
    { term: "window", weight: 2 },
    { term: "cabinet", weight: 3 },
    { term: "shelf", weight: 3 },
    { term: "carpentry", weight: 4 },
    { term: "frame", weight: 2 },
    { term: "board", weight: 2 },
    { term: "whiteboard", weight: 3 },
    { term: "blackboard", weight: 3 },
  ],
  "HVAC / Ventilation": [
    { term: "fan", weight: 4 },
    { term: "ceiling fan", weight: 5 },
    { term: "aircon", weight: 4 },
    { term: "air conditioning", weight: 5 },
    { term: "ac", weight: 3 },
    { term: "ventilation", weight: 4 },
    { term: "exhaust", weight: 3 },
    { term: "hot", weight: 1 },
    { term: "humid", weight: 2 },
    { term: "cooling", weight: 3 },
    { term: "thermostat", weight: 4 },
    { term: "hvac", weight: 4 },
  ],
  Furniture: [
    { term: "chair", weight: 4 },
    { term: "armchair", weight: 4 },
    { term: "desk", weight: 4 },
    { term: "table", weight: 3 },
    { term: "bench", weight: 3 },
    { term: "furniture", weight: 4 },
    { term: "seat", weight: 3 },
    { term: "stool", weight: 3 },
    { term: "wobbly", weight: 2 },
  ],
  "Cleaning and Sanitation": [
    { term: "clean", weight: 2 },
    { term: "dirty", weight: 3 },
    { term: "trash", weight: 3 },
    { term: "garbage", weight: 3 },
    { term: "odor", weight: 3 },
    { term: "smell", weight: 2 },
    { term: "clog", weight: 3 },
    { term: "clogged", weight: 3 },
    { term: "drain", weight: 3 },
    { term: "drainage", weight: 3 },
    { term: "spill", weight: 3 },
    { term: "sanitation", weight: 4 },
    { term: "pest", weight: 4 },
    { term: "wash", weight: 2 },
  ],
  "Structural Damage": [
    { term: "ceiling", weight: 4 },
    { term: "roof", weight: 4 },
    { term: "wall", weight: 3 },
    { term: "floor", weight: 2 },
    { term: "tile", weight: 3 },
    { term: "tiles", weight: 3 },
    { term: "crack", weight: 4 },
    { term: "cracked", weight: 4 },
    { term: "sagging", weight: 4 },
    { term: "collapse", weight: 5 },
    { term: "concrete", weight: 3 },
    { term: "structural", weight: 4 },
    { term: "stair", weight: 3 },
  ],
  "Internet / Network": [
    { term: "internet", weight: 4 },
    { term: "wifi", weight: 4 },
    { term: "wi-fi", weight: 4 },
    { term: "network", weight: 4 },
    { term: "router", weight: 4 },
    { term: "lan", weight: 4 },
    { term: "ethernet", weight: 4 },
    { term: "projector", weight: 3 },
    { term: "computer", weight: 3 },
    { term: "connection", weight: 2 },
    { term: "slow", weight: 1 },
    { term: "disconnect", weight: 3 },
  ],
  "Safety and Security": [
    { term: "lock", weight: 4 },
    { term: "padlock", weight: 4 },
    { term: "latch", weight: 4 },
    { term: "security", weight: 4 },
    { term: "safety", weight: 3 },
    { term: "gate", weight: 3 },
    { term: "alarm", weight: 4 },
    { term: "extinguisher", weight: 4 },
    { term: "cctv", weight: 4 },
    { term: "railing", weight: 4 },
    { term: "glass", weight: 3 },
    { term: "shattered", weight: 4 },
    { term: "hazard", weight: 4 },
    { term: "slippery", weight: 3 },
  ],
  Other: [{ term: "other", weight: 1 }],
};

const urgentSignals = [
  "spark",
  "sparks",
  "smoke",
  "fire",
  "shock",
  "exposed wire",
  "live wire",
  "collapse",
  "falling",
  "flooding",
  "shattered",
  "broken glass",
  "gas",
  "emergency",
  "unsafe",
  "injury",
  "danger",
];

const highSignals = [
  "sagging",
  "cannot lock",
  "won't lock",
  "no power",
  "blackout",
  "not working",
  "non-functional",
  "clogged",
  "leaking",
  "broken",
  "slippery",
  "no internet",
];

const lowSignals = ["minor", "cosmetic", "loose screw", "squeak", "scuff", "flicker", "dim"];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 3);
}

export function analyzeIssueDraft(
  draft: {
    title: string;
    description: string;
    building: string;
    location: string;
    category?: IssueCategory | "";
    priority?: Priority | "";
  },
  existingReports: IssueReport[],
  personnel: Personnel[],
  enabledCategories: IssueCategory[],
): IssueTriageAnalysis {
  const combined = `${draft.title} ${draft.description}`.toLowerCase().trim();
  const tokens = tokenize(combined);

  // 1. Category classification
  const categoryScores: CategorySuggestion[] = [];
  if (combined.length >= 3) {
    for (const category of enabledCategories) {
      const rules = categoryKeywords[category] ?? [];
      let rawScore = 0;
      const matchedKeywords: string[] = [];

      for (const rule of rules) {
        const matchExact = rule.term.includes(" ")
          ? combined.includes(rule.term)
          : tokens.includes(rule.term) || combined.includes(rule.term);
        if (matchExact) {
          rawScore += rule.weight;
          matchedKeywords.push(rule.term);
        }
      }

      if (rawScore > 0) {
        const confidence = Math.min(98, Math.round(45 + rawScore * 7));
        categoryScores.push({
          category,
          confidence,
          matchedKeywords: [...new Set(matchedKeywords)].slice(0, 4),
        });
      }
    }
    categoryScores.sort((a, b) => b.confidence - a.confidence);
  }

  const suggestedCategory = categoryScores[0] ?? null;
  const alternativeCategories = categoryScores.slice(1, 3);

  // 2. Priority / severity recommendation
  let suggestedPriority: PrioritySuggestion | null = null;
  if (combined.length >= 4) {
    const matchedUrgent = urgentSignals.filter((signal) => combined.includes(signal));
    const matchedHigh = highSignals.filter((signal) => combined.includes(signal));
    const matchedLow = lowSignals.filter((signal) => combined.includes(signal));

    if (matchedUrgent.length > 0) {
      suggestedPriority = {
        priority: "Urgent",
        reason: `Safety or electrical/structural hazard detected (${matchedUrgent.slice(0, 2).join(", ")}).`,
        matchedSignals: matchedUrgent.slice(0, 3),
      };
    } else if (matchedHigh.length >= 2 || (matchedHigh.length === 1 && combined.includes("class"))) {
      suggestedPriority = {
        priority: "High",
        reason: `Disrupts room usability or poses escalating damage (${matchedHigh.slice(0, 2).join(", ")}).`,
        matchedSignals: matchedHigh.slice(0, 3),
      };
    } else if (matchedLow.length > 0) {
      suggestedPriority = {
        priority: "Low",
        reason: `Appears minor or non-disruptive (${matchedLow.slice(0, 2).join(", ")}).`,
        matchedSignals: matchedLow.slice(0, 3),
      };
    } else if (combined.length >= 12) {
      suggestedPriority = {
        priority: "Medium",
        reason: "Standard maintenance request with moderate classroom impact.",
        matchedSignals: [],
      };
    }
  }

  // 3. Duplicate / related open issue detection
  const draftSet = new Set(tokens);
  const duplicates: DuplicateCandidate[] = [];
  if (draftSet.size >= 1 || draft.building) {
    const openReports = existingReports.filter(
      (report) => report.status !== "Resolved" && report.status !== "Rejected",
    );
    for (const report of openReports) {
      const sameBuilding = report.building.toLowerCase() === draft.building.toLowerCase();
      const sameRoom = report.location.toLowerCase() === draft.location.toLowerCase();
      const sameLocation = sameBuilding && sameRoom;

      const reportTokens = new Set(tokenize(`${report.title} ${report.description}`));
      let intersection = 0;
      for (const token of draftSet) {
        if (reportTokens.has(token)) intersection++;
      }
      const union = new Set([...draftSet, ...reportTokens]).size;
      const textSim = union > 0 ? intersection / union : 0;
      const effectiveSimilarity = Math.round(
        Math.min(100, (textSim * 0.7 + (sameLocation ? 0.3 : sameBuilding ? 0.12 : 0)) * 100),
      );

      if ((sameLocation && textSim >= 0.15) || effectiveSimilarity >= 38) {
        duplicates.push({ report, similarity: effectiveSimilarity, sameLocation });
      }
    }
    duplicates.sort((a, b) => b.similarity - a.similarity);
  }

  // 4. Specialist readiness preview using the matching engine
  const activeCategory = (draft.category || suggestedCategory?.category || "Other") as IssueCategory;
  const activePriority = (draft.priority || suggestedPriority?.priority || "Medium") as Priority;
  const syntheticDraftReport: IssueReport = {
    id: "DRAFT",
    title: draft.title || activeCategory,
    category: activeCategory,
    description: draft.description || "",
    building: draft.building || "Building A",
    location: draft.location || "Room 101",
    priority: activePriority,
    status: "Pending",
    reportedById: "DRAFT",
    reportedBy: "Draft",
    reporterRole: "student",
    submittedAt: new Date().toISOString(),
    assignedPersonnelId: null,
    image: null,
    timeline: [],
    progressNotes: [],
    resolution: "",
    resolvedAt: null,
    feedback: null,
  };

  const ranked = getPersonnelMatches(syntheticDraftReport, personnel, existingReports);
  const capable = ranked.filter((match) => match.breakdown.expertise >= 75);
  const availableCount = capable.filter(
    (match) => match.personnel.availability === "Available" && !match.atCapacity,
  ).length;
  const busyCount = capable.filter(
    (match) => match.personnel.availability === "Busy" && !match.atCapacity,
  ).length;
  const topEligible = ranked.find((match) => match.eligible) ?? ranked[0] ?? null;

  return {
    suggestedCategory,
    alternativeCategories,
    suggestedPriority,
    duplicates: duplicates.slice(0, 2),
    specialistPreview: {
      availableCount,
      busyCount,
      topMatchName: topEligible ? topEligible.personnel.name : null,
      topMatchScore: topEligible ? topEligible.breakdown.total : null,
    },
    estimatedSlaLabel: `${formatDurationHours(SLA_TARGET_HOURS[activePriority])} target (${activePriority})`,
  };
}
