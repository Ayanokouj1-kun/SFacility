import { useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Check,
  CheckCheck,
  Clock3,
  Edit3,
  MapPin,
  MoreHorizontal,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { FacilityShell } from "@/components/facility-shell";
import { EmptyState, MetricCard, PageHeader, PersonAvatar, PriorityBadge, SectionHeading, StatusBadge } from "@/components/facility-ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, formatDate, initials, issueCategories, type Availability, type DemoUser, type FacilityState, type Personnel, type Role, type SchoolLocation } from "@/lib/facilitycare";
import { toast } from "sonner";

const chartColors = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];
const inputClass = "h-9";

function AdminGate({ children, title }: { children: React.ReactNode; title: string }) {
  const { state } = useFacilityCare();
  if (state.role === "admin") return children;
  return <FacilityShell><PageHeader title={title} description="This workspace is available to administrators." /><EmptyState title="Administrator access required" detail="Switch to the administrator demo account to manage this area." action={<Button asChild><Link to="/">Return to dashboard</Link></Button>} /></FacilityShell>;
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
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<PersonnelDraft>(emptyPersonnelDraft);
  const isAdmin = state.role === "admin";
  const filtered = state.personnel.filter((person) => `${person.name} ${person.specialization} ${person.skills.join(" ")}`.toLowerCase().includes(query.toLowerCase()));
  const activeTasks = (personId: string) => state.reports.filter((report) => report.assignedPersonnelId === personId && report.status !== "Resolved" && report.status !== "Rejected").length;
  const openCreate = () => { setDraft(emptyPersonnelDraft); setDialogOpen(true); };
  const openEdit = (person: Personnel) => { setDraft(personnelToDraft(person)); setDialogOpen(true); };
  const saveDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.name.trim() || !draft.specialization.trim() || !draft.email.trim()) { toast.error("Name, specialization, and email are required."); return; }
    const nextId = draft.id || `PER-${String(state.personnel.length + 1).padStart(3, "0")}`;
    savePersonnel({
      ...draft,
      id: nextId,
      employeeId: draft.employeeId.trim() || `FC-EMP-${String(1200 + state.personnel.length).padStart(4, "0")}`,
      name: draft.name.trim(),
      specialization: draft.specialization.trim(),
      skills: draft.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      baseLocation: draft.baseLocation.trim() || "Main campus",
      capacity: Math.max(1, Number(draft.capacity) || 5),
    });
    setDialogOpen(false);
  };
  return <AdminGate title="Maintenance personnel"><FacilityShell>
    <PageHeader eyebrow="Campus maintenance team" title="Personnel" description="Review team skills, availability, and active workload." action={<Button onClick={openCreate}><Plus /> Add personnel</Button>} />
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><Input className="sm:max-w-sm" placeholder="Search name, specialty, or skill" aria-label="Search personnel" value={query} onChange={(event) => setQuery(event.target.value)} /><p className="text-sm text-muted-foreground">{state.personnel.length} team members</p></div>
    {filtered.length === 0 ? <Card className="rounded-lg border-border p-5 shadow-none"><EmptyState title="No personnel found" detail="Try another search or add a team member." action={<Button onClick={openCreate}><Plus /> Add personnel</Button>} /></Card> : <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{filtered.map((person) => {
      const workload = activeTasks(person.id);
      return <Card key={person.id} className="rounded-lg border-border p-5 shadow-none">
        <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><PersonAvatar name={person.name} /><div className="min-w-0"><h2 className="truncate font-semibold text-foreground">{person.name}</h2><p className="mt-0.5 truncate text-xs text-muted-foreground">{person.employeeId} · {person.specialization}</p></div></div><Button variant="ghost" size="icon" aria-label={`Edit ${person.name}`} onClick={() => openEdit(person)}><Edit3 /></Button></div>
        <div className="mt-4 flex flex-wrap gap-1.5">{person.skills.map((skill) => <span key={skill} className="rounded-sm bg-muted px-2 py-1 text-[11px] text-muted-foreground">{skill}</span>)}</div>
        <div className="mt-4 grid grid-cols-2 gap-3 border-y border-border py-3"><div><p className="text-xs text-muted-foreground">Active workload</p><p className="mt-1 text-sm font-semibold text-foreground">{workload} / {person.capacity} tasks</p></div><div><p className="text-xs text-muted-foreground">Availability</p>{isAdmin ? <Select value={person.availability} onValueChange={(value) => updateAvailability(person.id, value as Availability)}><SelectTrigger className="mt-1 h-8 w-full text-xs"><SelectValue /></SelectTrigger><SelectContent>{["Available", "Busy", "Unavailable"].map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent></Select> : <p className="mt-1 text-sm font-medium text-foreground">{person.availability}</p>}</div></div>
        <div className="mt-3 space-y-1 text-xs text-muted-foreground"><p>{person.email}</p><p>{person.phone}</p><p className="flex items-center gap-1"><MapPin className="h-3 w-3" />{person.baseLocation}</p></div>
        <div className="mt-4 flex gap-2"><Button asChild variant="outline" className="flex-1" size="sm"><Link to="/personnel/$personId" params={{ personId: person.id }}>View profile <ArrowRight /></Link></Button><Button asChild variant="ghost" size="sm"><Link to="/tasks">Assigned tasks</Link></Button></div>
      </Card>;
    })}</div>}
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{draft.id ? "Edit personnel" : "Add personnel"}</DialogTitle><DialogDescription>Maintain the skills and contact information used by the matching demonstration.</DialogDescription></DialogHeader>
      <form id="personnel-form" className="space-y-3" onSubmit={saveDraft}>
        <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1.5"><Label htmlFor="person-name">Name</Label><Input id="person-name" className={inputClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="person-speciality">Specialization</Label><Input id="person-speciality" className={inputClass} value={draft.specialization} onChange={(event) => setDraft({ ...draft, specialization: event.target.value })} placeholder="e.g. Electrician" /></div><div className="space-y-1.5"><Label htmlFor="person-employee">Employee ID</Label><Input id="person-employee" className={inputClass} value={draft.employeeId} onChange={(event) => setDraft({ ...draft, employeeId: event.target.value })} placeholder="Generated if blank" /></div><div className="space-y-1.5"><Label htmlFor="person-email">Email</Label><Input id="person-email" type="email" className={inputClass} value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="person-phone">Phone</Label><Input id="person-phone" className={inputClass} value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="person-location">Base location</Label><Input id="person-location" className={inputClass} value={draft.baseLocation} onChange={(event) => setDraft({ ...draft, baseLocation: event.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="person-skills">Skills (comma separated)</Label><Input id="person-skills" className={inputClass} value={draft.skills} onChange={(event) => setDraft({ ...draft, skills: event.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="person-capacity">Task capacity</Label><Input id="person-capacity" type="number" min="1" max="20" className={inputClass} value={draft.capacity} onChange={(event) => setDraft({ ...draft, capacity: event.target.value })} /></div></div>
        <div className="space-y-1.5"><Label>Availability</Label><Select value={draft.availability} onValueChange={(value) => setDraft({ ...draft, availability: value as Availability })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["Available", "Busy", "Unavailable"].map((status) => <SelectItem key={status} value={status}>{status}</SelectItem>)}</SelectContent></Select></div>
      </form><DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit" form="personnel-form">Save personnel</Button></DialogFooter>
    </DialogContent></Dialog>
  </FacilityShell></AdminGate>;
}

export function PersonnelProfilePage({ personId }: { personId: string }) {
  const { state } = useFacilityCare();
  const person = state.personnel.find((item) => item.id === personId);
  if (!person) return <FacilityShell><PageHeader title="Personnel profile" /><EmptyState title="Person not found" detail="This team member is no longer in the demonstration records." action={<Button asChild variant="outline"><Link to="/personnel"><ArrowLeft /> Back to personnel</Link></Button>} /></FacilityShell>;
  const reports = state.reports.filter((report) => report.assignedPersonnelId === person.id);
  const active = reports.filter((report) => report.status !== "Resolved" && report.status !== "Rejected");
  const completed = reports.filter((report) => report.status === "Resolved");
  return <FacilityShell>
    <div className="mb-5"><Button asChild variant="ghost" size="sm"><Link to="/personnel"><ArrowLeft /> Back to personnel</Link></Button></div>
    <PageHeader eyebrow={person.employeeId} title={person.name} description={`${person.specialization} · ${person.baseLocation}`} action={<span className={`rounded-md px-3 py-2 text-xs font-medium ${person.availability === "Available" ? "bg-status-resolved text-status-resolved-foreground" : person.availability === "Busy" ? "bg-status-pending text-status-pending-foreground" : "bg-muted text-muted-foreground"}`}>{person.availability}</span>} />
    <div className="grid gap-4 sm:grid-cols-3"><MetricCard label="Active tasks" value={active.length} icon={Wrench} tone="violet" /><MetricCard label="Completed tasks" value={completed.length} icon={Check} tone="green" /><MetricCard label="Current workload" value={`${active.length} / ${person.capacity}`} icon={Clock3} /></div>
    <div className="mt-6 grid gap-5 xl:grid-cols-[0.8fr_1.4fr]">
      <Card className="rounded-lg border-border p-5 shadow-none"><div className="flex items-center gap-3"><PersonAvatar name={person.name} /><div><p className="font-semibold text-foreground">{person.name}</p><p className="text-xs text-muted-foreground">{person.specialization}</p></div></div><div className="mt-5 space-y-3 border-t border-border pt-4 text-sm"><p><span className="text-muted-foreground">Email</span><br /><a className="font-medium text-primary" href={`mailto:${person.email}`}>{person.email}</a></p><p><span className="text-muted-foreground">Phone</span><br /><a className="font-medium text-primary" href={`tel:${person.phone.replaceAll(" ", "")}`}>{person.phone}</a></p><p><span className="text-muted-foreground">Base location</span><br /><span className="font-medium text-foreground">{person.baseLocation}</span></p><div><p className="mb-2 text-muted-foreground">Skills</p><div className="flex flex-wrap gap-1.5">{person.skills.map((skill) => <span key={skill} className="rounded-sm bg-muted px-2 py-1 text-xs text-muted-foreground">{skill}</span>)}</div></div></div></Card>
      <div className="space-y-5"><section><SectionHeading title="Active tasks" detail="Work currently assigned to this person" /><Card className="rounded-lg border-border px-4 shadow-none">{active.length ? <div className="divide-y divide-border">{active.map((report) => <div key={report.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><Link to="/issues/$issueId" params={{ issueId: report.id }} className="font-medium text-foreground hover:text-primary">{report.title}</Link><p className="mt-1 text-xs text-muted-foreground">{report.id} · {report.building}, {report.location}</p></div><StatusBadge status={report.status} /></div>)}</div> : <EmptyState title="No active tasks" detail="New assignments for this person will appear here." />}</Card></section>
      <section><SectionHeading title="Assignment history" detail="Recently completed issues" /><Card className="rounded-lg border-border px-4 shadow-none">{completed.length ? <div className="divide-y divide-border">{completed.map((report) => <div key={report.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><Link to="/issues/$issueId" params={{ issueId: report.id }} className="font-medium text-foreground hover:text-primary">{report.title}</Link><p className="mt-1 text-xs text-muted-foreground">{report.id} · Completed {report.resolvedAt ? formatDate(report.resolvedAt) : "—"}</p></div><StatusBadge status={report.status} /></div>)}</div> : <EmptyState title="No completed tasks yet" detail="Resolved assignments will be listed here." />}</Card></section></div>
    </div>
  </FacilityShell>;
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
  return <AdminGate title="Building and location management"><FacilityShell>
    <PageHeader eyebrow="Campus directory" title="Buildings & locations" description="Maintain the buildings, floors, and rooms available when a report is submitted." action={<Button onClick={openNew}><Plus /> Add location</Button>} />
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><Input className="sm:max-w-sm" placeholder="Search building or room" aria-label="Search locations" value={search} onChange={(event) => setSearch(event.target.value)} /><p className="text-sm text-muted-foreground">{state.locations.length} locations</p></div>
    <Card className="overflow-hidden rounded-lg border-border shadow-none">{filtered.length ? <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-muted/60 text-xs text-muted-foreground"><tr><th className="px-4 py-3">Building</th><th className="px-4 py-3">Floor</th><th className="px-4 py-3">Room / area</th><th className="px-4 py-3">Label</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-border">{filtered.map((location) => <tr key={location.id}><td className="px-4 py-3 font-medium text-foreground">{location.building}</td><td className="px-4 py-3 text-muted-foreground">{location.floor}</td><td className="px-4 py-3 text-muted-foreground">{location.room}</td><td className="px-4 py-3 text-muted-foreground">{location.label}</td><td className="px-4 py-3"><div className="flex gap-1"><Button variant="ghost" size="icon" aria-label={`Edit ${location.label}`} onClick={() => edit(location)}><Edit3 /></Button><AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label={`Delete ${location.label}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this location?</AlertDialogTitle><AlertDialogDescription>{location.label} will be removed from the demo location list.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => deleteLocation(location.id)}>Delete</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog></div></td></tr>)}</tbody></table></div> : <EmptyState title="No locations found" detail="Add a campus location or change your search." action={<Button onClick={openNew}><Plus /> Add location</Button>} />}</Card>
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent><DialogHeader><DialogTitle>{draft.id ? "Edit location" : "Add location"}</DialogTitle><DialogDescription>Building and room labels help staff find the reported issue.</DialogDescription></DialogHeader><form id="location-form" className="space-y-3" onSubmit={save}><div className="space-y-1.5"><Label htmlFor="location-building">Building</Label><Input id="location-building" value={draft.building} onChange={(event) => setDraft({ ...draft, building: event.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="location-floor">Floor</Label><Input id="location-floor" value={draft.floor} onChange={(event) => setDraft({ ...draft, floor: event.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="location-room">Room / area</Label><Input id="location-room" value={draft.room} onChange={(event) => setDraft({ ...draft, room: event.target.value })} /></div></form><DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit" form="location-form">Save location</Button></DialogFooter></DialogContent></Dialog>
  </FacilityShell></AdminGate>;
}

export function AnalyticsPage() {
  const { state } = useFacilityCare();
  const reports = state.reports;
  const categoryData = issueCategories.map((category) => ({ name: category, reports: reports.filter((report) => report.category === category).length })).filter((row) => row.reports > 0);
  const buildingData = [...new Set(reports.map((report) => report.building))].map((building) => ({ building, count: reports.filter((report) => report.building === building).length }));
  const monthlyData = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"].map((month, index) => ({ month, reports: [8, 11, 9, 14, 12, reports.length][index] ?? 0 }));
  const avgResolution = reports.filter((report) => report.resolvedAt).length
    ? Math.round(reports.filter((report) => report.resolvedAt).reduce((sum, report) => sum + Math.max(0, new Date(report.resolvedAt ?? report.submittedAt).getTime() - new Date(report.submittedAt).getTime()), 0) / reports.filter((report) => report.resolvedAt).length / 86400000 * 10) / 10
    : 0;
  const performance = state.personnel.map((person) => ({ name: person.name, completed: reports.filter((report) => report.assignedPersonnelId === person.id && report.status === "Resolved").length }));
  const exportCsv = () => {
    const headers = ["Report ID", "Title", "Category", "Building", "Location", "Priority", "Status", "Reported By", "Assigned Personnel", "Date Reported", "Resolution"];
    const rows = reports.map((report) => [report.id, report.title, report.category, report.building, report.location, report.priority, report.status, report.reportedBy, state.personnel.find((person) => person.id === report.assignedPersonnelId)?.name ?? "", report.submittedAt, report.resolution]);
    const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a"); link.href = url; link.download = "facilitycare-reports.csv"; link.click(); URL.revokeObjectURL(url);
    toast.success("CSV report downloaded");
  };
  return <AdminGate title="Reports and analytics"><FacilityShell>
    <PageHeader eyebrow="Performance overview" title="Reports & analytics" description="Explore category distribution, campus trends, resolution times, and team activity." action={<Button onClick={exportCsv}><ArrowDownToLine /> Export CSV</Button>} />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><MetricCard label="Total reports" value={reports.length} icon={Building2} /><MetricCard label="Resolved" value={reports.filter((report) => report.status === "Resolved").length} icon={Check} tone="green" /><MetricCard label="Open issues" value={reports.filter((report) => report.status !== "Resolved" && report.status !== "Rejected").length} icon={Wrench} tone="amber" /><MetricCard label="Avg. resolution" value={`${avgResolution} days`} icon={Clock3} tone="blue" /></div>
    <div className="mt-6 grid gap-4 xl:grid-cols-2"><Card className="rounded-lg border-border p-5 shadow-none"><SectionHeading title="Reports by category" detail="Issue types reported this period" /><div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryData} margin={{ left: -16, right: 10, top: 12, bottom: 12 }}><CartesianGrid vertical={false} stroke="var(--color-border)" /><XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} angle={-28} textAnchor="end" height={66} tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} /><Tooltip /><Bar dataKey="reports" fill={chartColors[0]} radius={[4, 4, 0, 0]} />{categoryData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}</BarChart></ResponsiveContainer></div></Card>
      <Card className="rounded-lg border-border p-5 shadow-none"><SectionHeading title="Monthly report trends" detail="Submitted requests · last 6 months" /><div className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={monthlyData} margin={{ left: -16, right: 10, top: 12, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--color-border)" /><XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} /><Tooltip /><Line type="monotone" dataKey="reports" stroke={chartColors[1]} strokeWidth={3} dot={{ r: 4 }} /></LineChart></ResponsiveContainer></div></Card>
    </div>
    <div className="mt-5 grid gap-4 xl:grid-cols-2"><Card className="rounded-lg border-border p-5 shadow-none"><SectionHeading title="Reports by building" detail="Campus issue distribution" />{buildingData.length ? <div className="h-64"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={buildingData} nameKey="building" dataKey="count" innerRadius={55} outerRadius={88} paddingAngle={3}>{buildingData.map((entry, index) => <Cell key={entry.building} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div> : <EmptyState title="No building data" detail="Reports will populate this chart." />}</Card>
      <Card className="rounded-lg border-border p-5 shadow-none"><SectionHeading title="Personnel performance" detail="Resolved tasks by team member" /><div className="space-y-3">{performance.map((person) => <div key={person.name} className="flex items-center gap-3"><span className="w-32 truncate text-sm text-muted-foreground">{person.name}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, person.completed * 25)}%` }} /></div><span className="w-6 text-right text-sm font-semibold tabular-nums text-foreground">{person.completed}</span></div>)}</div></Card>
    </div>
  </FacilityShell></AdminGate>;
}

interface UserDraft { id: string; name: string; email: string; role: Role; active: boolean; personnelId: string | null; }

export function UsersPage() {
  const { state, saveUser } = useFacilityCare();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<UserDraft>({ id: "", name: "", email: "", role: "student", active: true, personnelId: null });
  const openEdit = (user: DemoUser) => { setDraft(user); setDialogOpen(true); };
  const openNew = () => { setDraft({ id: "", name: "", email: "", role: "student", active: true, personnelId: null }); setDialogOpen(true); };
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.name.trim() || !draft.email.trim()) { toast.error("Name and email are required."); return; }
    const id = draft.id || `USR-${String(state.users.length + 1).padStart(3, "0")}`;
    saveUser({ ...draft, id, name: draft.name.trim(), email: draft.email.trim() });
    setDialogOpen(false);
  };
  return <AdminGate title="User management"><FacilityShell>
    <PageHeader eyebrow="Demo account directory" title="User accounts" description="Manage student, staff, administrator, and maintenance demonstration accounts." action={<Button onClick={openNew}><Plus /> Add demo account</Button>} />
    <Card className="overflow-hidden rounded-lg border-border shadow-none"><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-muted/60 text-xs text-muted-foreground"><tr><th className="px-4 py-3">Account</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Linked personnel</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead><tbody className="divide-y divide-border">{state.users.map((user) => { const person = state.personnel.find((member) => member.id === user.personnelId); return <tr key={user.id}><td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar className="h-9 w-9"><AvatarFallback className="bg-secondary text-xs text-secondary-foreground">{initials(user.name)}</AvatarFallback></Avatar><div><p className="font-medium text-foreground">{user.name}</p><p className="text-xs text-muted-foreground">{user.email}</p></div></div></td><td className="px-4 py-3 capitalize text-muted-foreground">{user.role === "staff" ? "Teacher / Staff" : user.role}</td><td className="px-4 py-3 text-muted-foreground">{person?.name ?? "—"}</td><td className="px-4 py-3"><span className={`rounded-sm px-2 py-1 text-xs font-medium ${user.active ? "bg-status-resolved text-status-resolved-foreground" : "bg-muted text-muted-foreground"}`}>{user.active ? "Active" : "Inactive"}</span></td><td className="px-4 py-3"><Button variant="outline" size="sm" onClick={() => openEdit(user)}><Edit3 /> Manage</Button></td></tr>; })}</tbody></table></div></Card>
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}><DialogContent><DialogHeader><DialogTitle>{draft.id ? "Manage demo account" : "Add demo account"}</DialogTitle><DialogDescription>These accounts only switch the local demonstration view; they do not use real sign-in.</DialogDescription></DialogHeader><form id="user-form" className="space-y-3" onSubmit={save}><div className="space-y-1.5"><Label htmlFor="user-name">Full name</Label><Input id="user-name" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></div><div className="space-y-1.5"><Label htmlFor="user-email">Email</Label><Input id="user-email" type="email" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></div><div className="space-y-1.5"><Label>Role</Label><Select value={draft.role} onValueChange={(value) => setDraft({ ...draft, role: value as Role, personnelId: value === "maintenance" ? state.personnel[0]?.id ?? null : null })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["admin", "maintenance", "student", "staff"].map((role) => <SelectItem key={role} value={role}>{role === "staff" ? "Teacher / Staff" : role === "admin" ? "Administrator" : role === "maintenance" ? "Maintenance personnel" : "Student"}</SelectItem>)}</SelectContent></Select></div>{draft.role === "maintenance" && <div className="space-y-1.5"><Label>Linked personnel</Label><Select value={draft.personnelId ?? "none"} onValueChange={(value) => setDraft({ ...draft, personnelId: value === "none" ? null : value })}><SelectTrigger><SelectValue placeholder="Select team member" /></SelectTrigger><SelectContent>{state.personnel.map((person) => <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>)}</SelectContent></Select></div>}<div className="flex items-center justify-between rounded-md border border-border p-3"><div><p className="text-sm font-medium text-foreground">Account active</p><p className="text-xs text-muted-foreground">Inactive demos are omitted from the role switcher.</p></div><Switch checked={draft.active} onCheckedChange={(checked) => setDraft({ ...draft, active: checked })} /></div></form><DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit" form="user-form">Save account</Button></DialogFooter></DialogContent></Dialog>
  </FacilityShell></AdminGate>;
}

export function SettingsPage() {
  const { state, updateSettings } = useFacilityCare();
  const [schoolName, setSchoolName] = useState(state.settings.schoolName);
  const [campus, setCampus] = useState(state.settings.campus);
  const saveSchool = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!schoolName.trim()) { toast.error("School name is required."); return; } updateSettings({ schoolName: schoolName.trim(), campus: campus.trim() || "Main campus" }); toast.success("School profile saved"); };
  return <AdminGate title="Settings"><FacilityShell>
    <PageHeader eyebrow="Workspace configuration" title="Settings" description="Manage the school profile, issue categories, and notification preferences." />
    <div className="grid gap-5 xl:grid-cols-2">
      <Card className="rounded-lg border-border p-5 shadow-none"><SectionHeading title="School information" detail="Shown to users across the demo workspace" /><form className="space-y-4" onSubmit={saveSchool}><div className="space-y-1.5"><Label htmlFor="school-name">School name</Label><Input id="school-name" value={schoolName} onChange={(event) => setSchoolName(event.target.value)} /></div><div className="space-y-1.5"><Label htmlFor="school-campus">Campus</Label><Input id="school-campus" value={campus} onChange={(event) => setCampus(event.target.value)} /></div><Button type="submit"><Check /> Save school information</Button></form></Card>
      <Card className="rounded-lg border-border p-5 shadow-none"><SectionHeading title="Notification preferences" detail="Set which changes trigger in-app alerts" /><div className="space-y-4">{[{ id: "emailNotifications", title: "Email notifications", description: "Send a notification for report updates." }, { id: "urgentAlerts", title: "Urgent issue alerts", description: "Highlight newly submitted urgent reports." }].map((setting) => <div key={setting.id} className="flex items-center justify-between gap-4 border-b border-border pb-4 last:border-0 last:pb-0"><div><p className="text-sm font-medium text-foreground">{setting.title}</p><p className="mt-1 text-xs text-muted-foreground">{setting.description}</p></div><Switch checked={state.settings[setting.id as "emailNotifications" | "urgentAlerts"]} onCheckedChange={(checked) => updateSettings({ [setting.id]: checked })} aria-label={setting.title} /></div>)}</div></Card>
      <Card className="rounded-lg border-border p-5 shadow-none xl:col-span-2"><SectionHeading title="Issue categories" detail="Choose which categories are available for new reports" /><div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">{issueCategories.map((category) => { const enabled = state.settings.enabledCategories.includes(category); return <label key={category} className="flex items-center gap-3 rounded-md border border-border p-3 text-sm text-foreground"><input type="checkbox" checked={enabled} onChange={(event) => { const next = event.target.checked ? [...state.settings.enabledCategories, category] : state.settings.enabledCategories.filter((item) => item !== category); updateSettings({ enabledCategories: next }); }} className="h-4 w-4 accent-primary" />{category}</label>; })}</div><p className="mt-3 text-xs text-muted-foreground">At least one category should remain enabled for issue submissions.</p></Card>
    </div>
  </FacilityShell></AdminGate>;
}

export function NotificationsPage() {
  const { state, markNotificationRead, markAllNotificationsRead } = useFacilityCare();
  const unread = state.notifications.filter((item) => !item.read).length;
  const iconFor = (kind: string) => kind === "New report" ? Building2 : kind === "Assignment" ? Users : kind === "Progress" ? Wrench : kind === "Resolved" ? Check : Bell;
  return <FacilityShell>
    <PageHeader eyebrow="Activity center" title="Notifications" description="Recent report, assignment, and work status changes." action={unread > 0 ? <Button variant="outline" onClick={markAllNotificationsRead}><CheckCheck /> Mark all read</Button> : undefined} />
    {state.notifications.length === 0 ? <Card className="rounded-lg border-border p-5 shadow-none"><EmptyState title="You’re all caught up" detail="New report and assignment updates will appear here." /></Card> : <Card className="rounded-lg border-border px-4 shadow-none sm:px-5"><div className="divide-y divide-border">{state.notifications.map((item) => { const Icon = iconFor(item.kind); return <div key={item.id} className={`flex items-start gap-3 py-4 ${item.read ? "" : "bg-primary/[0.025]"}`}><span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary text-secondary-foreground"><Icon className="h-4 w-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold text-foreground">{item.title}</p>{!item.read && <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />}</div><p className="mt-1 text-sm text-muted-foreground">{item.description}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(item.at, true)}</p><div className="mt-2 flex flex-wrap gap-2">{item.reportId && <Button asChild variant="outline" size="sm"><Link to="/issues/$issueId" params={{ issueId: item.reportId }}>Open report <ArrowRight /></Link></Button>}{!item.read && <Button variant="ghost" size="sm" onClick={() => markNotificationRead(item.id)}>Mark as read</Button>}</div></div></div>; })}</div></Card>}
  </FacilityShell>;
}