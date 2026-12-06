import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock3, MapPin, Search, Wrench } from "lucide-react";

import { FacilityShell, RoleGuard } from "@/components/facility-shell";
import { EmptyState, PageHeader, PriorityBadge, SlaBadge, StatusBadge } from "@/components/facility-ui";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, formatDate, getSlaInfo } from "@/lib/facilitycare";

export function TasksPage() {
  const { state, updateStatus } = useFacilityCare();
  const user = currentUser(state);
  const personnelId = user.personnelId;
  const personnel = state.personnel.find((person) => person.id === personnelId);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  const tasks = useMemo(
    () =>
      state.reports
        .filter((report) => report.assignedPersonnelId === personnelId)
        .sort((first, second) => {
          const priority = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
          return priority[first.priority] - priority[second.priority] || second.submittedAt.localeCompare(first.submittedAt);
        }),
    [state.reports, personnelId],
  );

  const filteredTasks = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tasks.filter(
      (task) =>
        (statusFilter === "all" || task.status === statusFilter) &&
        (!needle ||
          task.id.toLowerCase().includes(needle) ||
          task.title.toLowerCase().includes(needle) ||
          task.building.toLowerCase().includes(needle) ||
          task.location.toLowerCase().includes(needle)),
    );
  }, [tasks, statusFilter, query]);

  const openCount = tasks.filter((task) => task.status !== "Resolved" && task.status !== "Rejected").length;

  return (
    <RoleGuard allowed={["maintenance"]}>
    <FacilityShell>
      <PageHeader
        eyebrow={`${personnel?.specialization ?? "Maintenance team"} · ${personnel?.employeeId ?? ""}`}
        title="Assigned tasks"
        description="Your account only shows work assigned to you. Track SLA deadlines, accept tasks, and submit resolutions."
      />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Total assigned</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{tasks.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Open tasks</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">{openCount}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">In progress</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {tasks.filter((task) => task.status === "In Progress").length}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Completed</p>
          <p className="mt-1 text-2xl font-semibold text-foreground">
            {tasks.filter((task) => task.status === "Resolved").length}
          </p>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {(["all", "Assigned", "In Progress", "Resolved"] as const).map((item) => {
          const active = statusFilter === item;
          const count = item === "all" ? tasks.length : tasks.filter((t) => t.status === item).length;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setStatusFilter(item)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              <span>{item === "all" ? "All" : item}</span>
              <span className={`rounded-sm px-1.5 py-0.2 text-[10px] tabular-nums ${active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, title, or room..."
            className="h-8 bg-card pl-8 text-xs"
            aria-label="Search assigned tasks"
          />
        </div>
        <p className="text-xs text-muted-foreground">{filteredTasks.length} of {tasks.length} tasks</p>
      </div>

      <Card className="overflow-hidden rounded-2xl border-border/85 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        {filteredTasks.length === 0 ? (
          <div className="p-5">
            <EmptyState
              title={tasks.length === 0 ? "No tasks assigned" : "No matching tasks"}
              detail={
                tasks.length === 0
                  ? "New assignments will appear here when a report is matched to your account."
                  : "Try clearing your search or selecting another status."
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">Task</th>
                  <th className="px-3.5 py-2.5 font-medium">Location</th>
                  <th className="px-3.5 py-2.5 font-medium">Priority</th>
                  <th className="px-3.5 py-2.5 font-medium">Status</th>
                  <th className="px-3.5 py-2.5 font-medium">SLA</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTasks.map((task) => {
                  const sla = getSlaInfo(task);
                  return (
                    <tr key={task.id} className="align-middle transition-colors hover:bg-muted/30">
                      <td className="max-w-[260px] px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <Link
                            to="/issues/$issueId"
                            params={{ issueId: task.id }}
                            className="shrink-0 rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-primary hover:underline"
                          >
                            {task.id}
                          </Link>
                          <Link
                            to="/issues/$issueId"
                            params={{ issueId: task.id }}
                            className="truncate text-sm font-medium text-foreground hover:text-primary"
                          >
                            {task.title}
                          </Link>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {task.category} · Reported {formatDate(task.submittedAt)}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {task.building} · {task.location}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <PriorityBadge priority={task.priority} />
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5">
                        <StatusBadge status={task.status} />
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-2.5">
                        <SlaBadge sla={sla} />
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {task.status === "Assigned" && (
                            <Button
                              size="sm"
                              className="h-7 px-2.5 text-xs"
                              onClick={() => updateStatus(task.id, "In Progress", "Assignment acknowledged; work has started.")}
                            >
                              <Wrench className="h-3 w-3" /> Accept & start
                            </Button>
                          )}
                          <Button asChild variant={task.status === "In Progress" ? "default" : "outline"} size="sm" className="h-7 px-2.5 text-xs">
                            <Link to="/issues/$issueId" params={{ issueId: task.id }}>
                              {task.status === "In Progress" ? "Update" : task.status === "Resolved" ? "View" : "Details"}
                              <ArrowRight className="h-3 w-3" />
                            </Link>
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
      <div className="mt-6 flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-4">
        <Clock3 className="mt-0.5 h-4 w-4 text-primary" />
        <div>
          <p className="text-sm font-semibold text-foreground">Keep task records current</p>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            Acknowledging work moves the task to In Progress. Add notes and a resolution description from its details
            page.
          </p>
        </div>
      </div>
    </FacilityShell>
    </RoleGuard>
  );
}
