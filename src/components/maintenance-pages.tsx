import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock3, MapPin, Search, Wrench } from "lucide-react";

import { FacilityShell } from "@/components/facility-shell";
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

  if (state.role !== "maintenance") {
    return (
      <FacilityShell>
        <PageHeader title="Assigned tasks" description="Maintenance engineering personnel manage assigned work orders here." />
        <EmptyState
          title="Maintenance Engineering Access Required"
          detail="This work order workspace is restricted to authorized maintenance engineering technicians. Sign in with a technician profile to manage your assigned tasks."
          action={
            <Button asChild>
              <Link to="/login">Switch Account</Link>
            </Button>
          }
        />
      </FacilityShell>
    );
  }

  const openCount = tasks.filter((task) => task.status !== "Resolved" && task.status !== "Rejected").length;

  return (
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

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList className="flex-wrap">
            <TabsTrigger value="all">All ({tasks.length})</TabsTrigger>
            <TabsTrigger value="Assigned">Assigned ({tasks.filter((t) => t.status === "Assigned").length})</TabsTrigger>
            <TabsTrigger value="In Progress">
              In Progress ({tasks.filter((t) => t.status === "In Progress").length})
            </TabsTrigger>
            <TabsTrigger value="Resolved">Resolved ({tasks.filter((t) => t.status === "Resolved").length})</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full lg:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, title, or room"
            className="pl-9"
            aria-label="Search assigned tasks"
          />
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <Card className="rounded-lg border-border p-5 shadow-none">
          <EmptyState
            title={tasks.length === 0 ? "No tasks assigned" : "No matching tasks"}
            detail={
              tasks.length === 0
                ? "New assignments will appear here when a report is matched to your account."
                : "Try clearing your search or selecting another status tab."
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => {
            const sla = getSlaInfo(task);
            return (
              <Card key={task.id} className="rounded-lg border-border p-4 shadow-none sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-muted-foreground">{task.id}</span>
                      <StatusBadge status={task.status} />
                      <PriorityBadge priority={task.priority} />
                      <SlaBadge sla={sla} />
                      {task.assignmentMeta && (
                        <span className="rounded-sm bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                          {task.assignmentMeta.score}% match
                        </span>
                      )}
                    </div>
                    <Link
                      to="/issues/$issueId"
                      params={{ issueId: task.id }}
                      className="mt-2 inline-block text-lg font-semibold text-foreground hover:text-primary"
                    >
                      {task.title}
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground">{task.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {task.building} · {task.location}
                      </span>
                      <span>Reported {formatDate(task.submittedAt)}</span>
                      <span>Category: {task.category}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {task.status === "Assigned" && (
                      <Button
                        onClick={() => updateStatus(task.id, "In Progress", "Assignment acknowledged; work has started.")}
                      >
                        <Wrench /> Accept & start
                      </Button>
                    )}
                    {task.status === "In Progress" && (
                      <Button asChild>
                        <Link to="/issues/$issueId" params={{ issueId: task.id }}>
                          Update progress <ArrowRight />
                        </Link>
                      </Button>
                    )}
                    {task.status !== "In Progress" && (
                      <Button asChild variant="outline">
                        <Link to="/issues/$issueId" params={{ issueId: task.id }}>
                          {task.status === "Resolved" ? "View completion" : "View details"}
                          <ArrowRight />
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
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
  );
}
