import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import {
  accountSaveError,
  accountDeleteError,
  currentUser,
  defaultMatchingWeights,
  makeDemoState,
  mergeSavedUsers,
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

const STORAGE_KEY = "facilitycare-demo-v1";
const THEME_STORAGE_KEY = "smartfacility-theme";

interface FacilityActions {
  state: FacilityState;
  ready: boolean;
  theme: "light" | "dark";
  toggleTheme: () => void;
  setRole: (role: Role) => void;
  loginAsUser: (userId: string) => void;
  logout: () => void;
  resetDemoState: () => void;
  updateAvatar: (userId: string, avatarUrl: string | null) => void;
  addReport: (draft: Omit<IssueReport, "id" | "status" | "submittedAt" | "assignedPersonnelId" | "assignmentMeta" | "timeline" | "progressNotes" | "image" | "resolution" | "resolvedAt" | "feedback"> & { image?: string | null }) => IssueReport;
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
  const [state, setState] = useState<FacilityState>(() => makeDemoState());
  const [ready, setReady] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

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

  const resetDemoState = useCallback(() => {
    const fresh = makeDemoState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage write errors.
    }
    toast.success("System data reloaded to baseline institutional records");
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<FacilityState>;
        setState((current) => {
          const defaults = makeDemoState();
          const mergedUsers = mergeSavedUsers(defaults.users, saved.users);
          const createdDuringLoad = current.users.filter(
            (user) => !mergedUsers.some((entry) => entry.id === user.id),
          );
          const users = [...mergedUsers, ...createdDuringLoad];
          const signedInDuringLoad = current.isAuthenticated && Boolean(current.currentUserId);
          const currentUserId = signedInDuringLoad ? current.currentUserId : saved.currentUserId ?? null;
          const sessionUser = users.find((user) => user.id === currentUserId && user.active);
          const keepLiveSession = signedInDuringLoad && Boolean(sessionUser);
          return {
            ...defaults,
            ...saved,
            users,
            reports: keepLiveSession
              ? current.reports
              : Array.isArray(saved.reports) && saved.reports.length > 0
                ? saved.reports
                : defaults.reports,
            personnel: keepLiveSession
              ? current.personnel
              : Array.isArray(saved.personnel) && saved.personnel.length > 0
                ? saved.personnel
                : defaults.personnel,
            locations: keepLiveSession
              ? current.locations
              : Array.isArray(saved.locations) && saved.locations.length > 0
                ? saved.locations
                : defaults.locations,
            notifications: keepLiveSession
              ? current.notifications
              : Array.isArray(saved.notifications) && saved.notifications.length > 0
                ? saved.notifications
                : defaults.notifications,
            systemLogs: keepLiveSession
              ? current.systemLogs
              : Array.isArray(saved.systemLogs) && saved.systemLogs.length > 0
                ? saved.systemLogs
                : defaults.systemLogs,
            settings: { ...defaults.settings, ...(keepLiveSession ? current.settings : saved.settings) },
            isAuthenticated: Boolean(sessionUser) && (keepLiveSession || Boolean(saved.isAuthenticated)),
            currentUserId: sessionUser?.id ?? null,
            role: sessionUser?.role ?? defaults.role,
          };
        });
      }
    } catch {
      toast.error("Saved system state could not be loaded. Initializing fresh workspace.");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [ready, state]);

  const setRole = useCallback((role: Role) => {
    const demoUser = state.users.find((user) => user.role === role && user.active) ?? state.users[0];
    if (!demoUser) return;
    setState((current) => ({ ...current, role, currentUserId: demoUser.id, isAuthenticated: true }));
  }, [state.users]);

  const loginAsUser = useCallback((userId: string) => {
    let signedInName = "";
    setState((current) => {
      const targetUser = current.users.find((user) => user.id === userId && user.active);
      if (!targetUser) return current;
      signedInName = targetUser.name;
      return {
        ...current,
        role: targetUser.role,
        currentUserId: targetUser.id,
        isAuthenticated: true,
        systemLogs: [
          buildLog(targetUser.name, targetUser.role, "User Sign In", targetUser.username ?? targetUser.email, "Authenticated into SmartFacility workspace", "Auth"),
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
    setState((current) => {
      const actor = currentUser(current);
      return {
        ...current,
        isAuthenticated: false,
        systemLogs: [
          buildLog(actor.name, current.role, "User Sign Out", actor.username ?? actor.email, "Signed out of active session", "Auth"),
          ...current.systemLogs,
        ],
      };
    });
    toast.info("Signed out of SmartFacility");
  }, []);

  const addReport = useCallback<FacilityActions["addReport"]>((draft) => {
    const idNumber = state.reports.reduce((maximum, report) => {
      const number = Number(report.id.split("-").at(-1));
      return Number.isFinite(number) ? Math.max(maximum, number) : maximum;
    }, 0) + 1;
    const report: IssueReport = {
      ...draft,
      id: `FC-${new Date().getFullYear()}-${String(idNumber).padStart(3, "0")}`,
      status: "Pending",
      submittedAt: new Date().toISOString(),
      assignedPersonnelId: null,
      assignmentMeta: null,
      image: draft.image ?? null,
      timeline: [{ status: "Pending", at: new Date().toISOString(), note: "Issue report submitted for review.", actor: currentUser(state).name }],
      progressNotes: [],
      resolution: "",
      resolvedAt: null,
      feedback: null,
    };
    setState((current) => {
      const actor = currentUser(current);
      return {
        ...current,
        reports: [report, ...current.reports],
        notifications: [
          { id: `NTF-${Date.now()}`, title: "New facility issue reported", description: `${report.title} · ${report.building}, ${report.location}`, at: report.submittedAt, read: false, reportId: report.id, kind: "New report" },
          ...current.notifications,
        ],
        systemLogs: [
          buildLog(actor.name, current.role, "Report Submitted", report.id, `${report.title} (${report.priority}) at ${report.building}, ${report.location}`, "Report", report.submittedAt),
          ...current.systemLogs,
        ],
      };
    });
    return report;
  }, [state]);

  const updateReport = useCallback((id: string, patch: Partial<IssueReport>) => {
    setState((current) => ({ ...current, reports: current.reports.map((report) => report.id === id ? { ...report, ...patch } : report) }));
  }, []);

  const assignPersonnel = useCallback((reportId: string, personnelId: string, method: AssignmentMeta["method"] = "recommended") => {
    const person = state.personnel.find((member) => member.id === personnelId);
    const targetReport = state.reports.find((report) => report.id === reportId);
    if (!person || !targetReport) return;
    const at = new Date().toISOString();
    const weights = state.settings.matchingWeights ?? defaultMatchingWeights;
    const matchInfo = getPersonnelMatches(targetReport, state.personnel, state.reports, weights).find(
      (item) => item.personnel.id === personnelId,
    );
    const score = matchInfo?.breakdown.total ?? 0;
    const reasons = matchInfo?.reasons ?? [];
    const methodLabel = method === "auto" ? "auto-matched" : method === "manual" ? "manually assigned" : "matched";
    setState((current) => {
      const actor = currentUser(current);
      return {
        ...current,
        reports: current.reports.map((report) => report.id === reportId ? {
          ...report,
          assignedPersonnelId: personnelId,
          assignmentMeta: { score, method, reasons, assignedAt: at },
          status: "Assigned",
          timeline: [...report.timeline, {
            status: "Assigned",
            at,
            note: `${person.name} ${methodLabel} (${score}% match score).`,
            actor: actor.name,
          }],
        } : report),
        notifications: [{ id: `NTF-${Date.now()}`, title: "Personnel assigned", description: `${person.name} was assigned to ${reportId} (${score}% match).`, at, read: false, reportId, kind: "Assignment" }, ...current.notifications],
        systemLogs: [
          buildLog(actor.name, current.role, "Personnel Assigned", reportId, `Assigned ${person.name} (${score}% match, ${method})`, "Assignment", at),
          ...current.systemLogs,
        ],
      };
    });
    toast.success(`${person.name} assigned (${score}% match)`);
  }, [state.personnel, state.reports, state.settings.matchingWeights]);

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
      notifications: [
        ...plan.map((picked, index) => ({
          id: `NTF-${Date.now()}-${index}`,
          title: "Auto-match assignment",
          description: `${picked.personnelName} auto-matched to ${picked.reportId} (${picked.score}% match).`,
          at,
          read: false,
          reportId: picked.reportId,
          kind: "Assignment" as const,
        })),
        ...current.notifications,
      ],
    }));
    toast.success(`Auto-matched ${plan.length} pending report${plan.length === 1 ? "" : "s"}`);
    return plan.length;
  }, [state]);

  const updateStatus = useCallback((reportId: string, status: IssueStatus, note = "Status updated.") => {
    const at = new Date().toISOString();
    const actor = currentUser(state).name;
    const kind: DemoNotification["kind"] = status === "Resolved" ? "Resolved" : "Status";
    setState((current) => ({
      ...current,
      reports: current.reports.map((report) => report.id === reportId ? {
        ...report,
        status,
        resolvedAt: status === "Resolved" ? at : status === "Pending" ? null : report.resolvedAt,
        timeline: [...report.timeline, { status, at, note, actor }],
      } : report),
      notifications: [{ id: `NTF-${Date.now()}`, title: status === "Resolved" ? "Issue resolved" : "Report status changed", description: `${reportId} is now ${status.toLowerCase()}.`, at, read: false, reportId, kind }, ...current.notifications],
      systemLogs: [
        buildLog(actor, current.role, "Status Updated", reportId, `Changed status to ${status}: ${note}`, "Status", at),
        ...current.systemLogs,
      ],
    }));
    toast.success(`Report marked ${status.toLowerCase()}`);
  }, [state]);

  const reopenReport = useCallback((reportId: string, reason: string) => {
    const at = new Date().toISOString();
    const actor = currentUser(state).name;
    const cleanReason = reason.trim() || "Reopened by reporter for follow-up inspection.";
    setState((current) => ({
      ...current,
      reports: current.reports.map((report) => report.id === reportId ? {
        ...report,
        status: "Pending",
        resolvedAt: null,
        timeline: [...report.timeline, { status: "Pending", at, note: `Reopened: ${cleanReason}`, actor }],
      } : report),
      notifications: [{ id: `NTF-${Date.now()}`, title: "Report reopened", description: `${reportId} was reopened: ${cleanReason}`, at, read: false, reportId, kind: "Status" }, ...current.notifications],
    }));
    toast.success("Report reopened for follow-up");
  }, [state]);

  const addProgressNote = useCallback((reportId: string, text: string, photo?: string) => {
    const at = new Date().toISOString();
    const author = currentUser(state).name;
    setState((current) => ({
      ...current,
      reports: current.reports.map((report) => report.id === reportId ? {
        ...report,
        progressNotes: [...report.progressNotes, { id: `NOTE-${Date.now()}`, at, author, text, ...(photo ? { photo } : {}) }],
        timeline: [...report.timeline, { status: report.status, at, note: text, actor: author }],
      } : report),
      notifications: [{ id: `NTF-${Date.now()}`, title: "Work progress updated", description: `${reportId}: ${text}`, at, read: false, reportId, kind: "Progress" }, ...current.notifications],
    }));
    toast.success("Progress note added");
  }, [state]);

  const deleteReport = useCallback((id: string) => {
    setState((current) => ({ ...current, reports: current.reports.filter((report) => report.id !== id) }));
    toast.success("Report deleted");
  }, []);

  const addFeedback = useCallback((reportId: string, rating: number, comment: string) => {
    setState((current) => ({ ...current, reports: current.reports.map((report) => report.id === reportId ? { ...report, feedback: { rating, comment, at: new Date().toISOString() } } : report) }));
    toast.success("Thank you for your feedback");
  }, []);

  const savePersonnel = useCallback((personnel: Personnel) => {
    setState((current) => {
      const actor = currentUser(current);
      const exists = current.personnel.some((member) => member.id === personnel.id);
      return {
        ...current,
        personnel: exists
          ? current.personnel.map((member) => member.id === personnel.id ? personnel : member)
          : [personnel, ...current.personnel],
        systemLogs: [
          buildLog(actor.name, current.role, exists ? "Personnel Updated" : "Personnel Added", personnel.id, `${personnel.name} (${personnel.specialization})`, "System"),
          ...current.systemLogs,
        ],
      };
    });
    toast.success("Personnel record saved");
  }, []);

  const updateAvailability = useCallback((personnelId: string, availability: Availability) => {
    setState((current) => ({ ...current, personnel: current.personnel.map((person) => person.id === personnelId ? { ...person, availability } : person) }));
  }, []);

  const saveLocation = useCallback((location: SchoolLocation) => {
    setState((current) => {
      const actor = currentUser(current);
      const exists = current.locations.some((entry) => entry.id === location.id);
      return {
        ...current,
        locations: exists
          ? current.locations.map((entry) => entry.id === location.id ? location : entry)
          : [location, ...current.locations],
        systemLogs: [
          buildLog(actor.name, current.role, exists ? "Location Updated" : "Location Added", location.id, location.label, "System"),
          ...current.systemLogs,
        ],
      };
    });
    toast.success("Location saved");
  }, []);

  const deleteLocation = useCallback((id: string) => {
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
  }, []);

  const saveUser = useCallback((draft: DemoUser) => {
    const account = normalizeAccount(draft);
    let error: string | null = null;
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
        nextPersonnel = [
          ...current.personnel,
          {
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
          },
        ];
      }
      error = accountSaveError(nextAccount, { ...current, personnel: nextPersonnel });
      if (error) return current;
      const actor = currentUser(current);
      const exists = current.users.some((entry) => entry.id === nextAccount.id);
      const isSelf = current.currentUserId === nextAccount.id;
      const reporterRole = nextAccount.role === "student" || nextAccount.role === "staff" ? nextAccount.role : null;
      return {
        ...current,
        role: isSelf ? nextAccount.role : current.role,
        personnel: nextPersonnel,
        users: exists
          ? current.users.map((entry) => entry.id === nextAccount.id ? nextAccount : entry)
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
    toast.success("User account saved");
    return true;
  }, []);

  const deleteUser = useCallback((userId: string) => {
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
    toast.success(`Deleted account ${deletedName || userId}`);
    return true;
  }, []);

  const updateSettings = useCallback((patch: Partial<FacilityState["settings"]>) => {
    setState((current) => {
      const actor = currentUser(current);
      return {
        ...current,
        settings: { ...current.settings, ...patch },
        systemLogs: [
          buildLog(actor.name, current.role, "Settings Updated", "System Config", `Updated ${Object.keys(patch).join(", ")}`, "System"),
          ...current.systemLogs,
        ],
      };
    });
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((current) => ({ ...current, notifications: current.notifications.map((item) => item.id === id ? { ...item, read: true } : item) }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((current) => ({ ...current, notifications: current.notifications.map((item) => ({ ...item, read: true })) }));
  }, []);

  const addNotification = useCallback((notification: Omit<DemoNotification, "id" | "at" | "read">) => {
    setState((current) => ({
      ...current,
      notifications: [{ ...notification, id: `NTF-${Date.now()}`, at: new Date().toISOString(), read: false }, ...current.notifications],
    }));
  }, []);

  const updateAvatar = useCallback((userId: string, avatarUrl: string | null) => {
    setState((current) => {
      const actor = currentUser(current);
      return {
        ...current,
        users: current.users.map((u) => u.id === userId ? { ...u, avatarUrl } : u),
        systemLogs: [
          buildLog(actor.name, current.role, "Avatar Updated", userId, avatarUrl ? "Profile photo uploaded" : "Profile photo removed", "System"),
          ...current.systemLogs,
        ],
      };
    });
    toast.success(avatarUrl ? "Profile photo updated" : "Profile photo removed");
  }, []);

  const actions = useMemo<FacilityActions>(() => ({
    state,
    ready,
    theme,
    toggleTheme,
    setRole,
    loginAsUser,
    logout,
    resetDemoState,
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
  }), [state, ready, theme, toggleTheme, setRole, loginAsUser, logout, resetDemoState, updateAvatar, addReport, updateReport, assignPersonnel, autoMatchAllPending, updateStatus, reopenReport, addProgressNote, deleteReport, addFeedback, savePersonnel, updateAvailability, saveLocation, deleteLocation, saveUser, deleteUser, updateSettings, markNotificationRead, markAllNotificationsRead, addNotification]);

  return <FacilityContext.Provider value={actions}>{children}</FacilityContext.Provider>;
}

export function useFacilityCare(): FacilityActions {
  const context = useContext(FacilityContext);
  if (!context) throw new Error("useFacilityCare must be used within FacilityProvider");
  return context;
}