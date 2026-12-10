import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { clearSessionMarker, readSessionMarker, writeSessionMarker } from "@/lib/auth-session";
import {
  accountDeleteError,
  accountSaveError,
  currentUser,
  defaultMatchingWeights,
  makeDemoState,
  normalizeAccount,
  type AssignmentMeta,
  type Availability,
  type DemoNotification,
  type DemoUser,
  type FacilityState,
  type IssueReport,
  type IssueStatus,
  type Personnel,
  type Role,
  type SchoolLocation,
  type SystemLogCategory,
  type SystemLogEntry,
} from "@/lib/facilitycare";
import { getPersonnelMatches, planBatchAutoMatches } from "@/lib/matching";
import {
  deleteLocationFromSupabase,
  deleteReportFromSupabase,
  deleteUserProfileFromSupabase,
  fetchWorkspaceFromSupabase,
  insertNotificationToSupabase,
  insertProgressNoteToSupabase,
  insertReportToSupabase,
  insertTimelineToSupabase,
  markAllNotificationsReadInSupabase,
  markNotificationReadInSupabase,
  patchAvailabilityInSupabase,
  patchReportInSupabase,
  patchSystemSettingsInSupabase,
  patchUserAvatarInSupabase,
  upsertFeedbackToSupabase,
  upsertLocationToSupabase,
  upsertPersonnelToSupabase,
  upsertUserProfileToSupabase,
  type SyncResult,
} from "@/lib/supabase-sync";

const STORAGE_KEY = "facilitycare-demo-v1";
const THEME_STORAGE_KEY = "smartfacility-theme";
const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function makeEmptyWorkspaceState(): FacilityState {
  const base = makeDemoState();
  return {
    ...base,
    reports: [],
    personnel: [],
    users: [],
    locations: [],
    notifications: [],
    systemLogs: [],
  };
}

function readSavedSessionOnly(): { currentUserId: string | null; role: Role | null } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { currentUserId: null, role: null };
    const saved = JSON.parse(raw) as Partial<FacilityState>;
    if (!saved || typeof saved !== "object") return { currentUserId: null, role: null };
    return {
      currentUserId: typeof saved.currentUserId === "string" ? saved.currentUserId : null,
      role: typeof saved.role === "string" ? (saved.role as Role) : null,
    };
  } catch {
    return { currentUserId: null, role: null };
  }
}

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

interface FacilityActions {
  state: FacilityState;
  ready: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  setRole: (role: Role) => void;
  loginAsUser: (userId: string) => void;
  logout: () => void;
  resetDemoState: () => void;
  refreshFromSupabase: () => Promise<void>;
  updateAvatar: (userId: string, avatarUrl: string | null) => void;
  addReport: (
    draft: Omit<
      IssueReport,
      | "id"
      | "status"
      | "submittedAt"
      | "assignedPersonnelId"
      | "assignmentMeta"
      | "timeline"
      | "progressNotes"
      | "image"
      | "resolution"
      | "resolvedAt"
      | "feedback"
    > & { image?: string | null },
  ) => IssueReport;
  updateReport: (id: string, patch: Partial<IssueReport>) => void;
  assignPersonnel: (reportId: string, personnelId: string, method?: AssignmentMeta["method"]) => void;
  autoMatchAllPending: () => number;
  updateStatus: (reportId: string, status: IssueStatus, note?: string) => void;
  reopenReport: (reportId: string, reason: string) => void;
  addProgressNote: (reportId: string, text: string, photo?: string) => void;
  deleteReport: (id: string) => void;
  addFeedback: (reportId: string, rating: number, comment: string) => void;
  savePersonnel: (personnel: Personnel) => void;
  updateAvailability: (personnelId: string, availability: Availability) => void;
  saveLocation: (location: SchoolLocation) => void;
  deleteLocation: (id: string) => void;
  saveUser: (user: DemoUser) => boolean;
  deleteUser: (userId: string) => boolean;
  updateSettings: (patch: Partial<FacilityState["settings"]>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notification: Omit<DemoNotification, "id" | "at" | "read">) => void;
}

function buildLog(
  actor: string,
  actorRole: Role,
  action: string,
  target: string,
  details: string,
  category: SystemLogCategory,
  at = new Date().toISOString(),
): SystemLogEntry {
  return {
    id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    at,
    actor,
    actorRole,
    action,
    target,
    details,
    category,
  };
}

const FacilityContext = createContext<FacilityActions | null>(null);

export function FacilityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FacilityState>(() => makeEmptyWorkspaceState());
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const supabaseUserIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      }
    } catch {
      // Ignore storage access errors in restricted contexts.
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage write errors.
      }
      return next;
    });
  }, []);

  const refreshFromSupabase = useCallback(async () => {
    const { data, error } = await fetchWorkspaceFromSupabase();
    if (!data) {
      if (error) {
        toast.error(`Could not sync with Supabase: ${error}`);
      }
      return;
    }

    supabaseUserIdsRef.current = new Set(data.supabaseUserIds);
    const { data: sessionData } = await supabase.auth.getSession();
    const authUserId = sessionData.session?.user?.id ?? null;

    setState((current) => {
      const markerUserId = readSessionMarker();
      const candidateUserId = current.isAuthenticated ? current.currentUserId : markerUserId;
      const matchedUser =
        (candidateUserId ? data.users.find((u) => u.id === candidateUserId && u.active) : undefined) ??
        (authUserId ? data.users.find((u) => u.email === sessionData.session?.user?.email && u.active) : undefined);

      // SmartFacility uses its own username/password account flow. A user profile
      // existing in Supabase does not imply that a matching Supabase Auth user exists.
      // Requiring a Supabase Auth session here incorrectly logs out newly created
      // reporter accounts after the workspace refreshes.
      const isAuthenticated =
        Boolean(matchedUser) &&
        (current.isAuthenticated || Boolean(markerUserId) || Boolean(authUserId));
      const nextUserId = isAuthenticated ? matchedUser!.id : null;
      const nextRole = isAuthenticated ? matchedUser!.role : current.role;

      if (isAuthenticated && nextUserId) writeSessionMarker(nextUserId);
      else if (markerUserId) clearSessionMarker();

      return {
        ...current,
        role: nextRole,
        currentUserId: nextUserId,
        isAuthenticated,
        personnel: data.personnel,
        users: data.users,
        locations: data.locations,
        reports: data.reports,
        notifications: data.notifications,
        settings: data.settings,
        systemLogs: data.systemLogs.length > 0 ? data.systemLogs : current.systemLogs,
      };
    });
  }, []);

  const persistWrite = useCallback(
    async (task: Promise<SyncResult>, label: string, successMessage?: string) => {
      const result = await task;
      if (!result.ok) {
        toast.error(`Failed to save ${label} to Supabase: ${result.error ?? "Unknown error"}`);
        await refreshFromSupabase();
        return;
      }
      if (successMessage) {
        toast.success(successMessage);
      }
    },
    [refreshFromSupabase],
  );

  const resetDemoState = useCallback(() => {
    void refreshFromSupabase().then(() => {
      toast.success("Reloaded live records from Supabase");
    });
  }, [refreshFromSupabase]);

  // Hydrate session marker fast on mount, then immediately pull live Supabase state.
  useClientLayoutEffect(() => {
    const { currentUserId, role } = readSavedSessionOnly();
    const markerUserId = readSessionMarker() ?? currentUserId;
    if (markerUserId) {
      writeSessionMarker(markerUserId);
      setState((current) => ({
        ...current,
        currentUserId: markerUserId,
        role: role ?? current.role,
      }));
    }

    let active = true;
    void refreshFromSupabase().finally(() => {
      if (active) setReady(true);
    });
    return () => {
      active = false;
    };
  }, [refreshFromSupabase]);

  // Re-sync automatically when window regains focus or when Supabase Realtime emits changes.
  useEffect(() => {
    if (!ready) return;

    const handleFocus = () => {
      void refreshFromSupabase();
    };
    window.addEventListener("focus", handleFocus);

    const channel = supabase
      .channel("facilitycare-live-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "issue_reports" }, handleFocus)
      .on("postgres_changes", { event: "*", schema: "public", table: "issue_timeline" }, handleFocus)
      .on("postgres_changes", { event: "*", schema: "public", table: "issue_progress_notes" }, handleFocus)
      .on("postgres_changes", { event: "*", schema: "public", table: "issue_feedbacks" }, handleFocus)
      .on("postgres_changes", { event: "*", schema: "public", table: "personnel" }, handleFocus)
      .on("postgres_changes", { event: "*", schema: "public", table: "school_locations" }, handleFocus)
      .on("postgres_changes", { event: "*", schema: "public", table: "user_profiles" }, handleFocus)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, handleFocus)
      .on("postgres_changes", { event: "*", schema: "public", table: "system_settings" }, handleFocus)
      .on("postgres_changes", { event: "*", schema: "public", table: "issue_categories" }, handleFocus)
      .subscribe();

    return () => {
      window.removeEventListener("focus", handleFocus);
      void supabase.removeChannel(channel);
    };
  }, [ready, refreshFromSupabase]);

  // Keep only offline fallback cache + session marker in localStorage (never override fresh Supabase loads).
  useEffect(() => {
    if (!ready) return;
    if (!state.isAuthenticated && readSessionMarker()) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota and private-mode storage failures.
    }
    if (state.isAuthenticated && state.currentUserId) writeSessionMarker(state.currentUserId);
    else clearSessionMarker();
  }, [ready, state]);

  const setRole = useCallback(
    (role: Role) => {
      const demoUser = state.users.find((user) => user.role === role && user.active) ?? state.users[0];
      if (!demoUser) return;
      writeSessionMarker(demoUser.id);
      setState((current) => ({ ...current, role, currentUserId: demoUser.id, isAuthenticated: true }));
    },
    [state.users],
  );

  const loginAsUser = useCallback((userId: string) => {
    let signedInName = "";
    setState((current) => {
      const targetUser = current.users.find((user) => user.id === userId && user.active);
      if (!targetUser) return current;
      signedInName = targetUser.name;
      writeSessionMarker(targetUser.id);
      return {
        ...current,
        role: targetUser.role,
        currentUserId: targetUser.id,
        isAuthenticated: true,
        systemLogs: [
          buildLog(
            targetUser.name,
            targetUser.role,
            "User Sign In",
            targetUser.username ?? targetUser.email,
            "Authenticated into SmartFacility workspace",
            "Auth",
          ),
          ...current.systemLogs,
        ],
      };
    });
    if (!signedInName) {
      toast.error("Account is inactive or not found");
      return;
    }
    toast.success(`Signed in as ${signedInName}`);
  }, []);

  const logout = useCallback(() => {
    clearSessionMarker();
    void supabase.auth.signOut();
    setState((current) => {
      const actor = currentUser(current);
      return {
        ...current,
        isAuthenticated: false,
        systemLogs: [
          buildLog(
            actor.name,
            current.role,
            "User Sign Out",
            actor.username ?? actor.email,
            "Signed out of active session",
            "Auth",
          ),
          ...current.systemLogs,
        ],
      };
    });
    toast.info("Signed out of SmartFacility");
  }, []);

  const addReport = useCallback<FacilityActions["addReport"]>(
    (draft) => {
      const idNumber =
        state.reports.reduce((maximum, report) => {
          const number = Number(report.id.split("-").at(-1));
          return Number.isFinite(number) ? Math.max(maximum, number) : maximum;
        }, 0) + 1;
      const now = new Date().toISOString();
      const report: IssueReport = {
        ...draft,
        id: `FC-${new Date().getFullYear()}-${String(idNumber).padStart(3, "0")}`,
        status: "Pending",
        submittedAt: now,
        assignedPersonnelId: null,
        assignmentMeta: null,
        image: draft.image ?? null,
        timeline: [
          {
            status: "Pending",
            at: now,
            note: "Issue report submitted for review.",
            actor: currentUser(state).name,
          },
        ],
        progressNotes: [],
        resolution: "",
        resolvedAt: null,
        feedback: null,
      };
      const notification: DemoNotification = {
        id: generateUuid(),
        title: "New facility issue reported",
        description: `${report.title} · ${report.building}, ${report.location}`,
        at: report.submittedAt,
        read: false,
        reportId: report.id,
        kind: "New report",
      };
      setState((current) => {
        const actor = currentUser(current);
        return {
          ...current,
          reports: [report, ...current.reports],
          notifications: [notification, ...current.notifications],
          systemLogs: [
            buildLog(
              actor.name,
              current.role,
              "Report Submitted",
              report.id,
              `${report.title} (${report.priority}) at ${report.building}, ${report.location}`,
              "Report",
              report.submittedAt,
            ),
            ...current.systemLogs,
          ],
        };
      });

      void persistWrite(insertReportToSupabase(report, supabaseUserIdsRef.current), "new report");
      void insertNotificationToSupabase(notification);

      return report;
    },
    [state, persistWrite],
  );

  const updateReport = useCallback(
    (id: string, patch: Partial<IssueReport>) => {
      setState((current) => ({
        ...current,
        reports: current.reports.map((report) => (report.id === id ? { ...report, ...patch } : report)),
      }));
      void persistWrite(patchReportInSupabase(id, patch), "report update");
    },
    [persistWrite],
  );

  const assignPersonnel = useCallback(
    (reportId: string, personnelId: string, method: AssignmentMeta["method"] = "recommended") => {
      const person = state.personnel.find((member) => member.id === personnelId);
      const targetReport = state.reports.find((report) => report.id === reportId);
      if (!person || !targetReport) return;
      const at = new Date().toISOString();
      const actor = currentUser(state);
      const weights = state.settings.matchingWeights ?? defaultMatchingWeights;
      const matchInfo = getPersonnelMatches(targetReport, state.personnel, state.reports, weights).find(
        (item) => item.personnel.id === personnelId,
      );
      const score = matchInfo?.breakdown.total ?? 0;
      const reasons = matchInfo?.reasons ?? [];
      const methodLabel = method === "auto" ? "auto-matched" : method === "manual" ? "manually assigned" : "matched";
      const assignmentMeta: AssignmentMeta = { score, method, reasons, assignedAt: at };
      const noteText = `${person.name} ${methodLabel} (${score}% match score).`;
      const notification: DemoNotification = {
        id: generateUuid(),
        title: "Personnel assigned",
        description: `${person.name} was assigned to ${reportId} (${score}% match).`,
        at,
        read: false,
        reportId,
        kind: "Assignment",
      };

      setState((current) => ({
        ...current,
        reports: current.reports.map((report) =>
          report.id === reportId
            ? {
              ...report,
              assignedPersonnelId: personnelId,
              assignmentMeta,
              status: "Assigned",
              timeline: [
                ...report.timeline,
                {
                  status: "Assigned",
                  at,
                  note: noteText,
                  actor: actor.name,
                },
              ],
            }
            : report,
        ),
        notifications: [notification, ...current.notifications],
        systemLogs: [
          buildLog(
            actor.name,
            current.role,
            "Personnel Assigned",
            reportId,
            `Assigned ${person.name} (${score}% match, ${method})`,
            "Assignment",
            at,
          ),
          ...current.systemLogs,
        ],
      }));

      void persistWrite(
        patchReportInSupabase(reportId, {
          assignedPersonnelId: personnelId,
          assignmentMeta,
          status: "Assigned",
        }),
        "personnel assignment",
        `${person.name} assigned (${score}% match)`,
      );
      void insertTimelineToSupabase(reportId, "Assigned", noteText, actor.name, at);
      void insertNotificationToSupabase(notification);
    },
    [state, persistWrite],
  );

  const autoMatchAllPending = useCallback(() => {
    const weights = state.settings.matchingWeights ?? defaultMatchingWeights;
    const plan = planBatchAutoMatches(state.reports, state.personnel, weights);
    if (plan.length === 0) {
      toast.info("No eligible personnel available for unassigned pending reports.");
      return 0;
    }
    const at = new Date().toISOString();
    const actor = currentUser(state).name;
    const byReportId = new Map(plan.map((item) => [item.reportId, item]));
    const newNotifications: DemoNotification[] = plan.map((picked) => ({
      id: generateUuid(),
      title: "Auto-match assignment",
      description: `${picked.personnelName} auto-matched to ${picked.reportId} (${picked.score}% match).`,
      at,
      read: false,
      reportId: picked.reportId,
      kind: "Assignment",
    }));

    setState((current) => ({
      ...current,
      reports: current.reports.map((report) => {
        const picked = byReportId.get(report.id);
        if (!picked) return report;
        return {
          ...report,
          assignedPersonnelId: picked.personnelId,
          assignmentMeta: { score: picked.score, method: "auto", reasons: picked.reasons, assignedAt: at },
          status: "Assigned",
          timeline: [
            ...report.timeline,
            {
              status: "Assigned",
              at,
              note: `${picked.personnelName} auto-matched (${picked.score}% match score).`,
              actor,
            },
          ],
        };
      }),
      notifications: [...newNotifications, ...current.notifications],
    }));

    for (const picked of plan) {
      void persistWrite(
        patchReportInSupabase(picked.reportId, {
          assignedPersonnelId: picked.personnelId,
          assignmentMeta: { score: picked.score, method: "auto", reasons: picked.reasons, assignedAt: at },
          status: "Assigned",
        }),
        `auto-match ${picked.reportId}`,
      );
      void insertTimelineToSupabase(
        picked.reportId,
        "Assigned",
        `${picked.personnelName} auto-matched (${picked.score}% match score).`,
        actor,
        at,
      );
    }
    for (const notif of newNotifications) {
      void insertNotificationToSupabase(notif);
    }

    toast.success(`Auto-matched ${plan.length} pending report${plan.length === 1 ? "" : "s"}`);
    return plan.length;
  }, [state, persistWrite]);

  const updateStatus = useCallback(
    (reportId: string, status: IssueStatus, note = "Status updated.") => {
      const at = new Date().toISOString();
      const actor = currentUser(state).name;
      const target = state.reports.find((r) => r.id === reportId);
      const nextResolvedAt = status === "Resolved" ? at : status === "Pending" ? null : (target?.resolvedAt ?? null);
      const kind: DemoNotification["kind"] = status === "Resolved" ? "Resolved" : "Status";
      const notification: DemoNotification = {
        id: generateUuid(),
        title: status === "Resolved" ? "Issue resolved" : "Report status changed",
        description: `${reportId} is now ${status.toLowerCase()}.`,
        at,
        read: false,
        reportId,
        kind,
      };

      setState((current) => ({
        ...current,
        reports: current.reports.map((report) =>
          report.id === reportId
            ? {
              ...report,
              status,
              resolvedAt: status === "Resolved" ? at : status === "Pending" ? null : report.resolvedAt,
              timeline: [...report.timeline, { status, at, note, actor }],
            }
            : report,
        ),
        notifications: [notification, ...current.notifications],
        systemLogs: [
          buildLog(actor, current.role, "Status Updated", reportId, `Changed status to ${status}: ${note}`, "Status", at),
          ...current.systemLogs,
        ],
      }));

      void persistWrite(
        patchReportInSupabase(reportId, { status, resolvedAt: nextResolvedAt }),
        "status update",
        `Report marked ${status.toLowerCase()}`,
      );
      void insertTimelineToSupabase(reportId, status, note, actor, at);
      void insertNotificationToSupabase(notification);
    },
    [state, persistWrite],
  );

  const reopenReport = useCallback(
    (reportId: string, reason: string) => {
      const at = new Date().toISOString();
      const actor = currentUser(state).name;
      const cleanReason = reason.trim() || "Reopened by reporter for follow-up inspection.";
      const note = `Reopened: ${cleanReason}`;
      const notification: DemoNotification = {
        id: generateUuid(),
        title: "Report reopened",
        description: `${reportId} was reopened: ${cleanReason}`,
        at,
        read: false,
        reportId,
        kind: "Status",
      };

      setState((current) => ({
        ...current,
        reports: current.reports.map((report) =>
          report.id === reportId
            ? {
              ...report,
              status: "Pending",
              resolvedAt: null,
              timeline: [...report.timeline, { status: "Pending", at, note, actor }],
            }
            : report,
        ),
        notifications: [notification, ...current.notifications],
      }));

      void persistWrite(
        patchReportInSupabase(reportId, { status: "Pending", resolvedAt: null }),
        "reopen report",
        "Report reopened for follow-up",
      );
      void insertTimelineToSupabase(reportId, "Pending", note, actor, at);
      void insertNotificationToSupabase(notification);
    },
    [state, persistWrite],
  );

  const addProgressNote = useCallback(
    (reportId: string, text: string, photo?: string) => {
      const at = new Date().toISOString();
      const author = currentUser(state).name;
      const noteId = generateUuid();
      const target = state.reports.find((r) => r.id === reportId);
      const currentStatus: IssueStatus = target?.status ?? "In Progress";
      const notification: DemoNotification = {
        id: generateUuid(),
        title: "Work progress updated",
        description: `${reportId}: ${text}`,
        at,
        read: false,
        reportId,
        kind: "Progress",
      };

      setState((current) => ({
        ...current,
        reports: current.reports.map((report) =>
          report.id === reportId
            ? {
              ...report,
              progressNotes: [...report.progressNotes, { id: noteId, at, author, text, ...(photo ? { photo } : {}) }],
              timeline: [...report.timeline, { status: report.status, at, note: text, actor: author }],
            }
            : report,
        ),
        notifications: [notification, ...current.notifications],
      }));

      void persistWrite(
        insertProgressNoteToSupabase(reportId, noteId, author, text, at, photo),
        "progress note",
        "Progress note added",
      );
      void insertTimelineToSupabase(reportId, currentStatus, text, author, at);
      void insertNotificationToSupabase(notification);
    },
    [state, persistWrite],
  );

  const deleteReport = useCallback(
    (id: string) => {
      setState((current) => ({ ...current, reports: current.reports.filter((report) => report.id !== id) }));
      void persistWrite(deleteReportFromSupabase(id), "report deletion", "Report deleted");
    },
    [persistWrite],
  );

  const addFeedback = useCallback(
    (reportId: string, rating: number, comment: string) => {
      const submittedBy = currentUser(state).name;
      setState((current) => ({
        ...current,
        reports: current.reports.map((report) =>
          report.id === reportId ? { ...report, feedback: { rating, comment, at: new Date().toISOString() } } : report,
        ),
      }));
      void persistWrite(
        upsertFeedbackToSupabase(reportId, rating, comment, submittedBy),
        "feedback",
        "Thank you for your feedback",
      );
    },
    [state, persistWrite],
  );

  const savePersonnel = useCallback(
    (personnel: Personnel) => {
      setState((current) => {
        const actor = currentUser(current);
        const exists = current.personnel.some((member) => member.id === personnel.id);
        return {
          ...current,
          personnel: exists
            ? current.personnel.map((member) => (member.id === personnel.id ? personnel : member))
            : [personnel, ...current.personnel],
          systemLogs: [
            buildLog(
              actor.name,
              current.role,
              exists ? "Personnel Updated" : "Personnel Added",
              personnel.id,
              `${personnel.name} (${personnel.specialization})`,
              "System",
            ),
            ...current.systemLogs,
          ],
        };
      });
      void persistWrite(upsertPersonnelToSupabase(personnel), "personnel", "Personnel record saved");
    },
    [persistWrite],
  );

  const updateAvailability = useCallback(
    (personnelId: string, availability: Availability) => {
      setState((current) => ({
        ...current,
        personnel: current.personnel.map((person) =>
          person.id === personnelId ? { ...person, availability } : person,
        ),
      }));
      void persistWrite(patchAvailabilityInSupabase(personnelId, availability), "availability");
    },
    [persistWrite],
  );

  const saveLocation = useCallback(
    (location: SchoolLocation) => {
      setState((current) => {
        const actor = currentUser(current);
        const exists = current.locations.some((entry) => entry.id === location.id);
        return {
          ...current,
          locations: exists
            ? current.locations.map((entry) => (entry.id === location.id ? location : entry))
            : [location, ...current.locations],
          systemLogs: [
            buildLog(
              actor.name,
              current.role,
              exists ? "Location Updated" : "Location Added",
              location.id,
              location.label,
              "System",
            ),
            ...current.systemLogs,
          ],
        };
      });
      void persistWrite(upsertLocationToSupabase(location), "location", "Location saved");
    },
    [persistWrite],
  );

  const deleteLocation = useCallback(
    (id: string) => {
      setState((current) => {
        const actor = currentUser(current);
        return {
          ...current,
          locations: current.locations.filter((location) => location.id !== id),
          systemLogs: [
            buildLog(actor.name, current.role, "Location Removed", id, `Removed location ${id}`, "System"),
            ...current.systemLogs,
          ],
        };
      });
      void persistWrite(deleteLocationFromSupabase(id), "location deletion");
    },
    [persistWrite],
  );

  const saveUser = useCallback(
    (draft: DemoUser) => {
      const account = normalizeAccount(draft);
      let error: string | null = null;
      let savedAccount: DemoUser | null = null;
      let createdPersonnel: Personnel | null = null;
      setState((current) => {
        let nextAccount = account;
        let nextPersonnel = current.personnel;
        if (nextAccount.role === "maintenance" && !nextAccount.personnelId && nextAccount.name && nextAccount.email) {
          const nextNum =
            current.personnel.reduce((max, item) => {
              const parsed = Number.parseInt(item.id.replace(/\D+/g, ""), 10);
              return Number.isNaN(parsed) ? max : Math.max(max, parsed);
            }, 0) + 1;
          const autoPersonnelId = `PER-${String(nextNum).padStart(3, "0")}`;
          nextAccount = { ...nextAccount, personnelId: autoPersonnelId };
          createdPersonnel = {
            id: autoPersonnelId,
            employeeId: `FC-EMP-${String(1200 + nextNum).padStart(4, "0")}`,
            name: nextAccount.name,
            specialization: "General Maintenance",
            skills: ["General Maintenance"],
            availability: "Available",
            email: nextAccount.email,
            phone: "",
            baseLocation: "Main campus",
            capacity: 5,
          };
          nextPersonnel = [...current.personnel, createdPersonnel];
        }
        error = accountSaveError(nextAccount, { ...current, personnel: nextPersonnel });
        if (error) return current;
        savedAccount = nextAccount;
        const actor = currentUser(current);
        const exists = current.users.some((entry) => entry.id === nextAccount.id);
        const isSelf = current.currentUserId === nextAccount.id;
        const reporterRole = nextAccount.role === "student" || nextAccount.role === "staff" ? nextAccount.role : null;
        return {
          ...current,
          role: isSelf ? nextAccount.role : current.role,
          personnel: nextPersonnel,
          users: exists
            ? current.users.map((entry) => (entry.id === nextAccount.id ? nextAccount : entry))
            : [nextAccount, ...current.users],
          reports: current.reports.map((report) => {
            if (report.reportedById !== nextAccount.id) return report;
            const nextReporterRole = reporterRole ?? report.reporterRole;
            if (report.reportedBy === nextAccount.name && report.reporterRole === nextReporterRole) return report;
            return { ...report, reportedBy: nextAccount.name, reporterRole: nextReporterRole };
          }),
          systemLogs: [
            buildLog(
              actor.name,
              isSelf ? nextAccount.role : current.role,
              exists ? "User Updated" : "User Created",
              nextAccount.id,
              `${nextAccount.name} (${nextAccount.role}, ${nextAccount.active ? "active" : "inactive"})`,
              "System",
            ),
            ...current.systemLogs,
          ],
        };
      });
      if (error) {
        toast.error(error);
        return false;
      }
      if (createdPersonnel) {
        void persistWrite(upsertPersonnelToSupabase(createdPersonnel), "personnel");
      }
      if (savedAccount) {
        supabaseUserIdsRef.current.add((savedAccount as DemoUser).id);
        void persistWrite(
          upsertUserProfileToSupabase(savedAccount),
          "user account",
          "User account saved",
        );
      }
      return true;
    },
    [persistWrite],
  );

  const deleteUser = useCallback(
    (userId: string) => {
      let error: string | null = null;
      let deletedName = "";
      setState((current) => {
        error = accountDeleteError(userId, current);
        if (error) return current;
        const target = current.users.find((entry) => entry.id === userId);
        if (!target) return current;
        deletedName = target.name;
        const actor = currentUser(current);
        return {
          ...current,
          users: current.users.filter((entry) => entry.id !== userId),
          systemLogs: [
            buildLog(
              actor.name,
              current.role,
              "User Deleted",
              userId,
              `Deleted ${target.name} (${target.username ?? target.email}, ${target.role})`,
              "System",
            ),
            ...current.systemLogs,
          ],
        };
      });
      if (error) {
        toast.error(error);
        return false;
      }
      void persistWrite(
        deleteUserProfileFromSupabase(userId),
        "user deletion",
        `Deleted account ${deletedName || userId}`,
      );
      return true;
    },
    [persistWrite],
  );

  const updateSettings = useCallback(
    (patch: Partial<FacilityState["settings"]>) => {
      setState((current) => {
        const actor = currentUser(current);
        return {
          ...current,
          settings: { ...current.settings, ...patch },
          systemLogs: [
            buildLog(
              actor.name,
              current.role,
              "Settings Updated",
              "System Config",
              `Updated ${Object.keys(patch).join(", ")}`,
              "System",
            ),
            ...current.systemLogs,
          ],
        };
      });
      void persistWrite(patchSystemSettingsInSupabase(patch), "system settings");
    },
    [persistWrite],
  );

  const markNotificationRead = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      notifications: current.notifications.map((item) => (item.id === id ? { ...item, read: true } : item)),
    }));
    void markNotificationReadInSupabase(id);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((current) => ({
      ...current,
      notifications: current.notifications.map((item) => ({ ...item, read: true })),
    }));
    void markAllNotificationsReadInSupabase();
  }, []);

  const addNotification = useCallback((notification: Omit<DemoNotification, "id" | "at" | "read">) => {
    const entry: DemoNotification = {
      ...notification,
      id: generateUuid(),
      at: new Date().toISOString(),
      read: false,
    };
    setState((current) => ({
      ...current,
      notifications: [entry, ...current.notifications],
    }));
    void insertNotificationToSupabase(entry);
  }, []);

  const updateAvatar = useCallback(
    (userId: string, avatarUrl: string | null) => {
      setState((current) => {
        const actor = currentUser(current);
        return {
          ...current,
          users: current.users.map((u) => (u.id === userId ? { ...u, avatarUrl } : u)),
          systemLogs: [
            buildLog(
              actor.name,
              current.role,
              "Avatar Updated",
              userId,
              avatarUrl ? "Profile photo uploaded" : "Profile photo removed",
              "System",
            ),
            ...current.systemLogs,
          ],
        };
      });
      void persistWrite(
        patchUserAvatarInSupabase(userId, avatarUrl),
        "avatar",
        avatarUrl ? "Profile photo updated" : "Profile photo removed",
      );
    },
    [persistWrite],
  );

  const actions = useMemo<FacilityActions>(
    () => ({
      state,
      ready,
      theme,
      toggleTheme,
      setRole,
      loginAsUser,
      logout,
      resetDemoState,
      refreshFromSupabase,
      updateAvatar,
      addReport,
      updateReport,
      assignPersonnel,
      autoMatchAllPending,
      updateStatus,
      reopenReport,
      addProgressNote,
      deleteReport,
      addFeedback,
      savePersonnel,
      updateAvailability,
      saveLocation,
      deleteLocation,
      saveUser,
      deleteUser,
      updateSettings,
      markNotificationRead,
      markAllNotificationsRead,
      addNotification,
    }),
    [
      state,
      ready,
      theme,
      toggleTheme,
      setRole,
      loginAsUser,
      logout,
      resetDemoState,
      refreshFromSupabase,
      updateAvatar,
      addReport,
      updateReport,
      assignPersonnel,
      autoMatchAllPending,
      updateStatus,
      reopenReport,
      addProgressNote,
      deleteReport,
      addFeedback,
      savePersonnel,
      updateAvailability,
      saveLocation,
      deleteLocation,
      saveUser,
      deleteUser,
      updateSettings,
      markNotificationRead,
      markAllNotificationsRead,
      addNotification,
    ],
  );

  return <FacilityContext.Provider value={actions}>{children}</FacilityContext.Provider>;
}

export function useFacilityCare(): FacilityActions {
  const context = useContext(FacilityContext);
  if (!context) throw new Error("useFacilityCare must be used within FacilityProvider");
  return context;
}
