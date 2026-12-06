import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Camera,
  Check,
  CheckCheck,
  Clock3,
  Edit3,
  MapPin,
  MoreHorizontal,
  Plus,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
  Wrench,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { FacilityShell, RoleGuard, roleDisplayLabel } from "@/components/facility-shell";
import { EmptyState, MetricCard, PageHeader, PersonAvatar, PriorityBadge, SectionHeading, StatusBadge } from "@/components/facility-ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, defaultAvatarUrl, formatDate, getSlaInfo, initials, issueCategories, nextUserId, type Availability, type DemoUser, type FacilityState, type Personnel, type Role, type SchoolLocation } from "@/lib/facilitycare";
import { toast } from "sonner";

const chartColors = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];
const inputClass = "h-9";

function AdminGate({ children }: { children: React.ReactNode; title: string }) {
  return <RoleGuard allowed={["admin", "sys_admin"]}>{children}</RoleGuard>;
}

function SysAdminGate({ children }: { children: React.ReactNode; title: string }) {
  return <RoleGuard allowed={["sys_admin"]}>{children}</RoleGuard>;
}

function FacilityAdminGate({ children }: { children: React.ReactNode; title: string }) {
  return <RoleGuard allowed={["admin"]}>{children}</RoleGuard>;
}

interface PersonnelDraft {
  id: string;
  employeeId: string;
  name: string;
  specialization: string;
  skills: string;
  availability: Availability;
  email: string;
  phone: string;
  baseLocation: string;
  capacity: string;
}

const emptyPersonnelDraft: PersonnelDraft = {
  id: "", employeeId: "", name: "", specialization: "", skills: "", availability: "Available", email: "", phone: "", baseLocation: "Building A", capacity: "5",
};

function personnelToDraft(person: Personnel): PersonnelDraft {
  return { ...person, skills: person.skills.join(", "), capacity: String(person.capacity) };
}

export function PersonnelPage() {
  const { state, savePersonnel, updateAvailability } = useFacilityCare();
  const [query, setQuery] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState<"all" | Availability>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<PersonnelDraft>(emptyPersonnelDraft);
  const isAdmin = state.role === "admin" || state.role === "sys_admin";
  const filtered = state.personnel.filter((person) => {
    const statusMatch = availabilityFilter === "all" || person.availability === availabilityFilter;
    const textMatch = `${person.name} ${person.employeeId} ${person.specialization} ${person.baseLocation} ${person.skills.join(" ")}`
      .toLowerCase()
      .includes(query.toLowerCase());
    return statusMatch && textMatch;
  });
  const counts = useMemo(
    () => ({
      all: state.personnel.length,
      Available: state.personnel.filter((p) => p.availability === "Available").length,
      Busy: state.personnel.filter((p) => p.availability === "Busy").length,
      Unavailable: state.personnel.filter((p) => p.availability === "Unavailable").length,
    }),
    [state.personnel],
  );
  const activeTasks = (personId: string) => state.reports.filter((report) => report.assignedPersonnelId === personId && report.status !== "Resolved" && report.status !== "Rejected").length;
  const openCreate = () => { setDraft(emptyPersonnelDraft); setDialogOpen(true); };
  const openEdit = (person: Personnel) => { setDraft(personnelToDraft(person)); setDialogOpen(true); };
  const saveDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.name.trim() || !draft.specialization.trim()) { toast.error("Name and specialization are required."); return; }
    const nextId = draft.id || `PER-${String(state.personnel.length + 1).padStart(3, "0")}`;
    const slug = draft.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "") || "tech";
    savePersonnel({
      ...draft,
      id: nextId,
      employeeId: draft.employeeId.trim() || `FC-EMP-${String(1200 + state.personnel.length).padStart(4, "0")}`,
      name: draft.name.trim(),
      specialization: draft.specialization.trim(),
      skills: draft.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
      email: draft.email.trim() || `${slug}@fs.ph`,
      phone: draft.phone.trim(),
      baseLocation: draft.baseLocation.trim() || "Main campus",
      capacity: Math.max(1, Number(draft.capacity) || 5),
    });
    setDialogOpen(false);
  };
  return <SysAdminGate title="Maintenance personnel"><FacilityShell>
    <PageHeader title="Personnel" description="Manage maintenance technicians, skills, availability, and active task capacity." action={<Button size="sm" onClick={openCreate}><Plus /> Add personnel</Button>} />
    <div className="mb-3 flex flex-wrap items-center gap-1.5">
      {(["all", "Available", "Busy", "Unavailable"] as const).map((item) => {
        const active = availabilityFilter === item;
        return (
          <button
            key={item}
            type="button"
            onClick={() => setAvailabilityFilter(item)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
              active
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            <span>{item === "all" ? "All" : item}</span>
            <span className={`rounded-sm px-1.5 py-0.2 text-[10px] tabular-nums ${active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
              {counts[item]}
            </span>
          </button>
        );
      })}
    </div>
    <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <Input className="h-9 sm:max-w-xs" placeholder="Search name, ID, specialty, or skill..." aria-label="Search personnel" value={query} onChange={(event) => setQuery(event.target.value)} />
      <p className="text-xs text-muted-foreground">{filtered.length} of {state.personnel.length} technicians</p>
    </div>
    <Card className="overflow-hidden rounded-2xl border-border/85 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {filtered.length === 0 ? (
        <div className="p-5">
          <EmptyState title="No personnel found" detail="Try another search or add a team member." action={<Button size="sm" onClick={openCreate}><Plus /> Add personnel</Button>} />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-xs">
            <thead className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3.5 py-2.5 font-medium">Technician</th>
                <th className="px-3.5 py-2.5 font-medium">Skills</th>
                <th className="px-3.5 py-2.5 font-medium">Base Location</th>
                <th className="px-3.5 py-2.5 font-medium">Workload</th>
                <th className="px-3.5 py-2.5 font-medium">Availability</th>
                <th className="px-3.5 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((person) => {
                const workload = activeTasks(person.id);
                const loadPct = Math.min(100, Math.round((workload / Math.max(1, person.capacity)) * 100));
                return (
                  <tr key={person.id} className="align-middle transition-colors hover:bg-muted/30">
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <PersonAvatar name={person.name} size="small" />
                        <div className="min-w-0">
                          <Link to="/personnel/$personId" params={{ personId: person.id }} className="block truncate text-sm font-medium text-foreground hover:text-primary">
                            {person.name}
                          </Link>
                          <p className="truncate text-[11px] text-muted-foreground">
                            <span className="font-mono">{person.employeeId}</span> · {person.specialization}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-[220px] px-3.5 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {person.skills.slice(0, 3).map((skill) => (
                          <span key={skill} className="rounded-sm bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {person.baseLocation}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <div className="w-24 space-y-1">
                        <div className="flex items-center justify-between text-[11px] tabular-nums">
                          <span className="font-semibold text-foreground">{workload}/{person.capacity}</span>
                          <span className="text-muted-foreground">{loadPct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${loadPct}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5">
                      {isAdmin ? (
                        <Select value={person.availability} onValueChange={(value) => updateAvailability(person.id, value as Availability)}>
                          <SelectTrigger className="h-7 w-28 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>{["Available", "Busy", "Unavailable"].map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
                        </Select>
                      ) : (
                        <span className="font-medium text-foreground">{person.availability}</span>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                          <Link to="/personnel/$personId" params={{ personId: person.id }}>
                            Profile <ArrowRight className="h-3 w-3" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Edit ${person.name}`} onClick={() => openEdit(person)}>
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogContent className="gap-3 p-4 sm:max-w-[540px]">
        <DialogHeader className="space-y-0.5">
          <DialogTitle className="text-base">{draft.id ? "Edit personnel" : "Add personnel"}</DialogTitle>
          <DialogDescription className="text-xs">Maintain technician skills, availability, and contact details.</DialogDescription>
        </DialogHeader>
        <form id="personnel-form" className="space-y-2.5" onSubmit={saveDraft}>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="person-name" className="text-xs">Name</Label>
              <Input id="person-name" className="h-8 text-xs" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="person-speciality" className="text-xs">Specialization</Label>
              <Input id="person-speciality" className="h-8 text-xs" value={draft.specialization} onChange={(event) => setDraft({ ...draft, specialization: event.target.value })} placeholder="e.g. Electrician" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="person-employee" className="text-xs">Employee ID</Label>
              <Input id="person-employee" className="h-8 font-mono text-xs" value={draft.employeeId} onChange={(event) => setDraft({ ...draft, employeeId: event.target.value })} placeholder="Generated if blank" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="person-phone" className="text-xs">Phone</Label>
              <Input id="person-phone" className="h-8 text-xs" value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="person-location" className="text-xs">Base location</Label>
              <Input id="person-location" className="h-8 text-xs" value={draft.baseLocation} onChange={(event) => setDraft({ ...draft, baseLocation: event.target.value })} />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="person-skills" className="text-xs">Skills (comma separated)</Label>
              <Input id="person-skills" className="h-8 text-xs" value={draft.skills} onChange={(event) => setDraft({ ...draft, skills: event.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="person-capacity" className="text-xs">Task capacity</Label>
              <Input id="person-capacity" type="number" min="1" max="20" className="h-8 text-xs" value={draft.capacity} onChange={(event) => setDraft({ ...draft, capacity: event.target.value })} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Availability</Label>
              <Select value={draft.availability} onValueChange={(value) => setDraft({ ...draft, availability: value as Availability })}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>{["Available", "Busy", "Unavailable"].map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button type="submit" size="sm" form="personnel-form">Save personnel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </FacilityShell></SysAdminGate>;
}

export function PersonnelProfilePage({ personId }: { personId: string }) {
  const { state } = useFacilityCare();
  const person = state.personnel.find((item) => item.id === personId);
  const backTo = "/personnel";
  const backLabel = "Back to personnel";

  if (!person) {
    return (
      <FacilityShell>
        <PageHeader title="Personnel profile" />
        <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <EmptyState
            title="Person not found"
            detail="This team member is no longer in the active personnel roster."
            action={
              <Button asChild variant="outline" size="sm">
                <Link to={backTo}>
                  <ArrowLeft /> {backLabel}
                </Link>
              </Button>
            }
          />
        </Card>
      </FacilityShell>
    );
  }

  const reports = state.reports.filter((report) => report.assignedPersonnelId === person.id);
  const active = reports.filter((report) => report.status !== "Resolved" && report.status !== "Rejected");
  const completed = reports.filter((report) => report.status === "Resolved");

  return (
    <FacilityShell>
      <div className="mb-2.5">
        <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
          <Link to={backTo}>
            <ArrowLeft className="h-3.5 w-3.5" /> {backLabel}
          </Link>
        </Button>
      </div>
      <PageHeader
        title={person.name}
        description={`${person.employeeId} · ${person.specialization} · ${person.baseLocation}`}
        action={
          <span
            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
              person.availability === "Available"
                ? "bg-status-resolved text-status-resolved-foreground"
                : person.availability === "Busy"
                  ? "bg-status-pending text-status-pending-foreground"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {person.availability}
          </span>
        }
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <MetricCard label="Active tasks" value={active.length} icon={Wrench} tone="violet" />
        <MetricCard label="Completed tasks" value={completed.length} icon={Check} tone="green" />
        <MetricCard label="Current workload" value={`${active.length} / ${person.capacity}`} icon={Clock3} />
      </div>
      <div className="mt-3.5 grid gap-3.5 xl:grid-cols-[300px_1fr]">
        <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center gap-3">
            <PersonAvatar name={person.name} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{person.name}</p>
              <p className="truncate text-xs text-muted-foreground">{person.specialization}</p>
            </div>
          </div>
          <dl className="mt-3.5 space-y-2.5 border-t border-border pt-3 text-xs">
            {person.phone && (
              <div>
                <dt className="text-[11px] text-muted-foreground">Phone</dt>
                <dd className="mt-0.5">
                  <a className="font-medium text-primary hover:underline" href={`tel:${person.phone.replaceAll(" ", "")}`}>
                    {person.phone}
                  </a>
                </dd>
              </div>
            )}
            <div>
              <dt className="text-[11px] text-muted-foreground">Base location</dt>
              <dd className="mt-0.5 font-medium text-foreground">{person.baseLocation}</dd>
            </div>
            <div>
              <dt className="mb-1.5 text-[11px] text-muted-foreground">Skills</dt>
              <dd className="flex flex-wrap gap-1">
                {person.skills.map((skill) => (
                  <span key={skill} className="rounded-sm bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
                    {skill}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </Card>
        <div className="space-y-3.5">
          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <SectionHeading title="Active tasks" detail="Work currently assigned to this technician" />
            {active.length ? (
              <div className="divide-y divide-border">
                {active.map((report) => (
                  <div key={report.id} className="flex flex-wrap items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link to="/issues/$issueId" params={{ issueId: report.id }} className="text-xs font-medium text-foreground hover:text-primary sm:text-sm">
                        {report.title}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">
                        {report.id} · {report.building}, {report.location}
                      </p>
                    </div>
                    <StatusBadge status={report.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground">
                No active tasks assigned. New assignments will appear here.
              </p>
            )}
          </Card>
          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <SectionHeading title="Assignment history" detail="Recently completed issues" />
            {completed.length ? (
              <div className="divide-y divide-border">
                {completed.map((report) => (
                  <div key={report.id} className="flex flex-wrap items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link to="/issues/$issueId" params={{ issueId: report.id }} className="text-xs font-medium text-foreground hover:text-primary sm:text-sm">
                        {report.title}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">
                        {report.id} · Completed {report.resolvedAt ? formatDate(report.resolvedAt) : "—"}
                      </p>
                    </div>
                    <StatusBadge status={report.status} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground">
                No completed tasks yet. Resolved assignments will be listed here.
              </p>
            )}
          </Card>
        </div>
      </div>
    </FacilityShell>
  );
}

interface LocationDraft { id: string; building: string; floor: string; room: string; }

export function LocationsPage() {
  const { state, saveLocation, deleteLocation } = useFacilityCare();
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<LocationDraft>({ id: "", building: "", floor: "", room: "" });
  const openNew = () => { setDraft({ id: "", building: "", floor: "", room: "" }); setDialogOpen(true); };
  const edit = (location: SchoolLocation) => { setDraft({ id: location.id, building: location.building, floor: location.floor, room: location.room }); setDialogOpen(true); };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.building.trim() || !draft.room.trim()) { toast.error("Building and room are required."); return; }
    const id = draft.id || `LOC-${String(state.locations.length + 1).padStart(3, "0")}`;
    const building = draft.building.trim(); const room = draft.room.trim();
    saveLocation({ id, building, floor: draft.floor.trim() || "Ground floor", room, label: `${building} · ${room}` });
    setDialogOpen(false);
  };
  const filtered = state.locations.filter((location) => `${location.building} ${location.floor} ${location.room}`.toLowerCase().includes(search.toLowerCase()));
  return <SysAdminGate title="Building and location management"><FacilityShell>
    <PageHeader eyebrow="Campus directory" title="Buildings & locations" description="Maintain the buildings, floors, and rooms available when a report is submitted." action={<Button size="sm" onClick={openNew}><Plus /> Add location</Button>} />
    <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"><Input className="h-9 sm:max-w-xs" placeholder="Search building or room" aria-label="Search locations" value={search} onChange={(event) => setSearch(event.target.value)} /><p className="text-xs text-muted-foreground">{filtered.length} of {state.locations.length} locations</p></div>
    <Card className="overflow-hidden rounded-2xl border-border/85 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">{filtered.length ? <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-xs"><thead className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground"><tr><th className="px-3.5 py-2.5 font-medium">Building</th><th className="px-3.5 py-2.5 font-medium">Floor</th><th className="px-3.5 py-2.5 font-medium">Room / area</th><th className="px-3.5 py-2.5 font-medium">Label</th><th className="px-3.5 py-2.5 text-right font-medium">Actions</th></tr></thead><tbody className="divide-y divide-border">{filtered.map((location) => <tr key={location.id} className="transition-colors hover:bg-muted/30"><td className="px-3.5 py-2.5 font-medium text-foreground">{location.building}</td><td className="px-3.5 py-2.5 text-muted-foreground">{location.floor}</td><td className="px-3.5 py-2.5 text-muted-foreground">{location.room}</td><td className="px-3.5 py-2.5 text-muted-foreground">{location.label}</td><td className="px-3.5 py-2.5 text-right"><div className="inline-flex gap-1"><Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Edit ${location.label}`} onClick={() => edit(location)}><Edit3 className="h-3.5 w-3.5" /></Button><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" aria-label={`Delete ${location.label}`}><Trash2 className="h-3.5 w-3.5" /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this location?</AlertDialogTitle><AlertDialogDescription>{location.label} will be removed from the demo location list.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => deleteLocation(location.id)}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div></td></tr>)}</tbody></table></div> : <EmptyState title="No locations found" detail="Add a campus location or change your search." action={<Button size="sm" onClick={openNew}><Plus /> Add location</Button>} />}</Card>
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent className="sm:max-w-[440px]"><DialogHeader><DialogTitle>{draft.id ? "Edit location" : "Add location"}</DialogTitle><DialogDescription>Building and room labels help staff find the reported issue.</DialogDescription></DialogHeader><form id="location-form" className="space-y-3" onSubmit={save}><div className="space-y-1"><Label htmlFor="location-building" className="text-xs">Building</Label><Input id="location-building" className="h-8 text-xs" value={draft.building} onChange={(event) => setDraft({ ...draft, building: event.target.value })} /></div><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label htmlFor="location-floor" className="text-xs">Floor</Label><Input id="location-floor" className="h-8 text-xs" value={draft.floor} onChange={(event) => setDraft({ ...draft, floor: event.target.value })} /></div><div className="space-y-1"><Label htmlFor="location-room" className="text-xs">Room / area</Label><Input id="location-room" className="h-8 text-xs" value={draft.room} onChange={(event) => setDraft({ ...draft, room: event.target.value })} /></div></div></form><DialogFooter><Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit" size="sm" form="location-form">Save location</Button></DialogFooter></DialogContent></Dialog>
  </FacilityShell></SysAdminGate>;
}

const chartTooltipStyle = {
  backgroundColor: "var(--color-popover)",
  borderColor: "var(--color-border)",
  borderRadius: "0.75rem",
  padding: "8px 12px",
  fontSize: "12px",
  color: "var(--color-popover-foreground)",
  boxShadow: "0 10px 25px -5px rgb(15 23 42 / 0.12), 0 4px 10px -4px rgb(15 23 42 / 0.06)",
};

export function AnalyticsPage() {
  const { state } = useFacilityCare();
  const reports = state.reports;

  const categoryData = useMemo(
    () =>
      issueCategories
        .map((category) => ({
          name: category,
          reports: reports.filter((report) => report.category === category).length,
        }))
        .filter((row) => row.reports > 0)
        .sort((a, b) => b.reports - a.reports),
    [reports],
  );

  const buildingData = useMemo(() => {
    const total = reports.length || 1;
    return [...new Set(reports.map((report) => report.building))]
      .map((building) => {
        const count = reports.filter((report) => report.building === building).length;
        return {
          building,
          count,
          percent: Math.round((count / total) * 100),
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [reports]);

  const monthlyData = useMemo(() => {
    const timestamps = reports
      .map((r) => new Date(r.submittedAt).getTime())
      .filter((ms) => !Number.isNaN(ms));
    const anchor = timestamps.length ? new Date(Math.max(...timestamps)) : new Date();
    const formatter = new Intl.DateTimeFormat("en", { month: "short" });
    const buckets: { key: string; month: string; submitted: number; resolved: number }[] = [];

    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(anchor.getFullYear(), anchor.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      buckets.push({ key, month: formatter.format(d), submitted: 0, resolved: 0 });
    }

    const byKey = new Map(buckets.map((b) => [b.key, b]));
    for (const report of reports) {
      const sub = new Date(report.submittedAt);
      if (!Number.isNaN(sub.getTime())) {
        const k = `${sub.getFullYear()}-${String(sub.getMonth() + 1).padStart(2, "0")}`;
        const bucket = byKey.get(k);
        if (bucket) bucket.submitted += 1;
      }
      if (report.resolvedAt) {
        const res = new Date(report.resolvedAt);
        if (!Number.isNaN(res.getTime())) {
          const k = `${res.getFullYear()}-${String(res.getMonth() + 1).padStart(2, "0")}`;
          const bucket = byKey.get(k);
          if (bucket) bucket.resolved += 1;
        }
      }
    }
    return buckets;
  }, [reports]);

  const resolvedReports = reports.filter((report) => report.resolvedAt);
  const avgResolution = resolvedReports.length
    ? Math.round(
        (resolvedReports.reduce(
          (sum, report) =>
            sum +
            Math.max(
              0,
              new Date(report.resolvedAt ?? report.submittedAt).getTime() -
                new Date(report.submittedAt).getTime(),
            ),
          0,
        ) /
          resolvedReports.length /
          86400000) *
          10,
      ) / 10
    : 0;

  const slaEligible = reports.filter((report) => report.status !== "Rejected");
  const slaHealthy = slaEligible.filter((report) => {
    const status = getSlaInfo(report).status;
    return status === "On Track" || status === "Due Soon" || status === "Met";
  }).length;
  const slaCompliance = slaEligible.length ? Math.round((slaHealthy / slaEligible.length) * 100) : 100;

  const matchedReports = reports.filter((report) => report.assignmentMeta);
  const avgMatchScore = matchedReports.length
    ? Math.round(
        matchedReports.reduce((sum, report) => sum + (report.assignmentMeta?.score ?? 0), 0) /
          matchedReports.length,
      )
    : 0;

  const ratedReports = reports.filter((report) => report.feedback && report.feedback.rating > 0);
  const avgRating = ratedReports.length
    ? (
        ratedReports.reduce((sum, report) => sum + (report.feedback?.rating ?? 0), 0) /
        ratedReports.length
      ).toFixed(1)
    : "—";

  const performance = useMemo(() => {
    const rows = state.personnel.map((person) => {
      const assigned = reports.filter((report) => report.assignedPersonnelId === person.id);
      const completed = assigned.filter((report) => report.status === "Resolved").length;
      const active = assigned.filter(
        (report) => report.status !== "Resolved" && report.status !== "Rejected",
      ).length;
      return {
        id: person.id,
        name: person.name,
        specialization: person.specialization,
        completed,
        active,
        total: assigned.length,
      };
    });
    const maxTotal = Math.max(1, ...rows.map((r) => r.total));
    return rows
      .sort((a, b) => b.completed - a.completed || b.total - a.total)
      .map((r) => ({
        ...r,
        barPercent: Math.round((r.total / maxTotal) * 100),
        completedPercent: Math.round((r.completed / maxTotal) * 100),
        activePercent: Math.round((r.active / maxTotal) * 100),
      }));
  }, [state.personnel, reports]);

  const exportCsv = () => {
    const headers = [
      "Report ID",
      "Title",
      "Category",
      "Building",
      "Location",
      "Priority",
      "Status",
      "SLA Status",
      "Match Score",
      "Reported By",
      "Assigned Personnel",
      "Date Reported",
      "Resolution",
    ];
    const rows = reports.map((report) => [
      report.id,
      report.title,
      report.category,
      report.building,
      report.location,
      report.priority,
      report.status,
      getSlaInfo(report).label,
      report.assignmentMeta ? `${report.assignmentMeta.score}%` : "",
      report.reportedBy,
      state.personnel.find((person) => person.id === report.assignedPersonnelId)?.name ?? "",
      report.submittedAt,
      report.resolution,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "smartfacility-analytics-reports.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("CSV report downloaded");
  };

  return (
    <AdminGate title="Reports and analytics">
      <FacilityShell>
        <PageHeader
          eyebrow="Performance & matching metrics"
          title="Reports & analytics"
          description="Category distribution, SLA compliance, matching effectiveness, resolution times, and team activity."
          action={
            <Button size="sm" onClick={exportCsv}>
              <ArrowDownToLine /> Export CSV
            </Button>
          }
        />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
          <MetricCard label="Total reports" value={reports.length} icon={Building2} />
          <MetricCard
            label="Resolved"
            value={reports.filter((report) => report.status === "Resolved").length}
            icon={Check}
            tone="green"
          />
          <MetricCard
            label="Open issues"
            value={reports.filter((report) => report.status !== "Resolved" && report.status !== "Rejected").length}
            icon={Wrench}
            tone="amber"
          />
          <MetricCard label="Avg. resolution" value={`${avgResolution} days`} icon={Clock3} tone="blue" />
          <MetricCard
            label="SLA compliance"
            value={`${slaCompliance}%`}
            detail={`${slaHealthy} of ${slaEligible.length} within SLA`}
            icon={ShieldCheck}
            tone="green"
          />
          <MetricCard
            label="Avg. match score"
            value={matchedReports.length ? `${avgMatchScore}%` : "—"}
            detail={`Rating: ${avgRating}/5`}
            icon={Sparkles}
            tone="violet"
          />
        </div>

        <div className="mt-4 grid gap-3.5 xl:grid-cols-2">
          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <SectionHeading
              title="Reports by category"
              detail="Active breakdown by facility issue type"
              action={
                categoryData[0] ? (
                  <span className="rounded-full border border-border bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                    Top: {categoryData[0].name}
                  </span>
                ) : undefined
              }
            />
            {categoryData.length ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} margin={{ left: -18, right: 10, top: 8, bottom: 10 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.65} />
                    <XAxis
                      dataKey="name"
                      tickLine={false}
                      axisLine={false}
                      interval={0}
                      angle={-26}
                      textAnchor="end"
                      height={62}
                      tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                    />
                    <Tooltip contentStyle={chartTooltipStyle} cursor={{ fill: "var(--color-muted)", opacity: 0.25 }} />
                    <Bar
                      dataKey="reports"
                      name="Reports"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={34}
                      background={{ fill: "var(--color-muted)", radius: 6, opacity: 0.45 }}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="No category data" detail="Submitted reports will populate this chart." />
            )}
          </Card>

          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <SectionHeading
              title="Monthly report trends"
              detail="Submitted vs. resolved requests · last 6 months"
              action={
                <div className="flex items-center gap-3 text-[11px] font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: chartColors[0] }} />
                    Submitted
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: chartColors[1] }} />
                    Resolved
                  </span>
                </div>
              }
            />
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyData} margin={{ left: -18, right: 12, top: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="submittedAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartColors[0]} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={chartColors[0]} stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="resolvedAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartColors[1]} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={chartColors[1]} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--color-border)" strokeOpacity={0.65} />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  />
                  <Tooltip contentStyle={chartTooltipStyle} />
                  <Area
                    type="monotone"
                    dataKey="submitted"
                    name="Submitted"
                    stroke={chartColors[0]}
                    strokeWidth={2.5}
                    fill="url(#submittedAreaGrad)"
                    dot={{ r: 3, strokeWidth: 2, fill: "var(--color-card)" }}
                    activeDot={{ r: 5, strokeWidth: 0 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="resolved"
                    name="Resolved"
                    stroke={chartColors[1]}
                    strokeWidth={2.5}
                    fill="url(#resolvedAreaGrad)"
                    dot={{ r: 3, strokeWidth: 2, fill: "var(--color-card)" }}
                    activeDot={{ r: 5, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <div className="mt-3.5 grid gap-3.5 xl:grid-cols-2">
          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <SectionHeading title="Reports by building" detail="Campus location distribution" />
            {buildingData.length ? (
              <div className="grid items-center gap-4 sm:grid-cols-[190px_1fr]">
                <div className="relative h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={buildingData}
                        nameKey="building"
                        dataKey="count"
                        innerRadius={56}
                        outerRadius={80}
                        paddingAngle={3}
                        cornerRadius={5}
                        stroke="none"
                      >
                        {buildingData.map((entry, index) => (
                          <Cell key={entry.building} fill={chartColors[index % chartColors.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={chartTooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xl font-bold tabular-nums text-foreground">{reports.length}</span>
                    <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Total
                    </span>
                  </div>
                </div>
                <div className="space-y-2.5">
                  {buildingData.map((entry, index) => (
                    <div key={entry.building} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: chartColors[index % chartColors.length] }}
                          />
                          <span className="truncate font-medium text-foreground">{entry.building}</span>
                        </div>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          <strong className="font-semibold text-foreground">{entry.count}</strong> ({entry.percent}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/70">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${entry.percent}%`,
                            backgroundColor: chartColors[index % chartColors.length],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState title="No building data" detail="Reports will populate this chart." />
            )}
          </Card>

          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <SectionHeading
              title="Personnel performance"
              detail="Resolved vs. active workload by technician"
              action={
                <div className="flex items-center gap-3 text-[11px] font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: chartColors[1] }} />
                    Resolved
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: chartColors[0] }} />
                    Active
                  </span>
                </div>
              }
            />
            <div className="space-y-2.5">
              {performance.map((person) => (
                <div key={person.id} className="flex items-center gap-3 text-xs">
                  <PersonAvatar name={person.name} size="small" />
                  <div className="w-32 shrink-0">
                    <p className="truncate font-medium text-foreground">{person.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{person.specialization}</p>
                  </div>
                  <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-muted/70">
                    {person.completedPercent > 0 && (
                      <div
                        className="h-full transition-all"
                        style={{ width: `${person.completedPercent}%`, backgroundColor: chartColors[1] }}
                      />
                    )}
                    {person.activePercent > 0 && (
                      <div
                        className="h-full transition-all"
                        style={{ width: `${person.activePercent}%`, backgroundColor: chartColors[0] }}
                      />
                    )}
                  </div>
                  <span className="w-24 shrink-0 text-right tabular-nums text-muted-foreground">
                    <strong className="font-semibold text-foreground">{person.completed}</strong> done · {person.active} act
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </FacilityShell>
    </AdminGate>
  );
}

interface UserDraft { id: string; username: string; password: string; name: string; email: string; role: Role; active: boolean; personnelId: string | null; avatarUrl: string | null; }

const accountRoles: Role[] = ["sys_admin", "admin", "maintenance", "student", "staff"];
const roleRank: Record<Role, number> = { sys_admin: 0, admin: 1, maintenance: 2, staff: 3, student: 4, reporter: 5 };

const emptyUserDraft: UserDraft = { id: "", username: "", password: "", name: "", email: "", role: "student", active: true, personnelId: null, avatarUrl: null };

export function UsersPage() {
  const { state, saveUser, deleteUser } = useFacilityCare();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<UserDraft>(emptyUserDraft);
  const [deletingUser, setDeletingUser] = useState<DemoUser | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openDeleteDialog = (user: DemoUser) => {
    setDeletingUser(user);
    setDeleteConfirmText("");
  };

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.users.filter((user) => {
      const roleMatch = roleFilter === "all" || user.role === roleFilter;
      const textMatch =
        !needle ||
        user.name.toLowerCase().includes(needle) ||
        user.email.toLowerCase().includes(needle) ||
        user.id.toLowerCase().includes(needle) ||
        (user.username ?? "").toLowerCase().includes(needle) ||
        (state.personnel.find((member) => member.id === user.personnelId)?.name.toLowerCase().includes(needle) ?? false);
      return roleMatch && textMatch;
    }).sort((left, right) => roleRank[left.role] - roleRank[right.role] || left.name.localeCompare(right.name));
  }, [state.users, state.personnel, query, roleFilter]);

  const processAvatar = async (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Only image files are supported."); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error("Image must be smaller than 2 MB."); return; }
    const reader = new FileReader();
    reader.onload = () => setDraft((prev) => ({ ...prev, avatarUrl: reader.result as string }));
    reader.readAsDataURL(file);
  };

  const openEdit = (user: DemoUser) => {
    setDraft({
      id: user.id,
      username: user.username ?? user.email.split("@")[0] ?? "",
      password: "",
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      personnelId: user.personnelId,
      avatarUrl: user.avatarUrl ?? null,
    });
    setDialogOpen(true);
  };
  const openNew = () => { setDraft(emptyUserDraft); setDialogOpen(true); };
  const linkedPersonnelIds = useMemo(() => {
    const ids = new Set<string>();
    for (const user of state.users) {
      if (user.id !== draft.id && user.personnelId) ids.add(user.personnelId);
    }
    return ids;
  }, [state.users, draft.id]);
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const existing = state.users.find((user) => user.id === draft.id);
    const password = draft.password.trim() || existing?.password || "";
    const normalizedUsername = draft.username.trim().toLowerCase();
    const email = draft.email.trim() || `${normalizedUsername || "user"}@fs.ph`;
    const saved = saveUser({
      id: draft.id || nextUserId(state.users),
      username: draft.username.trim(),
      password,
      name: draft.name.trim(),
      email,
      role: draft.role,
      active: draft.active,
      personnelId: draft.role === "maintenance" ? draft.personnelId : null,
      avatarUrl: draft.avatarUrl,
    });
    if (saved) setDialogOpen(false);
  };
  return <SysAdminGate title="User management"><FacilityShell>
    <PageHeader eyebrow="Campus account directory" title="User Accounts" description="Manage student, faculty staff, administrator, and maintenance technician user accounts and login credentials." action={<Button size="sm" onClick={openNew}><Plus /> Add user account</Button>} />
    <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      <Input
        className="h-9 sm:max-w-xs"
        placeholder="Search name, username, or ID..."
        aria-label="Search user accounts"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="flex items-center gap-3">
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="h-9 w-48 text-xs" aria-label="Filter by role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="sys_admin">System Administrator</SelectItem>
            <SelectItem value="admin">Facility Administrator</SelectItem>
            <SelectItem value="maintenance">Maintenance Personnel</SelectItem>
            <SelectItem value="student">Student</SelectItem>
            <SelectItem value="staff">Faculty / Staff</SelectItem>
            {state.users.some((user) => user.role === "reporter") && <SelectItem value="reporter">Reporter</SelectItem>}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground whitespace-nowrap">{filteredUsers.length} of {state.users.length} accounts</p>
      </div>
    </div>
    <Card className="overflow-hidden rounded-2xl border-border/85 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {filteredUsers.length === 0 ? (
        <div className="p-5">
          <EmptyState title="No accounts found" detail="Adjust your search query or role filter." />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3.5 py-2.5 font-medium">Account</th>
                <th className="px-3.5 py-2.5 font-medium">Username</th>
                <th className="px-3.5 py-2.5 font-medium">Role</th>
                <th className="px-3.5 py-2.5 font-medium">Linked personnel</th>
                <th className="px-3.5 py-2.5 font-medium">Status</th>
                <th className="px-3.5 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredUsers.map((user) => {
                const person = state.personnel.find((member) => member.id === user.personnelId);
                return (
                  <tr key={user.id} className="transition-colors hover:bg-muted/30">
                    <td className="px-3.5 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarImage
                            src={user.avatarUrl || defaultAvatarUrl(user.username ?? user.name)}
                            alt={user.name}
                            className="object-cover"
                          />
                          <AvatarFallback className="bg-secondary text-[11px] font-semibold text-secondary-foreground">{initials(user.name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
                          <p className="truncate font-mono text-[11px] text-muted-foreground">{user.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-xs text-foreground">{user.username ?? user.email.split("@")[0]}</td>
                    <td className="px-3.5 py-2.5 text-muted-foreground">{roleDisplayLabel(user.role)}</td>
                    <td className="px-3.5 py-2.5 text-muted-foreground">{person?.name ?? "—"}</td>
                    <td className="px-3.5 py-2.5">
                      <span className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] font-medium ${user.active ? "bg-status-resolved text-status-resolved-foreground" : "bg-destructive/15 text-destructive"}`}>
                        {user.active ? "Active" : "Restricted"}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button variant="outline" size="sm" className="h-7 px-2.5 text-xs" onClick={() => openEdit(user)}>
                          <Edit3 className="h-3.5 w-3.5" /> Manage
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          disabled={user.id === state.currentUserId}
                          aria-label={`Delete ${user.name}`}
                          title={user.id === state.currentUserId ? "You cannot delete your own signed-in account" : "Delete account"}
                          onClick={() => openDeleteDialog(user)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogContent className="gap-3 p-4 sm:max-w-[520px]">
        <DialogHeader className="space-y-0.5">
          <DialogTitle className="text-base">{draft.id ? "Manage user account" : "Add user account"}</DialogTitle>
          <DialogDescription className="text-xs">Configure credentials, role permissions, and profile photo.</DialogDescription>
        </DialogHeader>
        <form id="user-form" className="space-y-2.5" onSubmit={save}>
          <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-2.5">
            <div className="relative shrink-0">
              <Avatar className="h-11 w-11 ring-2 ring-border">
                <AvatarImage
                  src={draft.avatarUrl || defaultAvatarUrl(draft.username || draft.name || "New User")}
                  alt={draft.name || "User"}
                  className="object-cover"
                />
                <AvatarFallback className="bg-secondary text-sm font-semibold text-secondary-foreground">{initials(draft.name || "U")}</AvatarFallback>
              </Avatar>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border border-background bg-primary text-primary-foreground shadow-xs"
              >
                <Camera className="h-2.5 w-2.5" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">{draft.name.trim() || "New user account"}</p>
              <p className="text-[11px] text-muted-foreground">JPEG, PNG, WebP · max 2 MB</p>
            </div>
            <div className="flex shrink-0 items-center">
              <Button type="button" variant="outline" size="sm" className="h-7 px-2.5 text-xs" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-3 w-3" /> Upload
              </Button>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) processAvatar(f); e.target.value = ""; }} aria-label="Upload profile photo" />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="user-name" className="text-xs">Full name</Label>
              <Input id="user-name" className="h-8 text-xs" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="user-username" className="text-xs">Username</Label>
              <Input id="user-username" className="h-8 font-mono text-xs" value={draft.username} onChange={(event) => setDraft({ ...draft, username: event.target.value })} placeholder="e.g. juan.delacruz" required autoComplete="off" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="user-password" className="text-xs">Password</Label>
              <Input id="user-password" type="password" className="h-8 text-xs" value={draft.password} onChange={(event) => setDraft({ ...draft, password: event.target.value })} placeholder={draft.id ? "Leave blank to keep current password" : "Account password"} autoComplete="new-password" required={!draft.id} minLength={draft.id ? undefined : 4} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Role</Label>
              <Select value={draft.role} onValueChange={(value) => setDraft({ ...draft, role: value as Role, personnelId: value === "maintenance" ? draft.personnelId : null })}>
                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(draft.role === "reporter" ? [...accountRoles, "reporter" as Role] : accountRoles).map((role) => (
                    <SelectItem key={role} value={role}>{roleDisplayLabel(role)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {draft.role === "maintenance" && (
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Linked personnel</Label>
                <Select value={draft.personnelId ?? "none"} onValueChange={(value) => {
                  const personnelId = value === "none" ? null : value;
                  const person = state.personnel.find((member) => member.id === personnelId);
                  setDraft((current) => ({
                    ...current,
                    personnelId,
                    name: current.name.trim() || person?.name || "",
                    email: current.email.trim() || person?.email || "",
                    username: current.username.trim() || person?.email.split("@")[0] || "",
                  }));
                }}>
                  <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Auto-create technician profile on save" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Auto-create technician profile on save</SelectItem>
                    {state.personnel.filter((person) => person.id === draft.personnelId || !linkedPersonnelIds.has(person.id)).map((person) => (
                      <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
            <div>
              <p className="text-xs font-medium text-foreground">Account active</p>
              <p className="text-[11px] text-muted-foreground">Inactive accounts cannot sign in.</p>
            </div>
            <Switch checked={draft.active} onCheckedChange={(checked) => setDraft({ ...draft, active: checked })} />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button type="submit" size="sm" form="user-form">Save account</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog
      open={Boolean(deletingUser)}
      onOpenChange={(open) => {
        if (!open) {
          setDeletingUser(null);
          setDeleteConfirmText("");
        }
      }}
    >
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>Delete user account?</DialogTitle>
          <DialogDescription>
            This permanently deletes <strong className="text-foreground">{deletingUser?.name}</strong> (
            <span className="font-mono">{deletingUser?.username ?? deletingUser?.email}</span>). This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="delete-user-confirm" className="text-xs">
            Type <span className="font-mono font-semibold text-destructive">CONFIRM</span> to proceed
          </Label>
          <Input
            id="delete-user-confirm"
            className="h-8 font-mono text-xs"
            value={deleteConfirmText}
            onChange={(event) => setDeleteConfirmText(event.target.value)}
            placeholder="CONFIRM"
            autoComplete="off"
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setDeletingUser(null);
              setDeleteConfirmText("");
            }}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={deleteConfirmText.trim() !== "CONFIRM"}
            onClick={() => {
              if (!deletingUser) return;
              const ok = deleteUser(deletingUser.id);
              if (ok) {
                setDeletingUser(null);
                setDeleteConfirmText("");
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete account
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </FacilityShell></SysAdminGate>;
}

export function SettingsPage() {
  const { state, updateSettings } = useFacilityCare();
  const [schoolName, setSchoolName] = useState(state.settings.schoolName);
  const [campus, setCampus] = useState(state.settings.campus);
  const [newCategory, setNewCategory] = useState("");

  const customCategories = state.settings.customCategories ?? [];
  const allCategories = useMemo(
    () => [...new Set([...issueCategories, ...customCategories])],
    [customCategories],
  );

  const saveSchool = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!schoolName.trim()) {
      toast.error("School name is required.");
      return;
    }
    updateSettings({ schoolName: schoolName.trim(), campus: campus.trim() || "Main campus" });
    toast.success("School profile saved");
  };

  const addCategory = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = newCategory.trim();
    if (trimmed.length < 2) {
      toast.error("Category name must be at least 2 characters.");
      return;
    }
    if (allCategories.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      toast.error("That issue category already exists.");
      return;
    }
    updateSettings({
      customCategories: [...customCategories, trimmed],
      enabledCategories: [...state.settings.enabledCategories, trimmed],
    });
    setNewCategory("");
    toast.success(`Added category "${trimmed}"`);
  };

  const removeCustomCategory = (category: string) => {
    const nextEnabled = state.settings.enabledCategories.filter((item) => item !== category);
    if (nextEnabled.length === 0) {
      toast.error("At least one category must remain enabled.");
      return;
    }
    updateSettings({
      customCategories: customCategories.filter((item) => item !== category),
      enabledCategories: nextEnabled,
    });
    toast.success(`Removed category "${category}"`);
  };

  return (
    <SysAdminGate title="Settings">
      <FacilityShell>
        <PageHeader
          eyebrow="Workspace configuration"
          title="Settings"
          description="Manage the school profile, issue categories, and in-app alert preferences."
        />
        <div className="grid gap-5 xl:grid-cols-2">
          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <SectionHeading title="School information" detail="Shown to users across the workspace" />
            <div className="mb-4 flex items-center gap-3 rounded-md border border-border bg-muted/30 p-3">
              <img src="/header.png" alt="SmartFacility Header" className="h-12 w-auto object-contain" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">Official System Brand</p>
                <p className="text-[11px] text-muted-foreground">Header and Favicon assets loaded from institutional directory</p>
              </div>
            </div>
            <form className="space-y-3" onSubmit={saveSchool}>
              <div className="space-y-1">
                <Label htmlFor="school-name" className="text-xs">School name</Label>
                <Input id="school-name" className="h-8 text-xs" value={schoolName} onChange={(event) => setSchoolName(event.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="school-campus" className="text-xs">Campus</Label>
                <Input id="school-campus" className="h-8 text-xs" value={campus} onChange={(event) => setCampus(event.target.value)} />
              </div>
              <Button type="submit" size="sm"><Check /> Save school information</Button>
            </form>
          </Card>

          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <SectionHeading title="Notification preferences" detail="Configure in-app alert triggers" />
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Urgent issue alerts</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Highlight newly submitted urgent reports in the in-app notification center.
                  </p>
                </div>
                <Switch
                  checked={state.settings.urgentAlerts}
                  onCheckedChange={(checked) => updateSettings({ urgentAlerts: checked })}
                  aria-label="Urgent issue alerts"
                />
              </div>
            </div>
          </Card>

          <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-2">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <SectionHeading
                title="Issue categories"
                detail="Create custom categories or toggle which categories appear in new issue reports"
              />
              <form className="flex w-full gap-2 sm:w-auto" onSubmit={addCategory}>
                <Input
                  className="h-8 text-xs sm:w-56"
                  placeholder="New category name..."
                  aria-label="New issue category name"
                  value={newCategory}
                  onChange={(event) => setNewCategory(event.target.value)}
                />
                <Button type="submit" size="sm" className="h-8 shrink-0 text-xs">
                  <Plus className="h-3.5 w-3.5" /> Add category
                </Button>
              </form>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {allCategories.map((category) => {
                const enabled = state.settings.enabledCategories.includes(category);
                const isCustom = customCategories.includes(category);
                return (
                  <div
                    key={category}
                    className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2.5 text-xs text-foreground"
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={(event) => {
                          if (!event.target.checked && state.settings.enabledCategories.length <= 1) {
                            toast.error("At least one category must remain enabled.");
                            return;
                          }
                          const next = event.target.checked
                            ? [...state.settings.enabledCategories, category]
                            : state.settings.enabledCategories.filter((item) => item !== category);
                          updateSettings({ enabledCategories: next });
                        }}
                        className="h-4 w-4 shrink-0 accent-primary"
                      />
                      <span className="truncate font-medium">{category}</span>
                      {isCustom && (
                        <span className="shrink-0 rounded-sm bg-secondary px-1.5 py-0.5 text-[10px] text-secondary-foreground">
                          Custom
                        </span>
                      )}
                    </label>
                    {isCustom && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 shrink-0 text-destructive hover:text-destructive"
                        aria-label={`Remove ${category}`}
                        onClick={() => removeCustomCategory(category)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              At least one category must remain enabled for issue submissions.
            </p>
          </Card>
        </div>
      </FacilityShell>
    </SysAdminGate>
  );
}

export function SystemLogsPage() {
  const { state } = useFacilityCare();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");

  const filteredLogs = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.systemLogs.filter((entry) => {
      const categoryMatch = category === "all" || entry.category === category;
      const textMatch =
        !needle ||
        entry.actor.toLowerCase().includes(needle) ||
        entry.action.toLowerCase().includes(needle) ||
        entry.target.toLowerCase().includes(needle) ||
        entry.details.toLowerCase().includes(needle);
      return categoryMatch && textMatch;
    });
  }, [state.systemLogs, query, category]);

  const exportLogsCsv = () => {
    const headers = ["Log ID", "Timestamp", "Category", "Actor", "Role", "Action", "Target", "Details"];
    const rows = filteredLogs.map((entry) => [
      entry.id,
      entry.at,
      entry.category,
      entry.actor,
      roleDisplayLabel(entry.actorRole),
      entry.action,
      entry.target,
      entry.details,
    ]);
    const csv = [headers, ...rows].map((row) => row.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "smartfacility-audit-logs.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Audit logs CSV exported");
  };

  return (
    <SysAdminGate title="System audit logs">
      <FacilityShell>
        <PageHeader
          eyebrow="System audit trail"
          title="System Logs"
          description="Chronological audit log of authentication, issue submissions, personnel matching, status changes, and configuration updates."
          action={<Button size="sm" onClick={exportLogsCsv}><ArrowDownToLine /> Export CSV</Button>}
        />
        <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <Input
            className="h-9 sm:max-w-xs"
            placeholder="Search actor, action, target, or details"
            aria-label="Search system logs"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="flex items-center gap-3">
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="h-9 w-44 text-xs" aria-label="Filter log category">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                <SelectItem value="Auth">Authentication</SelectItem>
                <SelectItem value="Report">Reports & Feedback</SelectItem>
                <SelectItem value="Assignment">Assignments</SelectItem>
                <SelectItem value="Status">Status Updates</SelectItem>
                <SelectItem value="System">System & Config</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground whitespace-nowrap">{filteredLogs.length} entries</p>
          </div>
        </div>
        <Card className="overflow-hidden rounded-2xl border-border/85 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          {filteredLogs.length === 0 ? (
            <div className="p-5">
              <EmptyState title="No log entries found" detail="Adjust your search query or category filter." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-3.5 py-2.5 font-medium">Timestamp</th>
                    <th className="px-3.5 py-2.5 font-medium">Category</th>
                    <th className="px-3.5 py-2.5 font-medium">Actor</th>
                    <th className="px-3.5 py-2.5 font-medium">Action</th>
                    <th className="px-3.5 py-2.5 font-medium">Target</th>
                    <th className="px-3.5 py-2.5 font-medium">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredLogs.map((entry) => (
                    <tr key={entry.id} className="transition-colors hover:bg-muted/30">
                      <td className="whitespace-nowrap px-3.5 py-2.5 text-muted-foreground">{formatDate(entry.at, true)}</td>
                      <td className="px-3.5 py-2.5">
                        <span className="rounded-sm bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                          {entry.category}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <p className="font-medium text-foreground">{entry.actor}</p>
                        <p className="text-[11px] text-muted-foreground">{roleDisplayLabel(entry.actorRole)}</p>
                      </td>
                      <td className="px-3.5 py-2.5 font-medium text-foreground">{entry.action}</td>
                      <td className="px-3.5 py-2.5 font-mono text-muted-foreground">{entry.target}</td>
                      <td className="px-3.5 py-2.5 text-muted-foreground">{entry.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </FacilityShell>
    </SysAdminGate>
  );
}

export function NotificationsPage() {
  const { state, markNotificationRead, markAllNotificationsRead } = useFacilityCare();
  const unread = state.notifications.filter((item) => !item.read).length;
  const iconFor = (kind: string) =>
    kind === "New report" ? Building2 : kind === "Assignment" ? Users : kind === "Progress" ? Wrench : kind === "Resolved" ? Check : Bell;

  return (
    <FacilityShell>
      <PageHeader
        title="Notifications"
        description="Recent report, assignment, and work status updates."
        action={
          unread > 0 ? (
            <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read ({unread})
            </Button>
          ) : undefined
        }
      />
      {state.notifications.length === 0 ? (
        <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <EmptyState title="You’re all caught up" detail="New report and assignment updates will appear here." />
        </Card>
      ) : (
        <Card className="overflow-hidden rounded-2xl border-border/85 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="divide-y divide-border">
            {state.notifications.map((item) => {
              const Icon = iconFor(item.kind);
              return (
                <div
                  key={item.id}
                  className={`flex flex-col gap-2 px-4 py-2.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    item.read ? "hover:bg-muted/30" : "bg-primary/[0.03] hover:bg-primary/[0.05]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${
                        item.read ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {!item.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                        <p className="truncate text-xs font-semibold text-foreground sm:text-sm">{item.title}</p>
                        <span className="text-[11px] text-muted-foreground">· {formatDate(item.at, true)}</span>
                      </div>
                      <p className="truncate text-xs text-muted-foreground">{item.description}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 pl-11 sm:pl-0">
                    {item.reportId && (
                      <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                        <Link to="/issues/$issueId" params={{ issueId: item.reportId }}>
                          Open <ArrowRight className="h-3 w-3" />
                        </Link>
                      </Button>
                    )}
                    {!item.read && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                        onClick={() => markNotificationRead(item.id)}
                      >
                        Mark read
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </FacilityShell>
  );
}