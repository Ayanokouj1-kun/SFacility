import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, FileText, ImagePlus, MapPin, Plus, Star } from "lucide-react";

import { FacilityShell } from "@/components/facility-shell";
import { EmptyState, LocationLabel, PageHeader, PriorityBadge, SectionHeading, StatusBadge } from "@/components/facility-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, formatDate, priorities, type IssueReport, type IssueCategory, type Priority } from "@/lib/facilitycare";
import { toast } from "sonner";

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Unable to read image"));
    reader.onerror = () => reject(new Error("Unable to read image"));
    reader.readAsDataURL(file);
  });
}

function ReporterGate({ children, title }: { children: React.ReactNode; title: string }) {
  const { state } = useFacilityCare();
  if (state.role === "student" || state.role === "staff") return children;
  return <FacilityShell><PageHeader title={title} description="This page is for students and teachers or staff." /><EmptyState title="Reporter account required" detail="Switch to a student or teacher / staff demo account to continue." action={<Button asChild><Link to="/">Return to dashboard</Link></Button>} /></FacilityShell>;
}

export function ReportFormPage() {
  const { state, addReport } = useFacilityCare();
  const user = currentUser(state);
  const buildings = [...new Set(state.locations.map((location) => location.building))];
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<IssueCategory | "">("");
  const [description, setDescription] = useState("");
  const [building, setBuilding] = useState(buildings[0] ?? "");
  const locations = state.locations.filter((location) => location.building === building);
  const [location, setLocation] = useState(locations[0]?.room ?? "");
  const [priority, setPriority] = useState<Priority | "">("");
  const [image, setImage] = useState("");
  const [submitted, setSubmitted] = useState<IssueReport | null>(null);

  const updateBuilding = (value: string) => {
    setBuilding(value);
    setLocation(state.locations.find((entry) => entry.building === value)?.room ?? "");
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (title.trim().length < 4 || description.trim().length < 10 || !category || !building || !location || !priority) {
      toast.error("Complete each required field. Titles need 4 characters and descriptions need 10.");
      return;
    }
    const report = addReport({
      title: title.trim(), category, description: description.trim(), building, location, priority,
      reportedById: user.id, reportedBy: user.name, reporterRole: state.role as "student" | "staff", image: image || null,
    });
    setSubmitted(report);
  };

  if (submitted) return <ReporterGate title="Report an issue"><FacilityShell>
    <Card className="mx-auto max-w-2xl rounded-lg border-border p-6 shadow-none sm:p-8">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-status-resolved text-status-resolved-foreground"><Check className="h-7 w-7" /></div>
      <div className="mt-5 text-center"><p className="text-xs font-semibold uppercase tracking-widest text-primary">Report received</p><h1 className="mt-2 text-2xl font-semibold text-foreground">Your issue is in the queue</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">The school maintenance team can now review the details and follow up on your request.</p></div>
      <div className="mt-6 rounded-md border border-border bg-muted/30 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">Report ID</p><p className="mt-1 font-semibold text-foreground">{submitted.id}</p></div><StatusBadge status={submitted.status} /></div><p className="mt-3 text-sm font-medium text-foreground">{submitted.title}</p><p className="mt-1 text-xs text-muted-foreground">{submitted.category} · {submitted.building}, {submitted.location}</p><p className="mt-2 text-xs text-muted-foreground">Submitted {formatDate(submitted.submittedAt, true)}</p></div>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row"><Button asChild className="flex-1"><Link to="/issues/$issueId" params={{ issueId: submitted.id }}>Track this report <ArrowRight /></Link></Button><Button asChild variant="outline" className="flex-1"><Link to="/my-reports">View my reports</Link></Button><Button variant="ghost" onClick={() => { setSubmitted(null); setTitle(""); setDescription(""); setImage(""); }}>Submit another</Button></div>
    </Card>
  </FacilityShell></ReporterGate>;

  return <ReporterGate title="Report a facility issue"><FacilityShell>
    <div className="mb-5"><Button asChild variant="ghost" size="sm"><Link to="/"><ArrowLeft /> Back to dashboard</Link></Button></div>
    <PageHeader eyebrow="New facility request" title="Report a facility issue" description="Share what needs attention. The maintenance team will review and update your report." />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.75fr)]">
      <Card className="rounded-lg border-border p-5 shadow-none sm:p-6">
        <form className="space-y-5" onSubmit={submit}>
          <div className="space-y-2"><Label htmlFor="issue-title">Issue title <span className="text-destructive">*</span></Label><Input id="issue-title" maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Broken classroom light" required /><p className="text-xs text-muted-foreground">Use a short, specific description of the issue.</p></div>
          <div className="space-y-2"><Label>Issue category <span className="text-destructive">*</span></Label><Select value={category} onValueChange={(value) => setCategory(value as IssueCategory)}><SelectTrigger aria-label="Issue category"><SelectValue placeholder="Choose a category" /></SelectTrigger><SelectContent>{state.settings.enabledCategories.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="issue-description">Description <span className="text-destructive">*</span></Label><Textarea id="issue-description" rows={5} maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Tell us what happened, where it is, and whether anyone may be at risk." required /><p className="text-right text-xs text-muted-foreground">{description.length} / 1000</p></div>
          <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label>Building <span className="text-destructive">*</span></Label><Select value={building} onValueChange={updateBuilding}><SelectTrigger aria-label="Building"><SelectValue placeholder="Choose a building" /></SelectTrigger><SelectContent>{buildings.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label>Room / specific location <span className="text-destructive">*</span></Label><Select value={location} onValueChange={setLocation}><SelectTrigger aria-label="Room or specific location"><SelectValue placeholder="Choose a room" /></SelectTrigger><SelectContent>{locations.map((item) => <SelectItem key={item.id} value={item.room}>{item.room}</SelectItem>)}</SelectContent></Select></div></div>
          <div className="space-y-2"><Label>Priority <span className="text-destructive">*</span></Label><Select value={priority} onValueChange={(value) => setPriority(value as Priority)}><SelectTrigger aria-label="Priority"><SelectValue placeholder="Choose a priority" /></SelectTrigger><SelectContent>{priorities.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">Choose urgent only when there is an immediate safety concern.</p></div>
          <div className="space-y-2"><Label htmlFor="issue-image">Upload image (optional)</Label><Input id="issue-image" type="file" accept="image/*" className="h-auto py-2 file:mr-3 file:rounded-sm file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-xs file:font-medium file:text-secondary-foreground" onChange={async (event) => { const file = event.target.files?.[0]; if (file) { try { setImage(await readImage(file)); } catch { toast.error("Could not load the selected image."); } } }} />{image && <div className="mt-2 flex items-center gap-3"><img src={image} alt="Selected issue attachment preview" className="h-16 w-16 rounded-md border border-border object-cover" /><span className="text-xs text-muted-foreground">Image attached to this report</span></div>}</div>
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end"><Button asChild type="button" variant="outline"><Link to="/">Cancel</Link></Button><Button type="submit"><FileText /> Submit report</Button></div>
        </form>
      </Card>
      <aside className="space-y-4">
        <Card className="rounded-lg border-border p-5 shadow-none"><div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /><h2 className="font-semibold text-foreground">Location preview</h2></div><p className="mt-2 text-sm text-muted-foreground">{building || "Select a building"} {location ? `· ${location}` : ""}</p><div className="mt-4 flex min-h-32 items-center justify-center rounded-md border border-dashed border-border bg-muted/40"><div className="text-center"><ImagePlus className="mx-auto h-6 w-6 text-muted-foreground" /><p className="mt-2 text-xs text-muted-foreground">Add a photo to show the issue</p></div></div></Card>
        <Card className="rounded-lg border-border p-5 shadow-none"><SectionHeading title="What happens next" /><ol className="space-y-3 text-sm"><li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">1</span><span className="text-muted-foreground">Your report is added to the maintenance review queue.</span></li><li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">2</span><span className="text-muted-foreground">Staff review the request and assign an appropriate team member.</span></li><li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">3</span><span className="text-muted-foreground">Follow progress and resolution from your report list.</span></li></ol></Card>
      </aside>
    </div>
  </FacilityShell></ReporterGate>;
}

export function MyReportsPage() {
  const { state } = useFacilityCare();
  const user = currentUser(state);
  const reports = state.reports.filter((report) => report.reportedById === user.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  return <ReporterGate title="My reports"><FacilityShell>
    <PageHeader eyebrow="Your requests" title="My reports" description="View current status, assigned maintenance personnel, and resolution notes." action={<Button asChild><Link to="/report"><Plus /> New report</Link></Button>} />
    {reports.length === 0 ? <Card className="rounded-lg border-border p-5 shadow-none"><EmptyState title="No reports submitted" detail="When you report a facility issue, it will appear here." action={<Button asChild><Link to="/report"><Plus /> Report an issue</Link></Button>} /></Card> : <div className="space-y-3">{reports.map((report) => { const assigned = state.personnel.find((person) => person.id === report.assignedPersonnelId); return <Card key={report.id} className="rounded-lg border-border p-4 shadow-none sm:p-5"><div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-xs text-muted-foreground">{report.id}</p><StatusBadge status={report.status} /><PriorityBadge priority={report.priority} /></div><h2 className="mt-2 text-base font-semibold text-foreground">{report.title}</h2><div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground"><LocationLabel building={report.building} location={report.location} /><span>Submitted {formatDate(report.submittedAt)}</span><span>Assigned: {assigned?.name ?? "Awaiting assignment"}</span></div>{report.status === "Resolved" && report.resolution && <p className="mt-3 border-l-2 border-status-resolved px-3 text-sm text-muted-foreground">{report.resolution}</p>}</div><Button asChild variant="outline"><Link to="/issues/$issueId" params={{ issueId: report.id }}>View details <ArrowRight /></Link></Button></div></Card>; })}</div>}
  </FacilityShell></ReporterGate>;
}