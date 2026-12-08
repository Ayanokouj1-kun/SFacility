import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  defaultMatchingWeights,
  demoUsers,
  issueCategories,
  type Availability,
  type DemoNotification,
  type DemoUser,
  type FacilityState,
  type IssueReport,
  type IssueStatus,
  type Personnel,
  type Role,
  type SchoolLocation,
  type SystemLogEntry,
} from "@/lib/facilitycare";

type PersonnelRow = Database["public"]["Tables"]["personnel"]["Row"];
type UserProfileRow = Database["public"]["Tables"]["user_profiles"]["Row"];
type LocationRow = Database["public"]["Tables"]["school_locations"]["Row"];
type ReportRow = Database["public"]["Tables"]["issue_reports"]["Row"];
type TimelineRow = Database["public"]["Tables"]["issue_timeline"]["Row"];
type ProgressNoteRow = Database["public"]["Tables"]["issue_progress_notes"]["Row"];
type FeedbackRow = Database["public"]["Tables"]["issue_feedbacks"]["Row"];
type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];
type SettingsRow = Database["public"]["Tables"]["system_settings"]["Row"];
type CategoryRow = Database["public"]["Tables"]["issue_categories"]["Row"];

export interface SyncResult {
  ok: boolean;
  error?: string;
}

function toAppAvailability(value: PersonnelRow["availability"] | string): Availability {
  if (value === "Off Duty" || value === "Unavailable") return "Unavailable";
  if (value === "Busy") return "Busy";
  return "Available";
}

function toDbAvailability(value: Availability): PersonnelRow["availability"] {
  return value;
}

function toAppUser(row: UserProfileRow): DemoUser {
  const demoMatch = demoUsers.find((u) => u.id === row.id || u.username === row.username);
  return {
    id: row.id,
    username: row.username,
    password: demoMatch?.password ?? row.username,
    name: row.name,
    email: row.email,
    role: row.role,
    active: row.active,
    personnelId: row.personnel_id,
    avatarUrl: row.avatar_url ?? demoMatch?.avatarUrl ?? null,
  };
}

function toAppPersonnel(row: PersonnelRow): Personnel {
  return {
    id: row.id,
    employeeId: row.employee_id,
    name: row.name,
    specialization: row.specialization,
    skills: Array.isArray(row.skills) ? row.skills : [],
    availability: toAppAvailability(row.availability),
    email: row.email,
    phone: row.phone ?? "",
    baseLocation: row.base_location,
    capacity: Number(row.capacity) || 5,
  };
}

function toAppLocation(row: LocationRow): SchoolLocation {
  return {
    id: row.id,
    building: row.building,
    floor: row.floor,
    room: row.room,
    label: row.label,
    ...(row.facility_type ? { facilityType: row.facility_type } : {}),
  };
}

function toAppNotification(row: NotificationRow): DemoNotification {
  const kind = (
    row.kind === "New report" ||
    row.kind === "Assignment" ||
    row.kind === "Progress" ||
    row.kind === "Resolved" ||
    row.kind === "Status"
      ? row.kind
      : "Status"
  ) as DemoNotification["kind"];
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    at: row.created_at,
    read: row.is_read,
    reportId: row.report_id,
    kind,
  };
}

export interface SupabaseWorkspacePayload {
  personnel: Personnel[];
  users: DemoUser[];
  supabaseUserIds: string[];
  locations: SchoolLocation[];
  reports: IssueReport[];
  notifications: DemoNotification[];
  settings: FacilityState["settings"];
  systemLogs: SystemLogEntry[];
}

export async function fetchWorkspaceFromSupabase(): Promise<{
  data: SupabaseWorkspacePayload | null;
  error?: string;
}> {
  try {
    const [
      personnelRes,
      usersRes,
      locationsRes,
      reportsRes,
      timelineRes,
      notesRes,
      feedbacksRes,
      notificationsRes,
      settingsRes,
      categoriesRes,
    ] = await Promise.all([
      supabase.from("personnel").select("*").order("id", { ascending: true }),
      supabase.from("user_profiles").select("*").order("id", { ascending: true }),
      supabase.from("school_locations").select("*").order("id", { ascending: true }),
      supabase.from("issue_reports").select("*").order("submitted_at", { ascending: false }),
      supabase.from("issue_timeline").select("*").order("created_at", { ascending: true }),
      supabase.from("issue_progress_notes").select("*").order("created_at", { ascending: true }),
      supabase.from("issue_feedbacks").select("*").order("created_at", { ascending: false }),
      supabase.from("notifications").select("*").order("created_at", { ascending: false }),
      supabase.from("system_settings").select("*").eq("id", 1).maybeSingle(),
      supabase.from("issue_categories").select("*").order("name", { ascending: true }),
    ]);

    const firstError =
      personnelRes.error ||
      usersRes.error ||
      locationsRes.error ||
      reportsRes.error ||
      timelineRes.error ||
      notesRes.error ||
      feedbacksRes.error ||
      notificationsRes.error ||
      settingsRes.error ||
      categoriesRes.error;

    if (firstError) {
      return { data: null, error: firstError.message };
    }

    const personnel = (personnelRes.data ?? []).map(toAppPersonnel);

    const dbUsers = (usersRes.data ?? []).map(toAppUser);
    const dbUserIds = new Set(dbUsers.map((u) => u.id));
    // Keep baseline admin/sys_admin login accounts available if not yet seeded in user_profiles.
    const missingAdminFallback = demoUsers.filter(
      (u) => (u.role === "sys_admin" || u.role === "admin") && !dbUserIds.has(u.id),
    );
    const users = [...missingAdminFallback, ...dbUsers];

    const locations = (locationsRes.data ?? []).map(toAppLocation);

    const timelineByReport = new Map<string, TimelineRow[]>();
    for (const row of timelineRes.data ?? []) {
      const list = timelineByReport.get(row.report_id) ?? [];
      list.push(row);
      timelineByReport.set(row.report_id, list);
    }

    const notesByReport = new Map<string, ProgressNoteRow[]>();
    for (const row of notesRes.data ?? []) {
      const list = notesByReport.get(row.report_id) ?? [];
      list.push(row);
      notesByReport.set(row.report_id, list);
    }

    const feedbackByReport = new Map<string, FeedbackRow>();
    for (const row of feedbacksRes.data ?? []) {
      feedbackByReport.set(row.report_id, row);
    }

    const reports: IssueReport[] = (reportsRes.data ?? []).map((row: ReportRow) => {
      const timeline = (timelineByReport.get(row.id) ?? []).map((t) => ({
        status: t.status as IssueStatus,
        at: t.created_at,
        note: t.note,
        actor: t.actor,
      }));
      const progressNotes = (notesByReport.get(row.id) ?? []).map((n) => ({
        id: n.id,
        at: n.created_at,
        author: n.author,
        text: n.text,
        ...(n.photo_url ? { photo: n.photo_url } : {}),
      }));
      const fb = feedbackByReport.get(row.id);
      return {
        id: row.id,
        title: row.title,
        category: row.category,
        description: row.description,
        building: row.building,
        location: row.location,
        priority: row.priority,
        status: row.status,
        reportedById: row.reported_by_id ?? "",
        reportedBy: row.reported_by,
        reporterRole: row.reporter_role === "staff" ? "staff" : "student",
        submittedAt: row.submitted_at,
        assignedPersonnelId: row.assigned_personnel_id,
        assignmentMeta:
          row.assignment_score !== null || row.assignment_method !== null
            ? {
                score: Number(row.assignment_score ?? 0),
                method: row.assignment_method ?? "recommended",
                reasons: Array.isArray(row.assignment_reasons) ? row.assignment_reasons : [],
                assignedAt: row.assigned_at ?? row.updated_at,
              }
            : null,
        image: row.image_url,
        timeline,
        progressNotes,
        resolution: row.resolution ?? "",
        resolvedAt: row.resolved_at,
        feedback: fb
          ? {
              rating: fb.rating,
              comment: fb.comment ?? "",
              at: fb.created_at,
            }
          : null,
      };
    });

    const notifications = (notificationsRes.data ?? []).map(toAppNotification);

    const settingsRow = settingsRes.data as SettingsRow | null;
    const categoryRows = (categoriesRes.data ?? []) as CategoryRow[];
    const enabledFromCategories = categoryRows.filter((c) => c.enabled).map((c) => c.name);
    const customFromCategories = categoryRows.filter((c) => c.is_custom).map((c) => c.name);

    const settings: FacilityState["settings"] = {
      schoolName: settingsRow?.school_name ?? "Northfield Learning Academy",
      campus: settingsRow?.campus ?? "Main campus",
      emailNotifications: true,
      urgentAlerts: settingsRow?.urgent_alerts ?? true,
      enabledCategories:
        enabledFromCategories.length > 0
          ? enabledFromCategories
          : settingsRow?.enabled_categories?.length
            ? settingsRow.enabled_categories
            : [...issueCategories],
      customCategories:
        customFromCategories.length > 0
          ? customFromCategories
          : settingsRow?.custom_categories ?? [],
      matchingWeights: settingsRow
        ? {
            expertise: Number(settingsRow.weight_expertise),
            availability: Number(settingsRow.weight_availability),
            workload: Number(settingsRow.weight_workload),
            location: Number(settingsRow.weight_location),
            trackRecord: Number(settingsRow.weight_track_record),
          }
        : { ...defaultMatchingWeights },
    };

    const systemLogs: SystemLogEntry[] = [...(timelineRes.data ?? [])]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 40)
      .map((t, index) => ({
        id: `LOG-DB-${index + 1}`,
        at: t.created_at,
        actor: t.actor,
        actorRole: "admin" as Role,
        action: t.status === "Pending" ? "Report Submitted" : t.status === "Assigned" ? "Personnel Assigned" : "Status Updated",
        target: t.report_id,
        details: t.note,
        category: t.status === "Pending" ? "Report" : t.status === "Assigned" ? "Assignment" : "Status",
      }));

    return {
      data: {
        personnel,
        users,
        supabaseUserIds: Array.from(dbUserIds),
        locations,
        reports,
        notifications,
        settings,
        systemLogs,
      },
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : "Failed to connect to Supabase",
    };
  }
}

export async function insertReportToSupabase(
  report: IssueReport,
  supabaseUserIds: Set<string>,
): Promise<SyncResult> {
  const safeReportedById =
    report.reportedById && supabaseUserIds.has(report.reportedById) ? report.reportedById : null;

  const { data, error } = await supabase
    .from("issue_reports")
    .insert({
      id: report.id,
      title: report.title,
      category: String(report.category),
      description: report.description,
      building: report.building,
      location: report.location,
      priority: report.priority,
      status: report.status === "Rejected" ? "Pending" : report.status,
      reported_by_id: safeReportedById,
      reported_by: report.reportedBy,
      reporter_role: report.reporterRole,
      submitted_at: report.submittedAt,
      assigned_personnel_id: report.assignedPersonnelId,
      image_url: report.image,
      resolution: report.resolution,
      resolved_at: report.resolvedAt,
    })
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked inserting the report (sign in with a Supabase Auth account)." };
  }

  const firstTimeline = report.timeline[0];
  if (firstTimeline) {
    await supabase.from("issue_timeline").insert({
      report_id: report.id,
      status: firstTimeline.status === "Rejected" ? "Pending" : firstTimeline.status,
      note: firstTimeline.note,
      actor: firstTimeline.actor,
      created_at: firstTimeline.at,
    });
  }

  return { ok: true };
}

export async function patchReportInSupabase(
  id: string,
  patch: Partial<IssueReport>,
): Promise<SyncResult> {
  const updatePayload: Database["public"]["Tables"]["issue_reports"]["Update"] = {
    updated_at: new Date().toISOString(),
  };
  if (patch.title !== undefined) updatePayload.title = patch.title;
  if (patch.category !== undefined) updatePayload.category = String(patch.category);
  if (patch.description !== undefined) updatePayload.description = patch.description;
  if (patch.building !== undefined) updatePayload.building = patch.building;
  if (patch.location !== undefined) updatePayload.location = patch.location;
  if (patch.priority !== undefined) updatePayload.priority = patch.priority;
  if (patch.status !== undefined) {
    updatePayload.status = patch.status === "Rejected" ? "Pending" : patch.status;
  }
  if (patch.assignedPersonnelId !== undefined) {
    updatePayload.assigned_personnel_id = patch.assignedPersonnelId;
  }
  if (patch.image !== undefined) updatePayload.image_url = patch.image;
  if (patch.resolution !== undefined) updatePayload.resolution = patch.resolution;
  if (patch.resolvedAt !== undefined) updatePayload.resolved_at = patch.resolvedAt;
  if (patch.assignmentMeta !== undefined) {
    updatePayload.assignment_score = patch.assignmentMeta?.score ?? null;
    updatePayload.assignment_method = patch.assignmentMeta?.method ?? null;
    updatePayload.assignment_reasons = patch.assignmentMeta?.reasons ?? [];
    updatePayload.assigned_at = patch.assignmentMeta?.assignedAt ?? null;
  }

  const { data, error } = await supabase
    .from("issue_reports")
    .update(updatePayload)
    .eq("id", id)
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked updating the report (no rows updated)." };
  }
  return { ok: true };
}

export async function insertTimelineToSupabase(
  reportId: string,
  status: IssueStatus,
  note: string,
  actor: string,
  at: string,
): Promise<SyncResult> {
  const { error } = await supabase.from("issue_timeline").insert({
    report_id: reportId,
    status: status === "Rejected" ? "Pending" : status,
    note,
    actor,
    created_at: at,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function insertProgressNoteToSupabase(
  reportId: string,
  id: string,
  author: string,
  text: string,
  at: string,
  photo?: string,
): Promise<SyncResult> {
  const { error } = await supabase.from("issue_progress_notes").insert({
    id,
    report_id: reportId,
    author,
    text,
    photo_url: photo ?? null,
    created_at: at,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteReportFromSupabase(id: string): Promise<SyncResult> {
  await supabase.from("issue_timeline").delete().eq("report_id", id);
  await supabase.from("issue_progress_notes").delete().eq("report_id", id);
  await supabase.from("issue_feedbacks").delete().eq("report_id", id);
  await supabase.from("notifications").delete().eq("report_id", id);
  const { data, error } = await supabase.from("issue_reports").delete().eq("id", id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked deleting the report." };
  }
  return { ok: true };
}

export async function upsertFeedbackToSupabase(
  reportId: string,
  rating: number,
  comment: string,
  submittedBy: string,
): Promise<SyncResult> {
  const { error } = await supabase.from("issue_feedbacks").upsert(
    {
      report_id: reportId,
      rating,
      comment,
      submitted_by: submittedBy,
    },
    { onConflict: "report_id" },
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function upsertPersonnelToSupabase(person: Personnel): Promise<SyncResult> {
  const { data, error } = await supabase
    .from("personnel")
    .upsert(
      {
        id: person.id,
        employee_id: person.employeeId,
        name: person.name,
        specialization: person.specialization,
        skills: person.skills,
        availability: toDbAvailability(person.availability),
        email: person.email,
        phone: person.phone || null,
        base_location: person.baseLocation,
        capacity: person.capacity,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    )
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked saving personnel." };
  }
  return { ok: true };
}

export async function patchAvailabilityInSupabase(
  personnelId: string,
  availability: Availability,
): Promise<SyncResult> {
  const { data, error } = await supabase
    .from("personnel")
    .update({
      availability: toDbAvailability(availability),
      updated_at: new Date().toISOString(),
    })
    .eq("id", personnelId)
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked updating availability." };
  }
  return { ok: true };
}

export async function upsertLocationToSupabase(location: SchoolLocation): Promise<SyncResult> {
  const { data, error } = await supabase
    .from("school_locations")
    .upsert(
      {
        id: location.id,
        building: location.building,
        floor: location.floor,
        room: location.room,
        label: location.label,
        facility_type: location.facilityType ?? "General",
      },
      { onConflict: "id" },
    )
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked saving location." };
  }
  return { ok: true };
}

export async function deleteLocationFromSupabase(id: string): Promise<SyncResult> {
  const { data, error } = await supabase.from("school_locations").delete().eq("id", id).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked deleting the location." };
  }
  return { ok: true };
}

export async function upsertUserProfileToSupabase(user: DemoUser): Promise<SyncResult> {
  const { data, error } = await supabase
    .from("user_profiles")
    .upsert(
      {
        id: user.id,
        username: user.username ?? (user.email.split("@")[0] || user.id),
        name: user.name,
        email: user.email,
        role: user.role,
        active: user.active,
        personnel_id: user.personnelId,
        avatar_url: user.avatarUrl ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    )
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked saving user profile." };
  }
  return { ok: true };
}

export async function deleteUserProfileFromSupabase(userId: string): Promise<SyncResult> {
  // Detach optional foreign keys before deleting the user profile row.
  await supabase.from("issue_reports").update({ reported_by_id: null }).eq("reported_by_id", userId);
  await supabase.from("notifications").update({ recipient_user_id: null }).eq("recipient_user_id", userId);
  await supabase.from("issue_categories").update({ created_by: null }).eq("created_by", userId);

  const { data, error } = await supabase.from("user_profiles").delete().eq("id", userId).select("id");
  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked deleting the user profile." };
  }
  return { ok: true };
}

export async function patchUserAvatarInSupabase(
  userId: string,
  avatarUrl: string | null,
): Promise<SyncResult> {
  const { data, error } = await supabase
    .from("user_profiles")
    .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
    .eq("id", userId)
    .select("id");
  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked updating avatar." };
  }
  return { ok: true };
}

export async function patchSystemSettingsInSupabase(
  patch: Partial<FacilityState["settings"]>,
): Promise<SyncResult> {
  const updatePayload: Database["public"]["Tables"]["system_settings"]["Update"] = {
    updated_at: new Date().toISOString(),
  };
  if (patch.schoolName !== undefined) updatePayload.school_name = patch.schoolName;
  if (patch.campus !== undefined) updatePayload.campus = patch.campus;
  if (patch.urgentAlerts !== undefined) updatePayload.urgent_alerts = patch.urgentAlerts;
  if (patch.enabledCategories !== undefined) {
    updatePayload.enabled_categories = patch.enabledCategories.map(String);
  }
  if (patch.customCategories !== undefined) {
    updatePayload.custom_categories = patch.customCategories;
  }
  if (patch.matchingWeights) {
    updatePayload.weight_expertise = patch.matchingWeights.expertise;
    updatePayload.weight_availability = patch.matchingWeights.availability;
    updatePayload.weight_workload = patch.matchingWeights.workload;
    updatePayload.weight_location = patch.matchingWeights.location;
    updatePayload.weight_track_record = patch.matchingWeights.trackRecord;
  }

  const { data, error } = await supabase
    .from("system_settings")
    .update(updatePayload)
    .eq("id", 1)
    .select("id");

  if (error) return { ok: false, error: error.message };
  if (!data || data.length === 0) {
    return { ok: false, error: "Supabase RLS blocked updating system settings." };
  }
  return { ok: true };
}

export async function insertNotificationToSupabase(
  notification: DemoNotification,
): Promise<SyncResult> {
  const { error } = await supabase.from("notifications").insert({
    id: notification.id,
    title: notification.title,
    description: notification.description,
    report_id: notification.reportId,
    kind: notification.kind,
    is_read: notification.read,
    created_at: notification.at,
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function markNotificationReadInSupabase(id: string): Promise<SyncResult> {
  const { error } = await supabase.from("notifications").update({ is_read: true }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function markAllNotificationsReadInSupabase(): Promise<SyncResult> {
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("is_read", false);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
