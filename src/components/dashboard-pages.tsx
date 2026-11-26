import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Plus,
  Sparkles,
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
import { EmptyState, LocationLabel, MetricCard, OpenIssueButton, PageHeader, PersonAvatar, SectionHeading, StatusBadge, PriorityBadge } from "@/components/facility-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, formatDate, type IssueReport } from "@/lib/facilitycare";

const chartColors = ["var(--color-chart-1)", "var(--color-chart-2)", "var(--color-chart-3)", "var(--color-chart-4)", "var(--color-chart-5)"];

function IssueList({ reports, emptyTitle = "No reports yet" }: { reports: IssueReport[]; emptyTitle?: string }) {
  if (reports.length === 0) return <EmptyState title={emptyTitle} detail="New reports will appear here as they are submitted." />;
  return (
    <div className="divide-y divide-border">
      {reports.map((report) => (
        <div key={report.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link to="/issues/$issueId" params={{ issueId: report.id }} className="font-medium text-foreground hover:text-primary">{report.title}</Link>
              <PriorityBadge priority={report.priority} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>{report.id}</span><LocationLabel building={report.building} location={report.location} />
              <span>{formatDate(report.submittedAt)}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 self-start sm:self-auto">
            <StatusBadge status={report.status} />
            <OpenIssueButton reportId={report.id} />
          </div>
        </div>
      ))}
    </div>
  );
}

function AdminDashboard() {
  const { state } = useFacilityCare();
  const { reports, personnel } = state;
  const counts = useMemo(() => ({
    total: reports.length,
    pending: reports.filter((report) => report.status === "Pending").length,
    assigned: reports.filter((report) => report.status === "Assigned").length,
    progress: reports.filter((report) => report.status === "In Progress").length,
    resolved: reports.filter((report) => report.status === "Resolved").length,
    available: personnel.filter((person) => person.availability === "Available").length,
  }), [reports, personnel]);
  const categoryData = useMemo(() => state.settings.enabledCategories.map((category) => ({
    category: category.replace(" and ", " & ").replace(" / ", "/"),
    count: reports.filter((report) => report.category === category).length,
  })).filter((item) => item.count > 0), [reports, state.settings.enabledCategories]);
  const statusData = [
    { name: "Pending", value: counts.pending },
    { name: "Assigned", value: counts.assigned },
    { name: "In progress", value: counts.progress },
    { name: "Resolved", value: counts.resolved },
  ].filter((item) => item.value > 0);
  const monthlyData = [
    { month: "Jun", count: 8 }, { month: "Jul", count: 11 }, { month: "Aug", count: 9 },
    { month: "Sep", count: 14 }, { month: "Oct", count: 12 }, { month: "Nov", count: reports.length },
  ];
  const urgentReports = reports.filter((report) => report.priority === "Urgent" || report.priority === "High").slice(0, 4);
  const recentPersonnel = personnel.map((person) => ({
    person,
    active: reports.filter((report) => report.assignedPersonnelId === person.id && report.status !== "Resolved" && report.status !== "Rejected").length,
  })).sort((a, b) => a.active - b.active).slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow="Facility operations · Main campus"
        title="Good morning, Admin"
        description="A clear view of facility requests, team capacity, and what needs attention today."
        action={<Button asChild><Link to="/issues"><ClipboardList className="h-4 w-4" /> Review reports</Link></Button>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
        <MetricCard label="Total reports" value={counts.total} detail="All submitted issues" icon={ClipboardList} />
        <MetricCard label="Pending" value={counts.pending} detail="Awaiting review" icon={Clock3} tone="amber" />
        <MetricCard label="Assigned" value={counts.assigned} detail="Personnel allocated" icon={Users} tone="blue" />
        <MetricCard label="In progress" value={counts.progress} detail="Work underway" icon={Wrench} tone="violet" />
        <MetricCard label="Resolved" value={counts.resolved} detail="Completed requests" icon={CheckCircle2} tone="green" />
        <MetricCard label="Available team" value={counts.available} detail={`of ${personnel.length} personnel`} icon={Sparkles} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card className="rounded-lg border-border p-5 shadow-none xl:col-span-1">
          <SectionHeading title="Reports by category" detail="Current report mix" />
          {categoryData.length === 0 ? <EmptyState title="No category data" detail="Reports will be counted as they arrive." /> : (
            <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryData} margin={{ left: -18, right: 8, top: 8, bottom: 14 }}>
              <CartesianGrid vertical={false} stroke="var(--color-border)" />
              <XAxis dataKey="category" tickLine={false} axisLine={false} interval={0} angle={-24} textAnchor="end" height={55} tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
              <Tooltip cursor={{ fill: "var(--color-muted)" }} />
              <Bar dataKey="count" name="Reports" fill={chartColors[0]} radius={[4, 4, 0, 0]} />
            </BarChart></ResponsiveContainer></div>
          )}
        </Card>
        <Card className="rounded-lg border-border p-5 shadow-none xl:col-span-1">
          <SectionHeading title="Status distribution" detail="Open and completed issues" />
          {statusData.length === 0 ? <EmptyState title="No status data" detail="No reports are available yet." /> : (
            <div className="grid h-64 grid-cols-2 items-center gap-2">
              <div className="h-56"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius={54} outerRadius={84} paddingAngle={3}>
                {statusData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} stroke="var(--color-card)" />)}
              </Pie><Tooltip /></PieChart></ResponsiveContainer></div>
              <div className="space-y-3">{statusData.map((item, index) => <div key={item.name} className="flex items-center justify-between gap-2 text-xs"><span className="flex items-center gap-2 text-muted-foreground"><span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: chartColors[index % chartColors.length] }} />{item.name}</span><span className="font-semibold tabular-nums text-foreground">{item.value}</span></div>)}</div>
            </div>
          )}
        </Card>
        <Card className="rounded-lg border-border p-5 shadow-none xl:col-span-1">
          <SectionHeading title="Monthly reports" detail="Reports received · last 6 months" />
          <div className="h-64"><ResponsiveContainer width="100%" height="100%"><LineChart data={monthlyData} margin={{ left: -18, right: 8, top: 12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--color-border)" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }} />
            <Tooltip /><Line type="monotone" dataKey="count" name="Reports" stroke={chartColors[1]} strokeWidth={3} dot={{ r: 3, fill: chartColors[1] }} activeDot={{ r: 5 }} />
          </LineChart></ResponsiveContainer></div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        <section>
          <SectionHeading title="Recent issue reports" detail="Latest activity from across the campus" action={<Button asChild variant="ghost" size="sm"><Link to="/issues">All reports <ArrowRight /></Link></Button>} />
          <Card className="rounded-lg border-border px-4 shadow-none sm:px-5"><IssueList reports={reports.slice(0, 5)} /></Card>
        </section>
        <section>
          <SectionHeading title="Priority attention" detail="Urgent and high-priority issues" action={<AlertTriangle className="h-4 w-4 text-status-rejected-foreground" />} />
          <Card className="rounded-lg border-border px-4 shadow-none sm:px-5">
            {urgentReports.length === 0 ? <EmptyState title="No high-priority issues" detail="The campus has no urgent or high-priority reports." /> : <div className="divide-y divide-border">{urgentReports.map((report) => <div key={report.id} className="flex items-start justify-between gap-3 py-4"><div className="min-w-0"><Link to="/issues/$issueId" params={{ issueId: report.id }} className="font-medium text-foreground hover:text-primary">{report.title}</Link><p className="mt-1 text-xs text-muted-foreground">{report.building} · {report.location}</p></div><PriorityBadge priority={report.priority} /></div>)}</div>}
          </Card>
          <div className="mt-6">
            <SectionHeading title="Team availability" detail="Open workload by person" action={<Button asChild size="sm" variant="ghost"><Link to="/personnel">Team list <ArrowRight /></Link></Button>} />
            <Card className="rounded-lg border-border px-4 shadow-none sm:px-5">
              <div className="divide-y divide-border">{recentPersonnel.map(({ person, active }) => <div key={person.id} className="flex items-center gap-3 py-3"><PersonAvatar name={person.name} size="small" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-foreground">{person.name}</p><p className="truncate text-xs text-muted-foreground">{person.specialization}</p></div><div className="text-right"><p className="text-xs font-medium text-foreground">{active} active</p><p className={`mt-0.5 text-[11px] ${person.availability === "Available" ? "text-status-resolved-foreground" : person.availability === "Busy" ? "text-status-pending-foreground" : "text-muted-foreground"}`}>{person.availability}</p></div></div>)}</div>
            </Card>
          </div>
        </section>
      </div>
    </>
  );
}

function ReporterDashboard() {
  const { state } = useFacilityCare();
  const user = currentUser(state);
  const reports = state.reports.filter((report) => report.reportedById === user.id);
  const counts = {
    total: reports.length,
    pending: reports.filter((report) => report.status === "Pending").length,
    progress: reports.filter((report) => report.status === "In Progress" || report.status === "Assigned").length,
    resolved: reports.filter((report) => report.status === "Resolved").length,
  };
  return (
    <>
      <PageHeader eyebrow="Your campus requests" title={`Welcome, ${user.name.split(" ")[0]}`} description="Follow your facility reports from submission through resolution."
        action={<Button asChild><Link to="/report"><Plus /> Report a facility issue</Link></Button>} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard label="My total reports" value={counts.total} icon={ClipboardList} />
        <MetricCard label="Pending" value={counts.pending} icon={Clock3} tone="amber" />
        <MetricCard label="In progress" value={counts.progress} icon={Wrench} tone="violet" />
        <MetricCard label="Resolved" value={counts.resolved} icon={CheckCircle2} tone="green" />
      </div>
      <section className="mt-7">
        <SectionHeading title="My recent reports" detail="Status updates from your submitted issues" action={<Button asChild variant="ghost" size="sm"><Link to="/my-reports">View all <ArrowRight /></Link></Button>} />
        <Card className="rounded-lg border-border px-4 shadow-none sm:px-5"><IssueList reports={reports.slice(0, 4)} emptyTitle="No reports submitted" /></Card>
      </section>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card className="flex items-center justify-between gap-4 rounded-lg border-border p-5 shadow-none">
          <div><p className="text-sm font-semibold text-foreground">Something needs attention?</p><p className="mt-1 text-sm text-muted-foreground">Send a request to the school maintenance team.</p></div>
          <Button asChild size="icon" aria-label="Report a facility issue"><Link to="/report"><Plus /></Link></Button>
        </Card>
        <Card className="flex items-center justify-between gap-4 rounded-lg border-border p-5 shadow-none">
          <div><p className="text-sm font-semibold text-foreground">Stay informed</p><p className="mt-1 text-sm text-muted-foreground">Check notifications for changes to your reports.</p></div>
          <Button asChild variant="outline" size="sm"><Link to="/notifications">Open inbox <ArrowRight /></Link></Button>
        </Card>
      </div>
    </>
  );
}

function MaintenanceDashboard() {
  const { state } = useFacilityCare();
  const user = currentUser(state);
  const personnelId = user.personnelId;
  const personnel = state.personnel.find((member) => member.id === personnelId);
  const reports = state.reports.filter((report) => report.assignedPersonnelId === personnelId);
  const counts = {
    assigned: reports.filter((report) => report.status === "Assigned").length,
    progress: reports.filter((report) => report.status === "In Progress").length,
    complete: reports.filter((report) => report.status === "Resolved").length,
    pending: reports.filter((report) => report.status === "Pending").length,
  };
  return (
    <>
      <PageHeader eyebrow="Maintenance workspace" title={`Welcome, ${user.name.split(" ")[0]}`} description={`${personnel?.specialization ?? "Maintenance personnel"} · Your assigned work and current progress.`}
        action={<Button asChild><Link to="/tasks"><ClipboardCheck /> View assigned tasks</Link></Button>} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <MetricCard label="Assigned tasks" value={reports.length - counts.complete} detail="Active workload" icon={ClipboardList} />
        <MetricCard label="Pending" value={counts.assigned + counts.pending} detail="Ready to start" icon={Clock3} tone="amber" />
        <MetricCard label="In progress" value={counts.progress} detail="Work underway" icon={Wrench} tone="violet" />
        <MetricCard label="Completed" value={counts.complete} detail="Resolved tasks" icon={CheckCircle2} tone="green" />
      </div>
      <section className="mt-7">
        <SectionHeading title="Your active tasks" detail="Reports assigned to your account only" action={<Button asChild variant="ghost" size="sm"><Link to="/tasks">Task list <ArrowRight /></Link></Button>} />
        <Card className="rounded-lg border-border px-4 shadow-none sm:px-5"><IssueList reports={reports.filter((report) => report.status !== "Resolved").slice(0, 4)} emptyTitle="You’re all caught up" /></Card>
      </section>
      <div className="mt-6 rounded-lg border border-border bg-muted/40 p-5">
        <div className="flex items-start gap-3"><Sparkles className="mt-0.5 h-5 w-5 text-primary" /><div><p className="font-semibold text-foreground">Assignment workspace</p><p className="mt-1 text-sm leading-6 text-muted-foreground">Acknowledge an assignment, add progress notes, and record resolution details from your task list.</p></div></div>
      </div>
    </>
  );
}

export function DashboardPage() {
  const { state } = useFacilityCare();
  return <FacilityShell>{state.role === "admin" ? <AdminDashboard /> : state.role === "maintenance" ? <MaintenanceDashboard /> : <ReporterDashboard />}</FacilityShell>;
}