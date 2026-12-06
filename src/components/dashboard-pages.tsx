import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock3,
  Plus,
  ScrollText,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
  Wand2,
  Wrench,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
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
import {
  AvailabilityBadge,
  EmptyState,
  LocationLabel,
  MetricCard,
  OpenIssueButton,
  PageHeader,
  PersonAvatar,
  PriorityBadge,
  SectionHeading,
  SlaBadge,
  StatusBadge,
} from "@/components/facility-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, formatDate, getSlaInfo, type IssueReport } from "@/lib/facilitycare";

const chartColors = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

function IssueList({ reports, emptyTitle = "No reports yet" }: { reports: IssueReport[]; emptyTitle?: string }) {
  if (reports.length === 0) {
    return <EmptyState title={emptyTitle} detail="New reports will appear here as they are submitted." />;
  }
  return (
    <div className="divide-y divide-border">
      {reports.map((report) => (
        <div key={report.id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/issues/$issueId"
                params={{ issueId: report.id }}
                className="text-sm font-medium text-foreground hover:text-primary"
              >
                {report.title}
              </Link>
              <PriorityBadge priority={report.priority} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>{report.id}</span>
              <LocationLabel building={report.building} location={report.location} />
              <span>{formatDate(report.submittedAt)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <StatusBadge status={report.status} />
            <OpenIssueButton reportId={report.id} />
          </div>
        </div>
      ))}
    </div>
  );
}

function AdminDashboard() {
  const { state, autoMatchAllPending } = useFacilityCare();
  const { reports, personnel } = state;

  const counts = useMemo(
    () => ({
      total: reports.length,
      pending: reports.filter((report) => report.status === "Pending").length,
      pendingUnassigned: reports.filter((report) => report.status === "Pending" && !report.assignedPersonnelId).length,
      assigned: reports.filter((report) => report.status === "Assigned").length,
      progress: reports.filter((report) => report.status === "In Progress").length,
      resolved: reports.filter((report) => report.status === "Resolved").length,
      available: personnel.filter((person) => person.availability === "Available").length,
    }),
    [reports, personnel],
  );

  const categoryData = useMemo(
    () =>
      state.settings.enabledCategories
        .map((category) => ({
          category: category.replace(" and ", " & ").replace(" / ", "/"),
          count: reports.filter((report) => report.category === category).length,
        }))
        .filter((item) => item.count > 0),
    [reports, state.settings.enabledCategories],
  );

  const statusBarData = useMemo(
    () => [
      { status: "Pending", count: counts.pending, fill: "var(--color-chart-3)" },
      { status: "Assigned", count: counts.assigned, fill: "var(--color-chart-4)" },
      { status: "In Progress", count: counts.progress, fill: "var(--color-chart-1)" },
      { status: "Resolved", count: counts.resolved, fill: "var(--color-chart-2)" },
    ],
    [counts],
  );

  const trendData = useMemo(
    () => [
      { month: "Jun", reported: 8, resolved: 7 },
      { month: "Jul", reported: 11, resolved: 10 },
      { month: "Aug", reported: 9, resolved: 8 },
      { month: "Sep", reported: 14, resolved: 12 },
      { month: "Oct", reported: 12, resolved: 11 },
      { month: "Nov", reported: reports.length, resolved: counts.resolved },
    ],
    [reports.length, counts.resolved],
  );

  const recentActivities = useMemo(() => {
    return reports
      .flatMap((report) =>
        report.timeline.map((event, index) => ({
          key: `${report.id}-${index}-${event.at}`,
          reportId: report.id,
          title: report.title,
          ...event,
        })),
      )
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 6);
  }, [reports]);

  const personnelWorkload = useMemo(
    () =>
      personnel
        .map((person) => ({
          person,
          active: reports.filter(
            (report) =>
              report.assignedPersonnelId === person.id &&
              report.status !== "Resolved" &&
              report.status !== "Rejected",
          ).length,
        }))
        .sort((a, b) => a.active - b.active)
        .slice(0, 6),
    [personnel, reports],
  );

  return (
    <>
      <PageHeader
        eyebrow="Campus Operations Overview"
        title="Facility Operations Dashboard"
        description="Monitor reported facility issues, matching readiness, repair status, and maintenance team capacity."
        action={
          <div className="flex flex-wrap items-center gap-2">
            {counts.pendingUnassigned > 0 && (
              <Button variant="outline" onClick={autoMatchAllPending}>
                <Wand2 className="h-4 w-4" /> Auto-match {counts.pendingUnassigned} pending
              </Button>
            )}
            <Button asChild>
              <Link to="/issues">
                <ClipboardList className="h-4 w-4" /> View Issue Reports
              </Link>
            </Button>
          </div>
        }
      />

      {/* 6 KPI Overview Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-3 2xl:grid-cols-6">
        <MetricCard
          label="Total Reported Issues"
          value={counts.total}
          detail="All campus records"
          icon={ClipboardList}
        />
        <MetricCard
          label="Pending Reports"
          value={counts.pending}
          detail="Awaiting assignment"
          icon={Clock3}
          tone="amber"
        />
        <MetricCard
          label="Assigned Issues"
          value={counts.assigned}
          detail="Personnel dispatched"
          icon={Users}
          tone="blue"
        />
        <MetricCard
          label="Issues In Progress"
          value={counts.progress}
          detail="Active repair work"
          icon={Wrench}
          tone="violet"
        />
        <MetricCard
          label="Resolved Issues"
          value={counts.resolved}
          detail="Completed & verified"
          icon={CheckCircle2}
          tone="green"
        />
        <MetricCard
          label="Available Personnel"
          value={counts.available}
          detail={`of ${personnel.length} technicians`}
          icon={Sparkles}
        />
      </div>

      {/* Bento Grid Visualizations: A (Trends), B (Categories Donut), C (Status Bar) */}
      <div className="mt-4 grid gap-3.5 xl:grid-cols-12">
        <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-5">
          <SectionHeading title="Issue Trends" detail="Reported vs. resolved issues (6-month view)" />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ left: -18, right: 10, top: 8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--color-border)" />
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
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="reported"
                  name="Reported"
                  stroke="var(--color-chart-1)"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="var(--color-chart-2)"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-4">
          <SectionHeading title="Issue Categories" detail="Distribution of facility problems" />
          {categoryData.length === 0 ? (
            <EmptyState title="No category data" detail="Reports will be counted as they arrive." />
          ) : (
            <div className="grid h-64 grid-cols-1 items-center gap-3 sm:grid-cols-2">
              <div className="h-48 sm:h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="count"
                      nameKey="category"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell
                          key={entry.category}
                          fill={chartColors[index % chartColors.length]}
                          stroke="var(--color-card)"
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {categoryData.map((item, index) => (
                  <div key={item.category} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-xs"
                        style={{ backgroundColor: chartColors[index % chartColors.length] }}
                      />
                      <span className="truncate">{item.category}</span>
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-3">
          <SectionHeading title="Issue Status Overview" detail="Current workflow breakdown" />
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusBarData} margin={{ left: -20, right: 8, top: 8, bottom: 4 }}>
                <CartesianGrid vertical={false} stroke="var(--color-border)" />
                <XAxis
                  dataKey="status"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: "var(--color-muted-foreground)" }}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                />
                <Tooltip cursor={{ fill: "var(--color-muted)" }} />
                <Bar dataKey="count" name="Issues" radius={[4, 4, 0, 0]}>
                  {statusBarData.map((entry) => (
                    <Cell key={entry.status} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bento Grid Bottom Row: D (Recent Reports Table), E (Recent Activities), F (Personnel Availability) */}
      <div className="mt-4 grid gap-3.5 xl:grid-cols-12">
        <Card className="overflow-hidden rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-7">
          <SectionHeading
            title="Recent Reports"
            detail="Latest facility issues submitted across campus"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to="/issues">
                  All reports <ArrowRight />
                </Link>
              </Button>
            }
          />
          {reports.length === 0 ? (
            <EmptyState title="No reports yet" detail="Submitted issues will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-[13px]">
                <thead className="border-b border-border text-xs font-medium text-muted-foreground">
                  <tr>
                    <th className="pb-2.5 pr-3">ID & Issue</th>
                    <th className="pb-2.5 pr-3">Location</th>
                    <th className="pb-2.5 pr-3">Priority</th>
                    <th className="pb-2.5 pr-3">Status</th>
                    <th className="pb-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reports.slice(0, 5).map((report) => (
                    <tr key={report.id} className="hover:bg-muted/30">
                      <td className="py-3 pr-3">
                        <Link
                          to="/issues/$issueId"
                          params={{ issueId: report.id }}
                          className="font-medium text-foreground hover:text-primary"
                        >
                          {report.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">{report.id}</p>
                      </td>
                      <td className="py-3 pr-3 text-muted-foreground">
                        {report.building} · {report.location}
                      </td>
                      <td className="py-3 pr-3">
                        <PriorityBadge priority={report.priority} />
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge status={report.status} />
                      </td>
                      <td className="py-3 text-right">
                        <Button asChild variant="ghost" size="sm">
                          <Link to="/issues/$issueId" params={{ issueId: report.id }}>
                            Open
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] xl:col-span-5">
          <SectionHeading
            title="Personnel Availability"
            detail="Technician readiness and active workload"
            action={
              <Button asChild size="sm" variant="ghost">
                <Link to="/personnel">
                  Team directory <ArrowRight />
                </Link>
              </Button>
            }
          />
          <div className="divide-y divide-border">
            {personnelWorkload.map(({ person, active }) => (
              <div key={person.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <PersonAvatar name={person.name} size="small" />
                  <div className="min-w-0">
                    <Link
                      to="/personnel/$personId"
                      params={{ personId: person.id }}
                      className="block truncate text-sm font-medium text-foreground hover:text-primary"
                    >
                      {person.name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {person.specialization} · {active}/{person.capacity} tasks
                    </p>
                  </div>
                </div>
                <AvailabilityBadge availability={person.availability} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* E. Recent Activities Timeline */}
      <Card className="mt-4 rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <SectionHeading
          title="Recent Activities"
          detail="Submissions, personnel assignments, status transitions, and resolutions"
          action={
            <Button asChild size="sm" variant="ghost">
              <Link to="/tasks">
                Tracking board <ArrowRight />
              </Link>
            </Button>
          }
        />
        {recentActivities.length === 0 ? (
          <EmptyState title="No activity yet" detail="Status updates will appear here." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {recentActivities.map((event) => (
              <Link
                key={event.key}
                to="/issues/$issueId"
                params={{ issueId: event.reportId }}
                className="flex items-start gap-3 rounded-md border border-border bg-background p-3.5 transition-colors hover:border-primary/40 hover:bg-muted/20"
              >
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-primary">{event.reportId}</span>
                    <StatusBadge status={event.status} />
                  </div>
                  <p className="mt-1 truncate text-sm font-medium text-foreground">{event.title}</p>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{event.note}</p>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {event.actor} · {formatDate(event.at, true)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}

function ReporterDashboard() {
  const { state } = useFacilityCare();
  const user = currentUser(state);
  const [lookupId, setLookupId] = useState("");
  const reports = state.reports.filter((report) => report.reportedById === user.id);
  const trackedMatch = useMemo(() => {
    const needle = lookupId.trim().toLowerCase();
    if (!needle) return null;
    return (
      reports.find(
        (report) =>
          report.id.toLowerCase().includes(needle) || report.title.toLowerCase().includes(needle),
      ) ?? null
    );
  }, [lookupId, reports]);
  const counts = {
    total: reports.length,
    pending: reports.filter((report) => report.status === "Pending").length,
    progress: reports.filter(
      (report) => report.status === "In Progress" || report.status === "Assigned",
    ).length,
    resolved: reports.filter((report) => report.status === "Resolved").length,
  };
  return (
    <>
      <PageHeader
        eyebrow="Campus Issue Portal"
        title={`Welcome, ${user.name.split(" ")[0]}`}
        description="Submit facility reports with intelligent triage support and monitor repair progress in real time."
        action={
          <Button asChild>
            <Link to="/report">
              <Plus /> Report a Facility Issue
            </Link>
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <MetricCard label="My Total Reports" value={counts.total} icon={ClipboardList} />
        <MetricCard label="Pending Review" value={counts.pending} icon={Clock3} tone="amber" />
        <MetricCard label="In Progress" value={counts.progress} icon={Wrench} tone="violet" />
        <MetricCard label="Resolved" value={counts.resolved} icon={CheckCircle2} tone="green" />
      </div>
      <Card className="mt-6 rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground">Quick Status Lookup</p>
            <p className="text-xs text-muted-foreground">
              Enter a report ID (e.g. FC-2026-008) or keyword to inspect live status and SLA.
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              placeholder="Track report ID or title"
              className="pl-9"
              aria-label="Quick status lookup"
            />
          </div>
        </div>
        {lookupId.trim() && (
          <div className="mt-3 border-t border-border pt-3">
            {trackedMatch ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {trackedMatch.id} · {trackedMatch.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {trackedMatch.building}, {trackedMatch.location}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={trackedMatch.status} />
                  <SlaBadge sla={getSlaInfo(trackedMatch)} />
                  <OpenIssueButton reportId={trackedMatch.id} />
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No submitted report matches “{lookupId}”.
              </p>
            )}
          </div>
        )}
      </Card>
      <section className="mt-6">
        <SectionHeading
          title="My Recent Reports"
          detail="Live status updates for your submitted issues"
          action={
            <Button asChild variant="ghost" size="sm">
              <Link to="/my-reports">
                View all <ArrowRight />
              </Link>
            </Button>
          }
        />
        <Card className="rounded-lg border-border px-4 shadow-xs sm:px-5">
          <IssueList reports={reports.slice(0, 4)} emptyTitle="No reports submitted" />
        </Card>
      </section>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card className="flex items-center justify-between gap-4 rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <p className="text-sm font-semibold text-foreground">Something needs attention?</p>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Send a categorized facility report to the maintenance team.
            </p>
          </div>
          <Button asChild size="icon" aria-label="Report a facility issue">
            <Link to="/report">
              <Plus />
            </Link>
          </Button>
        </Card>
        <Card className="flex items-center justify-between gap-4 rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div>
            <p className="text-sm font-semibold text-foreground">Stay informed</p>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Check notifications for assignment and completion updates.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/notifications">
              Open inbox <ArrowRight />
            </Link>
          </Button>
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
      <PageHeader
        eyebrow="Maintenance Workspace"
        title={`Welcome, ${user.name.split(" ")[0]}`}
        description={`${personnel?.specialization ?? "Maintenance personnel"} · Assigned repair work and status tracking.`}
        action={
          <Button asChild>
            <Link to="/tasks">
              <ClipboardCheck /> View Maintenance Tracking
            </Link>
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
        <MetricCard
          label="Assigned Tasks"
          value={reports.length - counts.complete}
          detail="Active workload"
          icon={ClipboardList}
        />
        <MetricCard
          label="Ready to Start"
          value={counts.assigned + counts.pending}
          detail="Awaiting acknowledgment"
          icon={Clock3}
          tone="amber"
        />
        <MetricCard
          label="In Progress"
          value={counts.progress}
          detail="Work underway"
          icon={Wrench}
          tone="violet"
        />
        <MetricCard
          label="Completed"
          value={counts.complete}
          detail="Resolved tasks"
          icon={CheckCircle2}
          tone="green"
        />
      </div>
      <section className="mt-6">
        <SectionHeading
          title="Your Active Tasks"
          detail="Reports assigned to your profile"
          action={
            <Button asChild variant="ghost" size="sm">
              <Link to="/tasks">
                Full task board <ArrowRight />
              </Link>
            </Button>
          }
        />
        <Card className="rounded-lg border-border px-4 shadow-xs sm:px-5">
          <IssueList
            reports={reports.filter((report) => report.status !== "Resolved").slice(0, 4)}
            emptyTitle="You’re all caught up"
          />
        </Card>
      </section>
      <div className="mt-6 rounded-lg border border-border bg-card p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 text-primary" />
          <div>
            <p className="text-sm font-semibold text-foreground">Assignment & Status Workflow</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">
              Acknowledge assigned tasks to move them to In Progress, log progress photos or notes,
              and submit resolution summaries to complete SLA tracking.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function SysAdminDashboard() {
  const { state } = useFacilityCare();
  const activeUsers = state.users.filter((u) => u.active).length;
  const availableTechs = state.personnel.filter((p) => p.availability === "Available").length;
  const weights = state.settings.matchingWeights ?? {
    expertise: 35,
    availability: 25,
    workload: 20,
    location: 10,
    trackRecord: 10,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="System Administration"
        title="System Overview"
        description="Manage campus user accounts, maintenance personnel profiles, facility locations, system settings, and audit logs."
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/logs">
                <ScrollText /> System Logs
              </Link>
            </Button>
            <Button asChild>
              <Link to="/users">
                <Users /> Manage Users
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricCard label="Active accounts" value={activeUsers} detail={`${state.users.length} total registered`} icon={Users} tone="blue" />
        <MetricCard label="Personnel profiles" value={state.personnel.length} detail={`${availableTechs} currently available`} icon={Wrench} tone="green" />
        <MetricCard label="Campus locations" value={state.locations.length} detail={`${state.settings.enabledCategories.length} active categories`} icon={ClipboardList} tone="violet" />
        <MetricCard label="Audit log entries" value={state.systemLogs.length} detail="Live system tracking" icon={ShieldCheck} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <SectionHeading
            title="Recent system audit logs"
            detail="Latest authentication, report, assignment, and configuration events"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to="/logs">
                  View all <ArrowRight />
                </Link>
              </Button>
            }
          />
          <div className="divide-y divide-border">
            {state.systemLogs.slice(0, 6).map((entry) => (
              <div key={entry.id} className="flex items-start justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {entry.action} · <span className="font-mono text-xs text-muted-foreground">{entry.target}</span>
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    {entry.actor} — {entry.details}
                  </p>
                </div>
                <span className="shrink-0 rounded-sm bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                  {entry.category}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="rounded-2xl border-border/85 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <SectionHeading
            title="Matching algorithm configuration"
            detail="Active 5-factor weighting profile"
            action={
              <Button asChild variant="ghost" size="sm">
                <Link to="/settings">
                  <Settings2 /> Configure
                </Link>
              </Button>
            }
          />
          <div className="space-y-3">
            {[
              { label: "Skill & Category Expertise", value: weights.expertise },
              { label: "Technician Availability", value: weights.availability },
              { label: "Active Workload Balance", value: weights.workload },
              { label: "Building Proximity", value: weights.location },
              { label: "Historical Track Record", value: weights.trackRecord },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <span className="w-48 truncate text-xs text-muted-foreground">{item.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${item.value}%` }} />
                </div>
                <span className="w-10 text-right text-xs font-semibold tabular-nums text-foreground">{item.value}%</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { state } = useFacilityCare();
  return (
    <FacilityShell>
      {state.role === "sys_admin" ? (
        <SysAdminDashboard />
      ) : state.role === "admin" ? (
        <AdminDashboard />
      ) : state.role === "maintenance" ? (
        <MaintenanceDashboard />
      ) : (
        <ReporterDashboard />
      )}
    </FacilityShell>
  );
}
