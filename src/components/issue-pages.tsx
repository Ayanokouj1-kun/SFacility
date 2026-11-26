import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDot,
  Clock3,
  Eye,
  FileText,
  Filter,
  MapPin,
  MessageSquareText,
  Search,
  Sparkles,
  Star,
  Trash2,
  UserRound,
  Wrench,
} from "lucide-react";

import { FacilityShell } from "@/components/facility-shell";
import { EmptyState, LocationLabel, PageHeader, PersonAvatar, PriorityBadge, SectionHeading, StatusBadge } from "@/components/facility-ui";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, formatDate, issueCategories, issueStatuses, priorities, type IssueReport, type IssueStatus, type Priority } from "@/lib/facilitycare";
import { getPersonnelMatches, type PersonnelMatch } from "@/lib/matching";
import { toast } from "sonner";

const controlClass = "h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-ring";

function FilterSelect({ label, value, values, onChange }: { label: string; value: string; values: readonly string[]; onChange: (value: string) => void }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 min-w-32 bg-background text-xs sm:text-sm" aria-label={label}><SelectValue placeholder={label} /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All {label.toLowerCase()}</SelectItem>
        {values.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

function MatchScoreCard({ match, reportId, onAssign }: { match: PersonnelMatch; reportId: string; onAssign?: () => void }) {
  const { personnel, breakdown } = match;
  const activeCount = useFacilityCare().state.reports.filter((report) => report.assignedPersonnelId === personnel.id && report.status !== "Resolved" && report.status !== "Rejected").length;
  return (
    <div className="rounded-md border border-border bg-background p-4">
      <div className="flex items-start gap-3">
        <PersonAvatar name={personnel.name} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><p className="font-semibold text-foreground">{personnel.name}</p><span className="text-xs text-muted-foreground">{personnel.specialization}</span></div>
          <p className="mt-1 text-xs text-muted-foreground">{personnel.employeeId} · {personnel.availability}</p>
        </div>
        <div className="text-right"><p className="text-xl font-semibold tabular-nums text-primary">{breakdown.total}%</p><p className="text-[10px] uppercase tracking-wide text-muted-foreground">match</p></div>
      </div>
      <Progress value={breakdown.total} className="mt-3 h-1.5" aria-label={`${breakdown.total}% match`} />
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <span className="text-muted-foreground">Expertise</span><span className="text-right font-medium text-foreground">{breakdown.expertise}%</span>
        <span className="text-muted-foreground">Availability</span><span className="text-right font-medium text-foreground">{breakdown.availability}%</span>
        <span className="text-muted-foreground">Workload</span><span className="text-right font-medium text-foreground">{breakdown.workload}% · {activeCount} active</span>
        <span className="text-muted-foreground">Location fit</span><span className="text-right font-medium text-foreground">{breakdown.location}%</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm"><Link to="/personnel/$personId" params={{ personId: personnel.id }}>View profile <ArrowRight /></Link></Button>
        {onAssign && <Button size="sm" onClick={onAssign}><Check /> Assign to report</Button>}
      </div>
      <span className="sr-only">Recommendation for {reportId}</span>
    </div>
  );
}

export function IssueListPage() {
  const { state, deleteReport, updateReport } = useFacilityCare();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<IssueReport | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const pageSize = 6;
  const isAdmin = state.role === "admin";
  const filteredReports = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const cutoff = dateRange === "7 days" ? Date.now() - 7 * 86400000 : dateRange === "30 days" ? Date.now() - 30 * 86400000 : 0;
    return state.reports.filter((report) => {
      return (!needle || report.title.toLowerCase().includes(needle) || report.id.toLowerCase().includes(needle))
        && (category === "all" || report.category === category)
        && (priority === "all" || report.priority === priority)
        && (status === "all" || report.status === status)
        && (!cutoff || new Date(report.submittedAt).getTime() >= cutoff);
    }).sort((first, second) => sort === "oldest"
      ? first.submittedAt.localeCompare(second.submittedAt)
      : sort === "title" ? first.title.localeCompare(second.title) : second.submittedAt.localeCompare(first.submittedAt));
  }, [state.reports, query, category, priority, status, dateRange, sort]);
  const pageCount = Math.max(1, Math.ceil(filteredReports.length / pageSize));
  const visibleReports = filteredReports.slice((page - 1) * pageSize, page * pageSize);

  if (!isAdmin) return <FacilityShell><PageHeader title="Issue reports" description="This workspace is available to administrators." /><EmptyState title="Administrator access required" detail="Switch to the administrator demo account to manage campus-wide reports." action={<Button asChild><Link to="/">Return to dashboard</Link></Button>} /></FacilityShell>;

  const openEditor = (report: IssueReport) => {
    setEditing(report);
    setEditTitle(report.title);
    setEditDescription(report.description);
  };
  const saveEdit = () => {
    if (!editing || !editTitle.trim() || !editDescription.trim()) {
      toast.error("Enter a title and description before saving.");
      return;
    }
    updateReport(editing.id, { title: editTitle.trim(), description: editDescription.trim() });
    setEditing(null);
    toast.success("Report updated");
  };

  return (
    <FacilityShell>
      <PageHeader eyebrow="Campus-wide records" title="Issue reports" description="Search and manage submitted facility issues, assignments, and current status."
        action={<span className="rounded-md border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground">{state.reports.length} reports</span>} />
      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="relative w-full xl:max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search title or report ID" className="pl-9" aria-label="Search reports" /></div>
        <div className="flex flex-wrap items-center gap-2">
          <Filter className="mr-1 h-4 w-4 text-muted-foreground" />
          <FilterSelect label="Category" value={category} values={issueCategories} onChange={setCategory} />
          <FilterSelect label="Priority" value={priority} values={priorities} onChange={setPriority} />
          <FilterSelect label="Status" value={status} values={issueStatuses} onChange={setStatus} />
          <FilterSelect label="Date" value={dateRange} values={["7 days", "30 days"]} onChange={setDateRange} />
          <Select value={sort} onValueChange={setSort}><SelectTrigger className="h-9 min-w-32 bg-background text-xs sm:text-sm" aria-label="Sort reports"><ArrowDownUp className="mr-1 h-3.5 w-3.5" /><SelectValue /></SelectTrigger><SelectContent><SelectItem value="newest">Newest first</SelectItem><SelectItem value="oldest">Oldest first</SelectItem><SelectItem value="title">Title A–Z</SelectItem></SelectContent></Select>
        </div>
      </div>
      <Card className="overflow-hidden rounded-lg border-border shadow-none">
        {visibleReports.length === 0 ? <EmptyState title="No matching reports" detail="Try clearing a filter or using a broader search." action={<Button variant="outline" onClick={() => { setQuery(""); setCategory("all"); setPriority("all"); setStatus("all"); setDateRange("all"); }}>Clear filters</Button>} /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1020px] border-collapse text-left text-sm">
              <thead className="bg-muted/60 text-xs font-medium text-muted-foreground"><tr><th className="px-4 py-3">Report</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Location</th><th className="px-4 py-3">Reported by</th><th className="px-4 py-3">Priority</th><th className="px-4 py-3">Assigned to</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-border">{visibleReports.map((report) => {
                const assigned = state.personnel.find((member) => member.id === report.assignedPersonnelId);
                return <tr key={report.id} className="align-top hover:bg-muted/20">
                  <td className="px-4 py-3.5"><Link to="/issues/$issueId" params={{ issueId: report.id }} className="font-medium text-foreground hover:text-primary">{report.title}</Link><p className="mt-1 text-xs text-muted-foreground">{report.id}</p></td>
                  <td className="px-4 py-3.5 text-muted-foreground">{report.category}</td>
                  <td className="max-w-48 px-4 py-3.5"><LocationLabel building={report.building} location={report.location} /></td>
                  <td className="px-4 py-3.5"><p className="text-foreground">{report.reportedBy}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{report.reporterRole}</p></td>
                  <td className="px-4 py-3.5"><PriorityBadge priority={report.priority} /></td>
                  <td className="px-4 py-3.5 text-muted-foreground">{assigned?.name ?? <span className="italic">Unassigned</span>}</td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-muted-foreground">{formatDate(report.submittedAt)}</td>
                  <td className="px-4 py-3.5"><StatusBadge status={report.status} /></td>
                  <td className="px-4 py-3.5"><div className="flex items-center gap-1">
                    <Button asChild variant="ghost" size="icon" aria-label={`View ${report.id}`}><Link to="/issues/$issueId" params={{ issueId: report.id }}><Eye /></Link></Button>
                    <Button variant="ghost" size="icon" aria-label={`Edit ${report.id}`} onClick={() => openEditor(report)}><FileText /></Button>
                    <Button asChild variant="ghost" size="icon" aria-label={`View matching recommendations for ${report.id}`}><Link to="/matching"><Sparkles /></Link></Button>
                    <AlertDialog><AlertDialogTrigger asChild><Button variant="ghost" size="icon" aria-label={`Delete ${report.id}`}><Trash2 /></Button></AlertDialogTrigger><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete this issue report?</AlertDialogTitle><AlertDialogDescription>This removes {report.id} from the local demonstration data. This action cannot be undone.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Keep report</AlertDialogCancel><AlertDialogAction onClick={() => deleteReport(report.id)}>Delete report</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
                  </div></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
        )}
      </Card>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>Showing {filteredReports.length === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredReports.length)} of {filteredReports.length} reports</p>
        <div className="flex items-center gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>Previous</Button><span className="tabular-nums">Page {page} of {pageCount}</span><Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>Next</Button></div>
      </div>
      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent><DialogHeader><DialogTitle>Edit issue report</DialogTitle><DialogDescription>Update the report title and description. Current status and assignment stay unchanged.</DialogDescription></DialogHeader>
          <div className="space-y-4"><div className="space-y-2"><Label htmlFor="edit-title">Issue title</Label><Input id="edit-title" value={editTitle} onChange={(event) => setEditTitle(event.target.value)} /></div><div className="space-y-2"><Label htmlFor="edit-description">Description</Label><Textarea id="edit-description" value={editDescription} onChange={(event) => setEditDescription(event.target.value)} rows={4} /></div></div>
          <DialogFooter><Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button><Button onClick={saveEdit}>Save changes</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </FacilityShell>
  );
}

export function MatchingPage() {
  const { state, assignPersonnel } = useFacilityCare();
  const candidateReports = state.reports.filter((report) => report.status !== "Resolved" && report.status !== "Rejected");
  const [selectedId, setSelectedId] = useState("");
  const selected = candidateReports.find((report) => report.id === selectedId)
    ?? candidateReports.find((report) => report.status === "Pending" && !report.assignedPersonnelId)
    ?? candidateReports[0];
  const matches = selected ? getPersonnelMatches(selected, state.personnel, state.reports) : [];
  if (state.role !== "admin") return <FacilityShell><PageHeader title="Match recommendations" description="Personnel recommendations are managed by administrators." /><EmptyState title="Administrator access required" detail="Switch to the administrator demo account to review staffing recommendations." action={<Button asChild><Link to="/">Return to dashboard</Link></Button>} /></FacilityShell>;
  return (
    <FacilityShell>
      <PageHeader eyebrow="Explainable assignment support" title="Matching recommendations" description="A deterministic demo ranking helps administrators compare expertise, availability, workload, and location fit. Recommendations are simulated—not an AI service." />
      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.35fr]">
        <div>
          <Card className="rounded-lg border-border p-5 shadow-none">
            <SectionHeading title="Select an issue" detail="Open reports eligible for review" />
            {candidateReports.length === 0 ? <EmptyState title="No open issues" detail="There are no reports available for matching." /> : <div className="space-y-2">{candidateReports.map((report) => <button type="button" key={report.id} onClick={() => setSelectedId(report.id)} className={`w-full rounded-md border p-3 text-left transition-colors ${selected?.id === report.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/40"}`}>
              <div className="flex items-start justify-between gap-2"><p className="font-medium text-foreground">{report.title}</p><PriorityBadge priority={report.priority} /></div><p className="mt-1.5 text-xs text-muted-foreground">{report.id} · {report.category}</p><p className="mt-1 text-xs text-muted-foreground">{report.building} · {report.location}</p>
            </button>)}</div>}
          </Card>
          <Card className="mt-4 rounded-lg border-border p-5 shadow-none">
            <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /><h2 className="font-semibold text-foreground">Scoring model</h2></div>
            <p className="mt-1 text-sm text-muted-foreground">Weighted criteria are consistent for the same report and team data.</p>
            <div className="mt-4 space-y-3">{[["Expertise match", "40%"], ["Availability", "25%"], ["Current workload", "20%"], ["Location suitability", "15%"]].map(([label, value]) => <div key={label} className="flex items-center justify-between border-b border-border pb-2 text-sm last:border-0"><span className="text-muted-foreground">{label}</span><span className="font-semibold tabular-nums text-foreground">{value}</span></div>)}</div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">Final score = expertise × 0.40 + availability × 0.25 + workload × 0.20 + location × 0.15.</p>
          </Card>
        </div>
        <div className="min-w-0">
          {selected ? <>
            <Card className="rounded-lg border-border p-5 shadow-none">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold text-foreground">{selected.title}</h2><PriorityBadge priority={selected.priority} /></div><p className="mt-1 text-xs text-muted-foreground">{selected.id} · {selected.category}</p></div><StatusBadge status={selected.status} /></div>
              <div className="mt-4 grid gap-3 border-t border-border pt-4 sm:grid-cols-3"><div><p className="text-xs text-muted-foreground">Required expertise</p><p className="mt-1 text-sm font-medium text-foreground">{selected.category}</p></div><div><p className="text-xs text-muted-foreground">Issue location</p><p className="mt-1 text-sm font-medium text-foreground">{selected.building} · {selected.location}</p></div><div><p className="text-xs text-muted-foreground">Priority</p><p className="mt-1 text-sm font-medium text-foreground">{selected.priority}</p></div></div>
            </Card>
            <div className="mt-5"><SectionHeading title="Ranked personnel" detail="Highest weighted score appears first" /></div>
            {matches.length === 0 ? <EmptyState title="No personnel available" detail="Add a team member to generate a recommendation." /> : <div className="space-y-3">{matches.map((match) => <MatchScoreCard key={match.personnel.id} match={match} reportId={selected.id} onAssign={() => assignPersonnel(selected.id, match.personnel.id)} />)}</div>}
            {selected.assignedPersonnelId && <p className="mt-3 text-xs text-muted-foreground">This issue already has an assignee. Choosing a recommendation will update the assignment.</p>}
          </> : <EmptyState title="Choose a report" detail="Select an open issue to review ranked personnel." />}
        </div>
      </div>
    </FacilityShell>
  );
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Image could not be read"));
    reader.onerror = () => reject(new Error("Image could not be read"));
    reader.readAsDataURL(file);
  });
}

const timelineSteps: { label: string; status: IssueStatus; icon: typeof CircleDot }[] = [
  { label: "Report submitted", status: "Pending", icon: FileText },
  { label: "Under review", status: "Pending", icon: Eye },
  { label: "Personnel assigned", status: "Assigned", icon: UserRound },
  { label: "Work in progress", status: "In Progress", icon: Wrench },
  { label: "Issue resolved", status: "Resolved", icon: Check },
];

function timelineIndex(status: IssueStatus): number {
  return status === "Pending" ? 1 : status === "Assigned" ? 2 : status === "In Progress" ? 3 : status === "Resolved" ? 4 : -1;
}

export function IssueDetailPage({ issueId }: { issueId: string }) {
  const { state, assignPersonnel, updateStatus, updateReport, addProgressNote, addFeedback } = useFacilityCare();
  const report = state.reports.find((item) => item.id === issueId);
  const user = currentUser(state);
  const assigned = report ? state.personnel.find((person) => person.id === report.assignedPersonnelId) : undefined;
  const allowed = state.role === "admin" || (state.role === "maintenance" && user.personnelId === report?.assignedPersonnelId) || (report && report.reportedById === user.id);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [resolution, setResolution] = useState(report?.resolution ?? "");
  const [rating, setRating] = useState(report?.feedback?.rating ?? 0);
  const [feedbackText, setFeedbackText] = useState(report?.feedback?.comment ?? "");
  const [manualPersonnel, setManualPersonnel] = useState(report?.assignedPersonnelId ?? "");
  const matches = useMemo(() => report ? getPersonnelMatches(report, state.personnel, state.reports) : [], [report, state.personnel, state.reports]);
  const isAdmin = state.role === "admin";
  const isAssignedPersonnel = state.role === "maintenance" && user.personnelId === report?.assignedPersonnelId;
  const reporterCanRate = (state.role === "student" || state.role === "staff") && report?.status === "Resolved" && report.reportedById === user.id;

  if (!report) return <FacilityShell><PageHeader title="Report not found" description="This report may have been removed from the demo records." /><Button asChild variant="outline"><Link to="/issues"><ArrowLeft /> Back to reports</Link></Button></FacilityShell>;
  if (!allowed) return <FacilityShell><PageHeader title="Report details" description="This report is outside your demo account's access." /><EmptyState title="Report not available" detail="Switch to the submitting reporter, assigned maintenance person, or administrator to view this report." action={<Button asChild><Link to="/">Return to dashboard</Link></Button>} /></FacilityShell>;

  const canUpdateStatus = isAdmin || isAssignedPersonnel;
  const currentIndex = timelineIndex(report.status);
  const timelineFor = (status: IssueStatus) => [...report.timeline].reverse().find((event) => event.status === status);
  const submitProgress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!note.trim()) { toast.error("Add a progress note before saving."); return; }
    addProgressNote(report.id, note.trim(), photo || undefined);
    setNote("");
    setPhoto("");
  };
  const submitResolve = () => {
    if (!resolution.trim()) { toast.error("Enter a resolution description first."); return; }
    updateReport(report.id, { resolution: resolution.trim() });
    updateStatus(report.id, "Resolved", resolution.trim());
  };

  return (
    <FacilityShell>
      <div className="mb-5"><Button asChild variant="ghost" size="sm"><Link to={state.role === "maintenance" ? "/tasks" : state.role === "student" || state.role === "staff" ? "/my-reports" : "/issues"}><ArrowLeft /> Back to {state.role === "maintenance" ? "tasks" : state.role === "student" || state.role === "staff" ? "my reports" : "reports"}</Link></Button></div>
      <PageHeader eyebrow={`${report.id} · Submitted ${formatDate(report.submittedAt)}`} title={report.title} description={report.description} action={<><PriorityBadge priority={report.priority} /><StatusBadge status={report.status} /></>} />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]">
        <div className="space-y-5">
          <Card className="rounded-lg border-border p-5 shadow-none">
            <SectionHeading title="Issue details" detail="Report information and current assignment" />
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <div><p className="text-xs text-muted-foreground">Category</p><p className="mt-1 text-sm font-medium text-foreground">{report.category}</p></div>
              <div><p className="text-xs text-muted-foreground">Priority</p><div className="mt-1"><PriorityBadge priority={report.priority} /></div></div>
              <div><p className="text-xs text-muted-foreground">Building</p><p className="mt-1 text-sm font-medium text-foreground">{report.building}</p></div>
              <div><p className="text-xs text-muted-foreground">Room / specific location</p><p className="mt-1 text-sm font-medium text-foreground">{report.location}</p></div>
              <div><p className="text-xs text-muted-foreground">Reported by</p><p className="mt-1 text-sm font-medium text-foreground">{report.reportedBy}</p><p className="text-xs capitalize text-muted-foreground">{report.reporterRole}</p></div>
              <div><p className="text-xs text-muted-foreground">Assigned personnel</p><p className="mt-1 text-sm font-medium text-foreground">{assigned?.name ?? "Not assigned"}</p></div>
            </div>
            {report.image && <div className="mt-5 border-t border-border pt-4"><p className="mb-2 text-xs font-medium text-muted-foreground">Attached image</p><img src={report.image} alt="Issue attachment" className="max-h-72 w-full rounded-md border border-border object-contain" /></div>}
          </Card>

          <Card className="rounded-lg border-border p-5 shadow-none">
            <SectionHeading title="Status timeline" detail="A record of the report from submission to resolution" />
            <ol className="relative ml-2 border-l border-border pl-6">
              {timelineSteps.map((step, index) => {
                const event = step.label === "Report submitted" ? report.timeline[0] : step.label === "Under review" ? timelineFor("Pending") : timelineFor(step.status);
                const done = report.status === "Resolved" ? index <= 4 : index <= currentIndex;
                const active = report.status !== "Resolved" && index === currentIndex;
                return <li key={step.label} className={`relative pb-6 last:pb-0 ${done ? "" : "opacity-50"}`}>
                  <span className={`absolute -left-[2.05rem] top-0 flex h-6 w-6 items-center justify-center rounded-full border ${done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-muted-foreground"}`}><step.icon className="h-3 w-3" /></span>
                  <div className="flex flex-wrap items-center justify-between gap-2"><p className={`text-sm font-medium ${active ? "text-primary" : "text-foreground"}`}>{step.label}{active && <span className="ml-2 rounded-sm bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">Current</span>}</p>{event && <span className="text-xs text-muted-foreground">{formatDate(event.at, true)}</span>}</div>
                  {event && <p className="mt-1 text-xs leading-5 text-muted-foreground">{event.note} <span className="text-foreground/70">· {event.actor}</span></p>}
                </li>;
              })}
            </ol>
          </Card>

          {report.progressNotes.length > 0 && <Card className="rounded-lg border-border p-5 shadow-none"><SectionHeading title="Work progress" detail={`${report.progressNotes.length} update${report.progressNotes.length === 1 ? "" : "s"}`} />
            <div className="space-y-4">{[...report.progressNotes].reverse().map((item) => <div key={item.id} className="border-l-2 border-primary/25 pl-4"><div className="flex flex-wrap justify-between gap-2"><p className="text-sm font-medium text-foreground">{item.author}</p><time className="text-xs text-muted-foreground">{formatDate(item.at, true)}</time></div><p className="mt-1 text-sm leading-6 text-muted-foreground">{item.text}</p>{item.photo && <img src={item.photo} alt="Maintenance progress photo" className="mt-3 max-h-60 rounded-md border border-border object-contain" />}</div>)}</div>
          </Card>}
          {report.status === "Resolved" && report.resolution && <Card className="rounded-lg border-status-resolved/50 bg-status-resolved/40 p-5 shadow-none"><div className="flex items-center gap-2"><Check className="h-5 w-5 text-status-resolved-foreground" /><h2 className="font-semibold text-foreground">Resolution completed</h2></div><p className="mt-2 text-sm leading-6 text-foreground">{report.resolution}</p><p className="mt-2 text-xs text-muted-foreground">Completed {report.resolvedAt ? formatDate(report.resolvedAt, true) : "—"}</p></Card>}
        </div>

        <aside className="space-y-5">
          {isAdmin && (
            <Card className="rounded-lg border-border p-5 shadow-none">
              <SectionHeading title="Personnel matching" detail="Weighted, simulated recommendations" />
              <div className="mb-4 rounded-md bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">{report.category} expertise · {report.building} location · {report.priority} priority</div>
              {assigned && <div className="mb-4 flex items-center gap-3 rounded-md border border-border p-3"><PersonAvatar name={assigned.name} size="small" /><div className="min-w-0"><p className="text-sm font-medium text-foreground">{assigned.name}</p><p className="text-xs text-muted-foreground">Current assignee · {assigned.availability}</p></div></div>}
              {matches.slice(0, 3).map((match) => <div key={match.personnel.id} className="mb-3 last:mb-0"><MatchScoreCard match={match} reportId={report.id} onAssign={() => assignPersonnel(report.id, match.personnel.id)} /></div>)}
              {matches.length > 0 && <div className="mt-4 border-t border-border pt-4"><Label htmlFor="manual-person">Manually select another person</Label><div className="mt-2 flex gap-2"><Select value={manualPersonnel} onValueChange={setManualPersonnel}><SelectTrigger id="manual-person" className="min-w-0 flex-1"><SelectValue placeholder="Select personnel" /></SelectTrigger><SelectContent>{state.personnel.map((person) => <SelectItem key={person.id} value={person.id}>{person.name} · {person.specialization}</SelectItem>)}</SelectContent></Select><Button variant="outline" disabled={!manualPersonnel} onClick={() => assignPersonnel(report.id, manualPersonnel)}>Assign</Button></div></div>}
            </Card>
          )}

          {canUpdateStatus && <Card className="rounded-lg border-border p-5 shadow-none">
            <SectionHeading title={isAssignedPersonnel ? "Update task" : "Manage status"} detail={isAssignedPersonnel ? "Only your assigned tasks are available here." : "Record progress or resolution."} />
            {report.status === "Assigned" && <Button className="mb-3 w-full" variant="outline" onClick={() => updateStatus(report.id, "In Progress", "Work acknowledged and started on site.")}><Wrench /> Start work</Button>}
            {report.status === "In Progress" && <>
              <div className="space-y-2"><Label htmlFor="resolution-description">Resolution description</Label><Textarea id="resolution-description" rows={3} value={resolution} onChange={(event) => setResolution(event.target.value)} placeholder="Describe the work completed" /></div>
              <Button className="mt-3 w-full" onClick={submitResolve}><Check /> Mark as resolved</Button>
            </>}
            {(report.status === "Pending" || report.status === "Assigned") && isAdmin && <div className="mt-3 flex gap-2"><Button variant="outline" className="flex-1" onClick={() => updateStatus(report.id, "Rejected", "Report reviewed and rejected by an administrator.")}>Reject report</Button>{report.status === "Pending" && <Button asChild className="flex-1"><Link to="/matching"><Sparkles /> Find match</Link></Button>}</div>}
            {report.status === "Rejected" && isAdmin && <Button className="mt-3 w-full" variant="outline" onClick={() => updateStatus(report.id, "Pending", "Report returned to pending review.")}>Return to pending</Button>}
            {report.status === "Resolved" && <p className="rounded-md bg-status-resolved/40 p-3 text-sm text-status-resolved-foreground">This issue is resolved.</p>}
            <form className="mt-4 border-t border-border pt-4" onSubmit={submitProgress}>
              <div className="space-y-2"><Label htmlFor="progress-note">Add a progress note</Label><Textarea id="progress-note" rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Record a work update" /></div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2"><Label htmlFor="progress-photo" className="cursor-pointer text-xs text-muted-foreground">{photo ? "Photo attached" : "Add progress photo"}<Input id="progress-photo" type="file" accept="image/*" className="sr-only" onChange={async (event) => { const file = event.target.files?.[0]; if (file) { try { setPhoto(await readImage(file)); } catch { toast.error("Could not load that image."); } } }} /></Label><Button size="sm" variant="outline" type="submit"><MessageSquareText /> Save note</Button></div>
            </form>
          </Card>}

          {reporterCanRate && <Card className="rounded-lg border-border p-5 shadow-none">
            <SectionHeading title="Rate this resolution" detail="Your feedback helps improve campus services." />
            {report.feedback && <div className="mb-3 rounded-md bg-status-resolved/40 px-3 py-2 text-sm text-status-resolved-foreground"><span className="font-semibold">Your feedback: {report.feedback.rating}/5</span>{report.feedback.comment && <p className="mt-1 text-xs text-foreground">{report.feedback.comment}</p>}</div>}
            <div className="flex gap-1" role="radiogroup" aria-label="Resolution rating">{[1, 2, 3, 4, 5].map((value) => <Button key={value} type="button" variant="ghost" size="icon" aria-label={`${value} star${value > 1 ? "s" : ""}`} aria-pressed={rating === value} onClick={() => setRating(value)}><Star className={`h-5 w-5 ${value <= rating ? "fill-status-pending-foreground text-status-pending-foreground" : "text-muted-foreground"}`} /></Button>)}</div>
            <Textarea className="mt-3" rows={3} value={feedbackText} onChange={(event) => setFeedbackText(event.target.value)} placeholder="Optional comments" />
            <Button className="mt-3 w-full" disabled={rating < 1} onClick={() => addFeedback(report.id, rating, feedbackText.trim())}>{report.feedback ? "Update feedback" : "Submit feedback"}</Button>
          </Card>}

          <Card className="rounded-lg border-border p-5 shadow-none">
            <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-secondary text-secondary-foreground"><CalendarDays className="h-4 w-4" /></span><div><p className="text-sm font-semibold text-foreground">Submitted</p><p className="text-xs text-muted-foreground">{formatDate(report.submittedAt, true)}</p></div></div>
            <div className="mt-4 flex items-center gap-3 border-t border-border pt-4"><span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-muted-foreground"><MapPin className="h-4 w-4" /></span><div><p className="text-sm font-semibold text-foreground">Campus location</p><p className="text-xs text-muted-foreground">{report.building} · {report.location}</p></div></div>
          </Card>
        </aside>
      </div>
    </FacilityShell>
  );
}