import { useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  FileText,
  ImagePlus,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";

import { FacilityShell } from "@/components/facility-shell";
import { EmptyState, LocationLabel, PageHeader, PriorityBadge, SectionHeading, SlaBadge, StatusBadge } from "@/components/facility-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useFacilityCare } from "@/context/facilitycare-store";
import {
  currentUser,
  formatDate,
  getSlaInfo,
  issueStatuses,
  priorities,
  type IssueCategory,
  type IssueReport,
  type IssueStatus,
  type Priority,
} from "@/lib/facilitycare";
import { analyzeIssueDraft } from "@/lib/triage";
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
  if (state.role === "student" || state.role === "staff" || state.role === "reporter") return children;
  return <FacilityShell><PageHeader title={title} description="This page is dedicated to campus reporters (students, faculty, and staff)." /><EmptyState title="Reporter Access Required" detail="This section is intended for student, faculty, and staff reporters. Please switch your account to submit and monitor facility tickets." action={<Button asChild><Link to="/login">Switch Account</Link></Button>} /></FacilityShell>;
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

  const triage = useMemo(
    () =>
      analyzeIssueDraft(
        { title, description, building, location, category, priority },
        state.reports,
        state.personnel,
        state.settings.enabledCategories,
      ),
    [title, description, building, location, category, priority, state.reports, state.personnel, state.settings.enabledCategories],
  );

  const updateBuilding = (value: string) => {
    setBuilding(value);
    setLocation(state.locations.find((entry) => entry.building === value)?.room ?? "");
  };

  const applyAllSuggestions = () => {
    let applied = 0;
    if (triage.suggestedCategory) {
      setCategory(triage.suggestedCategory.category);
      applied++;
    }
    if (triage.suggestedPriority) {
      setPriority(triage.suggestedPriority.priority);
      applied++;
    }
    if (applied > 0) toast.success("Applied smart category and priority suggestions");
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
      <div className="mt-5 text-center"><p className="text-xs font-semibold uppercase tracking-widest text-primary">Report received</p><h1 className="mt-2 text-2xl font-semibold text-foreground">Your issue is in the queue</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">The school maintenance team can now review the details, run personnel matching, and track progress toward resolution.</p></div>
      <div className="mt-6 rounded-md border border-border bg-muted/30 p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">Report ID</p><p className="mt-1 font-semibold text-foreground">{submitted.id}</p></div><StatusBadge status={submitted.status} /></div><p className="mt-3 text-sm font-medium text-foreground">{submitted.title}</p><p className="mt-1 text-xs text-muted-foreground">{submitted.category} · {submitted.building}, {submitted.location}</p><div className="mt-3 flex flex-wrap items-center gap-2"><PriorityBadge priority={submitted.priority} /><SlaBadge sla={getSlaInfo(submitted)} /></div><p className="mt-2 text-xs text-muted-foreground">Submitted {formatDate(submitted.submittedAt, true)}</p></div>
      <div className="mt-6 flex flex-col gap-2 sm:flex-row"><Button asChild className="flex-1"><Link to="/issues/$issueId" params={{ issueId: submitted.id }}>Track this report <ArrowRight /></Link></Button><Button asChild variant="outline" className="flex-1"><Link to="/my-reports">View my reports</Link></Button><Button variant="ghost" onClick={() => { setSubmitted(null); setTitle(""); setDescription(""); setCategory(""); setPriority(""); setImage(""); }}>Submit another</Button></div>
    </Card>
  </FacilityShell></ReporterGate>;

  return <ReporterGate title="Report a facility issue"><FacilityShell>
    <div className="mb-5"><Button asChild variant="ghost" size="sm"><Link to="/"><ArrowLeft /> Back to dashboard</Link></Button></div>
    <PageHeader eyebrow="Intelligent reporting support" title="Report a facility issue" description="Describe what needs attention. Live triage detects likely category, safety urgency, duplicate open tickets, and specialist readiness." />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(310px,0.85fr)]">
      <Card className="rounded-lg border-border p-5 shadow-none sm:p-6">
        <form className="space-y-5" onSubmit={submit}>
          <div className="space-y-2"><Label htmlFor="issue-title">Issue title <span className="text-destructive">*</span></Label><Input id="issue-title" maxLength={100} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Broken classroom outlet sparking near desk" required /><p className="text-xs text-muted-foreground">Use a short, specific description of the issue.</p></div>

          <div className="space-y-2">
            <Label htmlFor="issue-description">Description <span className="text-destructive">*</span></Label>
            <Textarea id="issue-description" rows={5} maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Tell us what happened, where it is, and whether anyone may be at risk." required />
            <p className="text-right text-xs text-muted-foreground">{description.length} / 1000</p>
          </div>

          {triage.duplicates.length > 0 && (
            <div className="rounded-md border border-status-pending-foreground/30 bg-status-pending/40 p-4" role="region" aria-label="Possible duplicate reports">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-status-pending-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">Similar active report{triage.duplicates.length > 1 ? "s" : ""} already open</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Check if this issue has already been reported before submitting a duplicate ticket.</p>
                  <div className="mt-2.5 space-y-2">
                    {triage.duplicates.map(({ report, similarity, sameLocation }) => (
                      <div key={report.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">{report.id} · {report.title}</p>
                          <p className="text-muted-foreground">{report.building}, {report.location} · {sameLocation ? "Same room" : `${similarity}% text match`}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={report.status} />
                          <Button asChild variant="outline" size="sm"><Link to="/issues/$issueId" params={{ issueId: report.id }}>Track</Link></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Issue category <span className="text-destructive">*</span></Label>
              {triage.suggestedCategory && category !== triage.suggestedCategory.category && (
                <button
                  type="button"
                  onClick={() => setCategory(triage.suggestedCategory!.category)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/15"
                >
                  <Sparkles className="h-3 w-3" /> Use suggested: {triage.suggestedCategory.category} ({triage.suggestedCategory.confidence}%)
                </button>
              )}
            </div>
            <Select value={category} onValueChange={(value) => setCategory(value as IssueCategory)}><SelectTrigger aria-label="Issue category"><SelectValue placeholder="Choose a category" /></SelectTrigger><SelectContent>{state.settings.enabledCategories.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label>Building <span className="text-destructive">*</span></Label><Select value={building} onValueChange={updateBuilding}><SelectTrigger aria-label="Building"><SelectValue placeholder="Choose a building" /></SelectTrigger><SelectContent>{buildings.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div><div className="space-y-2"><Label>Room / specific location <span className="text-destructive">*</span></Label><Select value={location} onValueChange={setLocation}><SelectTrigger aria-label="Room or specific location"><SelectValue placeholder="Choose a room" /></SelectTrigger><SelectContent>{locations.map((item) => <SelectItem key={item.id} value={item.room}>{item.room}</SelectItem>)}</SelectContent></Select></div></div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Priority <span className="text-destructive">*</span></Label>
              {triage.suggestedPriority && priority !== triage.suggestedPriority.priority && (
                <button
                  type="button"
                  onClick={() => setPriority(triage.suggestedPriority!.priority)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/15"
                >
                  <Sparkles className="h-3 w-3" /> Use suggested: {triage.suggestedPriority.priority}
                </button>
              )}
            </div>
            <Select value={priority} onValueChange={(value) => setPriority(value as Priority)}><SelectTrigger aria-label="Priority"><SelectValue placeholder="Choose a priority" /></SelectTrigger><SelectContent>{priorities.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">Choose urgent only when there is an immediate safety concern.</p>
          </div>

          <div className="space-y-2"><Label htmlFor="issue-image">Upload image (optional)</Label><Input id="issue-image" type="file" accept="image/*" className="h-auto py-2 file:mr-3 file:rounded-sm file:border-0 file:bg-secondary file:px-3 file:py-1 file:text-xs file:font-medium file:text-secondary-foreground" onChange={async (event) => { const file = event.target.files?.[0]; if (file) { try { setImage(await readImage(file)); } catch { toast.error("Could not load the selected image."); } } }} />{image && <div className="mt-2 flex items-center gap-3"><img src={image} alt="Selected issue attachment preview" className="h-16 w-16 rounded-md border border-border object-cover" /><span className="text-xs text-muted-foreground">Image attached to this report</span></div>}</div>
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end"><Button asChild type="button" variant="outline"><Link to="/">Cancel</Link></Button><Button type="submit"><FileText /> Submit report</Button></div>
        </form>
      </Card>

      <aside className="space-y-4">
        <Card className="rounded-lg border-border p-5 shadow-none">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /><h2 className="font-semibold text-foreground">Intelligent triage support</h2></div>
            {(triage.suggestedCategory || triage.suggestedPriority) && (
              <Button type="button" variant="outline" size="sm" onClick={applyAllSuggestions}>Apply all</Button>
            )}
          </div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">Deterministic keyword & hazard analysis helps classify your report accurately before submission.</p>

          <div className="mt-4 space-y-3 border-t border-border pt-4">
            <div>
              <p className="text-xs text-muted-foreground">Detected category</p>
              {triage.suggestedCategory ? (
                <div className="mt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-foreground">{triage.suggestedCategory.category}</span>
                    <Badge variant="secondary">{triage.suggestedCategory.confidence}% confidence</Badge>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {triage.suggestedCategory.matchedKeywords.map((kw) => (
                      <span key={kw} className="rounded-sm bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">“{kw}”</span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">Type an issue title or description to classify automatically.</p>
              )}
            </div>

            <div className="border-t border-border pt-3">
              <p className="text-xs text-muted-foreground">Recommended urgency & SLA</p>
              {triage.suggestedPriority ? (
                <div className="mt-1.5">
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={triage.suggestedPriority.priority} />
                    <span className="text-xs font-medium text-foreground">{triage.estimatedSlaLabel}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{triage.suggestedPriority.reason}</p>
                </div>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">Add more detail to evaluate urgency and target SLA.</p>
              )}
            </div>

            <div className="border-t border-border pt-3">
              <p className="text-xs text-muted-foreground">Personnel readiness preview</p>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-foreground">
                <Users className="h-3.5 w-3.5 text-primary" />
                <span>
                  {triage.specialistPreview.availableCount} available · {triage.specialistPreview.busyCount} busy matching specialist{triage.specialistPreview.availableCount + triage.specialistPreview.busyCount === 1 ? "" : "s"}
                </span>
              </div>
              {triage.specialistPreview.topMatchName && triage.specialistPreview.topMatchScore !== null && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Top candidate preview: <span className="font-medium text-foreground">{triage.specialistPreview.topMatchName}</span> ({triage.specialistPreview.topMatchScore}% fit)
                </p>
              )}
            </div>
          </div>
        </Card>

        <Card className="rounded-lg border-border p-5 shadow-none"><div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /><h2 className="font-semibold text-foreground">Location preview</h2></div><p className="mt-2 text-sm text-muted-foreground">{building || "Select a building"} {location ? `· ${location}` : ""}</p><div className="mt-4 flex min-h-28 items-center justify-center rounded-md border border-dashed border-border bg-muted/40">{image ? <img src={image} alt="Uploaded preview" className="max-h-36 rounded-md object-contain" /> : <div className="text-center"><ImagePlus className="mx-auto h-6 w-6 text-muted-foreground" /><p className="mt-2 text-xs text-muted-foreground">Add a photo to show the issue</p></div>}</div></Card>

        <Card className="rounded-lg border-border p-5 shadow-none"><SectionHeading title="What happens next" /><ol className="space-y-3 text-sm"><li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">1</span><span className="text-muted-foreground">Your report enters the queue with a unique tracking ID and SLA timer.</span></li><li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">2</span><span className="text-muted-foreground">The matching algorithm ranks technicians by skill, availability, workload, and proximity.</span></li><li className="flex gap-3"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">3</span><span className="text-muted-foreground">Track live status steps, add feedback, or reopen if an issue persists.</span></li></ol></Card>
      </aside>
    </div>
  </FacilityShell></ReporterGate>;
}

function stageProgress(status: IssueStatus): number {
  return status === "Pending" ? 25 : status === "Assigned" ? 50 : status === "In Progress" ? 75 : 100;
}

export function MyReportsPage() {
  const { state } = useFacilityCare();
  const user = currentUser(state);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const userReports = useMemo(
    () =>
      state.reports
        .filter((report) => report.reportedById === user.id)
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)),
    [state.reports, user.id],
  );

  const filteredReports = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return userReports.filter(
      (report) =>
        (statusFilter === "all" || report.status === statusFilter) &&
        (!needle ||
          report.id.toLowerCase().includes(needle) ||
          report.title.toLowerCase().includes(needle) ||
          report.building.toLowerCase().includes(needle) ||
          report.location.toLowerCase().includes(needle)),
    );
  }, [userReports, statusFilter, query]);

  return <ReporterGate title="My reports"><FacilityShell>
    <PageHeader eyebrow="Status tracking" title="My reports" description="Track real-time status stages, SLA progress, assigned personnel, and resolution updates." action={<Button asChild><Link to="/report"><Plus /> New report</Link></Button>} />

    <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="all">All ({userReports.length})</TabsTrigger>
          {issueStatuses.map((status) => {
            const count = userReports.filter((r) => r.status === status).length;
            return <TabsTrigger key={status} value={status}>{status} ({count})</TabsTrigger>;
          })}
        </TabsList>
      </Tabs>
      <div className="relative w-full lg:max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ID, title, or room" className="pl-9" aria-label="Search my reports" />
      </div>
    </div>

    {filteredReports.length === 0 ? (
      <Card className="rounded-lg border-border p-5 shadow-none">
        <EmptyState
          title={userReports.length === 0 ? "No reports submitted" : "No matching reports"}
          detail={userReports.length === 0 ? "When you report a facility issue, it will appear here." : "Try clearing your search or selecting another status tab."}
          action={userReports.length === 0 ? <Button asChild><Link to="/report"><Plus /> Report an issue</Link></Button> : <Button variant="outline" onClick={() => { setQuery(""); setStatusFilter("all"); }}>Show all</Button>}
        />
      </Card>
    ) : (
      <div className="space-y-3">
        {filteredReports.map((report) => {
          const assigned = state.personnel.find((person) => person.id === report.assignedPersonnelId);
          const sla = getSlaInfo(report);
          return (
            <Card key={report.id} className="rounded-lg border-border p-4 shadow-none sm:p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-medium text-muted-foreground">{report.id}</p>
                    <StatusBadge status={report.status} />
                    <PriorityBadge priority={report.priority} />
                    <SlaBadge sla={sla} />
                  </div>
                  <h2 className="mt-2 text-base font-semibold text-foreground">{report.title}</h2>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
                    <LocationLabel building={report.building} location={report.location} />
                    <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" />Submitted {formatDate(report.submittedAt)}</span>
                    <span>Assigned: {assigned?.name ?? "Awaiting assignment"}</span>
                  </div>
                  {report.status !== "Rejected" && (
                    <div className="mt-3 max-w-md">
                      <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                        <span>Progress stage</span>
                        <span>{stageProgress(report.status)}%</span>
                      </div>
                      <Progress value={stageProgress(report.status)} className="h-1.5" aria-label={`Status progress ${stageProgress(report.status)}%`} />
                    </div>
                  )}
                  {report.status === "Resolved" && report.resolution && <p className="mt-3 border-l-2 border-status-resolved px-3 text-sm text-muted-foreground">{report.resolution}</p>}
                </div>
                <Button asChild variant="outline"><Link to="/issues/$issueId" params={{ issueId: report.id }}>Track timeline <ArrowRight /></Link></Button>
              </div>
            </Card>
          );
        })}
      </div>
    )}
  </FacilityShell></ReporterGate>;
}
