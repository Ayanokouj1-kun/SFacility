import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import {
  currentUser,
  demoUsers,
  makeDemoState,
  type Availability,
  type DemoNotification,
  type DemoUser,
  type FacilityState,
  type IssueReport,
  type IssueStatus,
  type Personnel,
  type Role,
  type SchoolLocation,
} from "@/lib/facilitycare";

const STORAGE_KEY = "facilitycare-demo-v1";

interface FacilityActions {
  state: FacilityState;
  ready: boolean;
  setRole: (role: Role) => void;
  addReport: (draft: Omit<IssueReport, "id" | "status" | "submittedAt" | "assignedPersonnelId" | "timeline" | "progressNotes" | "image" | "resolution" | "resolvedAt" | "feedback"> & { image?: string | null }) => IssueReport;
  updateReport: (id: string, patch: Partial<IssueReport>) => void;
  assignPersonnel: (reportId: string, personnelId: string) => void;
  updateStatus: (reportId: string, status: IssueStatus, note?: string) => void;
  addProgressNote: (reportId: string, text: string, photo?: string) => void;
  deleteReport: (id: string) => void;
  addFeedback: (reportId: string, rating: number, comment: string) => void;
  savePersonnel: (personnel: Personnel) => void;
  updateAvailability: (personnelId: string, availability: Availability) => void;
  saveLocation: (location: SchoolLocation) => void;
  deleteLocation: (id: string) => void;
  saveUser: (user: DemoUser) => void;
  updateSettings: (patch: Partial<FacilityState["settings"]>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notification: Omit<DemoNotification, "id" | "at" | "read">) => void;
}

const FacilityContext = createContext<FacilityActions | null>(null);

export function FacilityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FacilityState>(() => makeDemoState());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<FacilityState>;
        const defaults = makeDemoState();
        const nextState: FacilityState = {
          ...defaults,
          ...saved,
          settings: { ...defaults.settings, ...saved.settings },
        };
        if (!nextState.users.some((user) => user.id === nextState.currentUserId)) {
          nextState.currentUserId = demoUsers[0]?.id ?? "USR-001";
          nextState.role = "admin";
        }
        setState(nextState);
      }
    } catch {
      toast.error("Saved demo data could not be loaded. Using sample records instead.");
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
    setState((current) => ({ ...current, role, currentUserId: demoUser.id }));
  }, [state.users]);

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
      image: draft.image ?? null,
      timeline: [{ status: "Pending", at: new Date().toISOString(), note: "Issue report submitted for review.", actor: currentUser(state).name }],
      progressNotes: [],
      resolution: "",
      resolvedAt: null,
      feedback: null,
    };
    setState((current) => ({
      ...current,
      reports: [report, ...current.reports],
      notifications: [
        { id: `NTF-${Date.now()}`, title: "New facility issue reported", description: `${report.title} · ${report.building}, ${report.location}`, at: report.submittedAt, read: false, reportId: report.id, kind: "New report" },
        ...current.notifications,
      ],
    }));
    return report;
  }, [state]);

  const updateReport = useCallback((id: string, patch: Partial<IssueReport>) => {
    setState((current) => ({ ...current, reports: current.reports.map((report) => report.id === id ? { ...report, ...patch } : report) }));
  }, []);

  const assignPersonnel = useCallback((reportId: string, personnelId: string) => {
    const person = state.personnel.find((member) => member.id === personnelId);
    if (!person) return;
    const at = new Date().toISOString();
    setState((current) => ({
      ...current,
      reports: current.reports.map((report) => report.id === reportId ? {
        ...report,
        assignedPersonnelId: personnelId,
        status: "Assigned",
        timeline: [...report.timeline, { status: "Assigned", at, note: `Assigned to ${person.name}.`, actor: currentUser(current).name }],
      } : report),
      notifications: [{ id: `NTF-${Date.now()}`, title: "Personnel assigned", description: `${person.name} was assigned to ${reportId}.`, at, read: false, reportId, kind: "Assignment" }, ...current.notifications],
    }));
    toast.success(`${person.name} assigned`);
  }, [state.personnel]);

  const updateStatus = useCallback((reportId: string, status: IssueStatus, note = "Status updated.") => {
    const at = new Date().toISOString();
    const actor = currentUser(state).name;
    const kind: DemoNotification["kind"] = status === "Resolved" ? "Resolved" : "Status";
    setState((current) => ({
      ...current,
      reports: current.reports.map((report) => report.id === reportId ? {
        ...report,
        status,
        resolvedAt: status === "Resolved" ? at : report.resolvedAt,
        timeline: [...report.timeline, { status, at, note, actor }],
      } : report),
      notifications: [{ id: `NTF-${Date.now()}`, title: status === "Resolved" ? "Issue resolved" : "Report status changed", description: `${reportId} is now ${status.toLowerCase()}.`, at, read: false, reportId, kind }, ...current.notifications],
    }));
    toast.success(`Report marked ${status.toLowerCase()}`);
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
    setState((current) => ({
      ...current,
      personnel: current.personnel.some((member) => member.id === personnel.id)
        ? current.personnel.map((member) => member.id === personnel.id ? personnel : member)
        : [personnel, ...current.personnel],
    }));
    toast.success("Personnel record saved");
  }, []);

  const updateAvailability = useCallback((personnelId: string, availability: Availability) => {
    setState((current) => ({ ...current, personnel: current.personnel.map((person) => person.id === personnelId ? { ...person, availability } : person) }));
  }, []);

  const saveLocation = useCallback((location: SchoolLocation) => {
    setState((current) => ({
      ...current,
      locations: current.locations.some((entry) => entry.id === location.id)
        ? current.locations.map((entry) => entry.id === location.id ? location : entry)
        : [location, ...current.locations],
    }));
    toast.success("Location saved");
  }, []);

  const deleteLocation = useCallback((id: string) => {
    setState((current) => ({ ...current, locations: current.locations.filter((location) => location.id !== id) }));
  }, []);

  const saveUser = useCallback((user: DemoUser) => {
    setState((current) => ({
      ...current,
      users: current.users.some((entry) => entry.id === user.id)
        ? current.users.map((entry) => entry.id === user.id ? user : entry)
        : [user, ...current.users],
    }));
    toast.success("Demo account saved");
  }, []);

  const updateSettings = useCallback((patch: Partial<FacilityState["settings"]>) => {
    setState((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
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

  const actions = useMemo<FacilityActions>(() => ({
    state,
    ready,
    setRole,
    addReport,
    updateReport,
    assignPersonnel,
    updateStatus,
    addProgressNote,
    deleteReport,
    addFeedback,
    savePersonnel,
    updateAvailability,
    saveLocation,
    deleteLocation,
    saveUser,
    updateSettings,
    markNotificationRead,
    markAllNotificationsRead,
    addNotification,
  }), [state, ready, setRole, addReport, updateReport, assignPersonnel, updateStatus, addProgressNote, deleteReport, addFeedback, savePersonnel, updateAvailability, saveLocation, deleteLocation, saveUser, updateSettings, markNotificationRead, markAllNotificationsRead, addNotification]);

  return <FacilityContext.Provider value={actions}>{children}</FacilityContext.Provider>;
}

export function useFacilityCare(): FacilityActions {
  const context = useContext(FacilityContext);
  if (!context) throw new Error("useFacilityCare must be used within FacilityProvider");
  return context;
}