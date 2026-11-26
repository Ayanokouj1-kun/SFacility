import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Clock3, ClipboardList, MapPin, Wrench } from "lucide-react";

import { FacilityShell } from "@/components/facility-shell";
import { EmptyState, PageHeader, PriorityBadge, SectionHeading, StatusBadge } from "@/components/facility-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, formatDate } from "@/lib/facilitycare";

export function TasksPage() {
  const { state, updateStatus } = useFacilityCare();
  const user = currentUser(state);
  const personnelId = user.personnelId;
  const personnel = state.personnel.find((person) => person.id === personnelId);
  const tasks = state.reports.filter((report) => report.assignedPersonnelId === personnelId).sort((first, second) => {
    const priority = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
    return priority[first.priority] - priority[second.priority] || second.submittedAt.localeCompare(first.submittedAt);
  });
  if (state.role !== "maintenance") return <FacilityShell><PageHeader title="Assigned tasks" description="Maintenance personnel can manage their assigned work here." /><EmptyState title="Maintenance account required" detail="Switch to the maintenance personnel demo account to view assigned tasks." action={<Button asChild><Link to="/">Return to dashboard</Link></Button>} /></FacilityShell>;
  const openCount = tasks.filter((task) => task.status !== "Resolved" && task.status !== "Rejected").length;
  return <FacilityShell>
    <PageHeader eyebrow={`${personnel?.specialization ?? "Maintenance team"} · ${personnel?.employeeId ?? ""}`} title="Assigned tasks" description="Your account only shows work assigned to you. Open a report to add progress notes or submit a resolution." />
    <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4"><div className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Total assigned</p><p className="mt-1 text-2xl font-semibold text-foreground">{tasks.length}</p></div><div className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Open tasks</p><p className="mt-1 text-2xl font-semibold text-foreground">{openCount}</p></div><div className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">In progress</p><p className="mt-1 text-2xl font-semibold text-foreground">{tasks.filter((task) => task.status === "In Progress").length}</p></div><div className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Completed</p><p className="mt-1 text-2xl font-semibold text-foreground">{tasks.filter((task) => task.status === "Resolved").length}</p></div></div>
    {tasks.length === 0 ? <Card className="rounded-lg border-border p-5 shadow-none"><EmptyState title="No tasks assigned" detail="New assignments will appear here when a report is assigned to your account." /></Card> : <div className="space-y-3">{tasks.map((task) => <Card key={task.id} className="rounded-lg border-border p-4 shadow-none sm:p-5"><div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-medium text-muted-foreground">{task.id}</span><StatusBadge status={task.status} /><PriorityBadge priority={task.priority} /></div><Link to="/issues/$issueId" params={{ issueId: task.id }} className="mt-2 inline-block text-lg font-semibold text-foreground hover:text-primary">{task.title}</Link><p className="mt-1 text-sm text-muted-foreground">{task.description}</p><div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{task.building} · {task.location}</span><span>Reported {formatDate(task.submittedAt)}</span><span>Category: {task.category}</span></div></div><div className="flex flex-wrap gap-2">{task.status === "Assigned" && <Button onClick={() => updateStatus(task.id, "In Progress", "Assignment acknowledged; work has started.")}><Wrench /> Accept & start</Button>}{task.status === "In Progress" && <Button asChild><Link to="/issues/$issueId" params={{ issueId: task.id }}>Update progress <ArrowRight /></Link></Button>}{task.status !== "In Progress" && <Button asChild variant="outline"><Link to="/issues/$issueId" params={{ issueId: task.id }}>{task.status === "Resolved" ? "View completion" : "View details"}<ArrowRight /></Link></Button>}</div></div></Card>)}</div>}
    <div className="mt-6 flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-4"><Clock3 className="mt-0.5 h-4 w-4 text-primary" /><div><p className="text-sm font-semibold text-foreground">Keep task records current</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Acknowledging work moves the task to In Progress. Add notes and a resolution description from its details page.</p></div></div>
  </FacilityShell>;
}