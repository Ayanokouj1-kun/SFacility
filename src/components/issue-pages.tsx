import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  Ban,
  CalendarDays,
  Check,
  CircleDot,
  Clock3,
  Eye,
  FileText,
  Filter,
  GitBranch,
  Image as ImageIcon,
  MapPin,
  Maximize2,
  MessageSquareText,
  Pencil,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  UserRound,
  Wand2,
  Wrench,
} from "lucide-react";

import { FacilityShell, RoleGuard } from "@/components/facility-shell";
import {
  AvailabilityBadge,
  CircularScoreGauge,
  EmptyState,
  LocationLabel,
  PageHeader,
  PersonAvatar,
  PriorityBadge,
  SectionHeading,
  SlaBadge,
  StatusBadge,
  TableSkeleton,
} from "@/components/facility-ui";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { useFacilityCare } from "@/context/facilitycare-store";
import {
  currentUser,
  defaultMatchingWeights,
  formatDate,
  getSlaInfo,
  issueCategories,
  issueStatuses,
  priorities,
  type IssueReport,
  type IssueStatus,
  type MatchingWeights,
  type Priority,
} from "@/lib/facilitycare";
import {
  getPersonnelMatches,
  matchingPresets,
  normalizeWeights,
  type MatchingPresetId,
  type PersonnelMatch,
} from "@/lib/matching";
import { toast } from "sonner";

function FilterSelect({
  label,
  value,
  values,
  onChange,
}: {
  label: string;
  value: string;
  values: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-8 min-w-[125px] bg-background text-xs" aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All {label.toLowerCase()}</SelectItem>
        {values.map((item) => (
          <SelectItem key={item} value={item}>
            {item}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function MatchScoreCard({
  match,
  reportId,
  rank,
  expanded,
  onSelect,
  onAssign,
}: {
  match: PersonnelMatch;
  reportId: string;
  rank: number;
  expanded?: boolean;
  onSelect?: () => void;
  onAssign?: () => void;
}) {
  const { personnel, breakdown, eligible, activeTasks, matchedSkills, reasons, warnings } = match;
  const isTopPick = rank === 1 && eligible;
  const showExpanded = expanded ?? isTopPick;

  if (!showExpanded) {
    return (
      <div
        role={onSelect ? "button" : undefined}
        tabIndex={onSelect ? 0 : undefined}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (onSelect && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onSelect();
          }
        }}
        className={`flex flex-col gap-2.5 rounded-lg border p-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${
          onSelect ? "cursor-pointer" : ""
        } ${
          eligible
            ? "border-border bg-card hover:border-primary/50 hover:bg-primary/[0.02]"
            : "border-border/60 bg-muted/20 opacity-75 hover:border-border"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold tabular-nums text-muted-foreground">
            #{rank}
          </span>
          <PersonAvatar name={personnel.name} size="small" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-sm font-medium text-foreground">{personnel.name}</span>
              <AvailabilityBadge availability={personnel.availability} />
              {!eligible && (
                <Badge variant="outline" className="h-5 px-1.5 text-[10px] text-muted-foreground">
                  Ineligible
                </Badge>
              )}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {personnel.specialization} · {personnel.baseLocation} · {activeTasks}/{personnel.capacity} tasks
            </p>
            <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] tabular-nums text-muted-foreground">
              <span>Exp <strong className="text-foreground">{breakdown.expertise}%</strong></span>
              <span>Avail <strong className="text-foreground">{breakdown.availability}%</strong></span>
              <span>Load <strong className="text-foreground">{breakdown.workload}%</strong></span>
              <span>Loc <strong className="text-foreground">{breakdown.location}%</strong></span>
              <span>Track <strong className="text-foreground">{breakdown.trackRecord}%</strong></span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2.5 sm:justify-end">
          <div className="text-right">
            <span className="text-base font-bold tabular-nums text-foreground">{breakdown.total}%</span>
            <p className="text-[10px] text-muted-foreground">match</p>
          </div>
          {onAssign && (
            <Button
              size="sm"
              variant={eligible ? "outline" : "ghost"}
              className="h-8 px-2.5 text-xs"
              onClick={(e) => {
                e.stopPropagation();
                onAssign();
              }}
            >
              <Check className="h-3.5 w-3.5" /> {eligible ? "Assign" : "Override"}
            </Button>
          )}
        </div>
        <span className="sr-only">Recommendation for {reportId}</span>
      </div>
    );
  }

  const factors = [
    { label: "Expertise", value: breakdown.expertise },
    { label: "Availability", value: breakdown.availability },
    { label: "Workload", value: breakdown.workload },
    { label: "Location", value: breakdown.location },
    { label: "Track record", value: breakdown.trackRecord },
  ];

  return (
    <div className="rounded-lg border border-primary/50 bg-primary/[0.03] p-4 shadow-xs">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div className="flex min-w-0 items-start gap-3">
          <PersonAvatar name={personnel.name} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="border-transparent bg-primary px-2 py-0.5 text-[11px] text-primary-foreground">
                {isTopPick ? "#1 Best Match" : `#${rank} Selected`}
              </Badge>
              <p className="text-base font-semibold text-foreground">{personnel.name}</p>
              <AvailabilityBadge availability={personnel.availability} />
              {!eligible && (
                <Badge variant="outline" className="h-5 px-1.5 text-[10px] text-muted-foreground">
                  Ineligible
                </Badge>
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {personnel.specialization} · {personnel.baseLocation} · {activeTasks}/{personnel.capacity} active tasks
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 self-end sm:self-start">
          <CircularScoreGauge score={breakdown.total} size={54} />
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5 rounded-md border border-border/70 bg-background/80 p-3 sm:grid-cols-5">
        {factors.map((factor) => (
          <div key={factor.label} className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">{factor.label}</span>
              <span className="font-semibold tabular-nums text-foreground">{factor.value}%</span>
            </div>
            <Progress value={factor.value} className="h-1" aria-label={factor.label} />
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {matchedSkills.map((skill) => (
            <span
              key={skill}
              className="rounded-sm bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground"
            >
              {skill}
            </span>
          ))}
          {reasons[0] && (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Check className="h-3 w-3 text-primary" /> {reasons[0]}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="h-7 px-2 text-xs">
            <Link to="/personnel/$personId" params={{ personId: personnel.id }}>
              Profile <ArrowRight className="h-3 w-3" />
            </Link>
          </Button>
          {onAssign && (
            <Button
              size="sm"
              variant={eligible ? "default" : "outline"}
              className="h-7 px-3 text-xs"
              onClick={onAssign}
            >
              <Check className="h-3.5 w-3.5" /> {eligible ? `Assign to ${reportId}` : "Override & assign"}
            </Button>
          )}
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="mt-2.5 space-y-1 rounded-md bg-status-pending/40 px-3 py-1.5 text-[11px] text-status-pending-foreground">
          {warnings.map((warning) => (
            <p key={warning} className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>{warning}</span>
            </p>
          ))}
        </div>
      )}
      <span className="sr-only">Recommendation for {reportId}</span>
    </div>
  );
}

type SortKey = "newest" | "oldest" | "title" | "priority" | "status";
const priorityRank: Record<Priority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 };

export function IssueListPage() {
  const { state, ready, deleteReport, updateReport, autoMatchAllPending } = useFacilityCare();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [priority, setPriority] = useState("all");
  const [status, setStatus] = useState("all");
  const [buildingFilter, setBuildingFilter] = useState("all");
  const [dateRange, setDateRange] = useState("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<IssueReport | null>(null);
  const [deletingReport, setDeletingReport] = useState<IssueReport | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const pageSize = 6;
  const isAdmin = state.role === "admin";
  const pendingUnassignedCount = state.reports.filter(
    (report) => report.status === "Pending" && !report.assignedPersonnelId,
  ).length;
  const buildings = useMemo(
    () => [...new Set(state.locations.map((loc) => loc.building))],
    [state.locations],
  );

  const filteredReports = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const cutoff =
      dateRange === "7 days"
        ? Date.now() - 7 * 86400000
        : dateRange === "30 days"
          ? Date.now() - 30 * 86400000
          : 0;
    return state.reports
      .filter((report) => {
        return (
          (!needle ||
            report.title.toLowerCase().includes(needle) ||
            report.id.toLowerCase().includes(needle) ||
            report.building.toLowerCase().includes(needle) ||
            report.location.toLowerCase().includes(needle)) &&
          (category === "all" || report.category === category) &&
          (priority === "all" || report.priority === priority) &&
          (status === "all" || report.status === status) &&
          (buildingFilter === "all" || report.building === buildingFilter) &&
          (!cutoff || new Date(report.submittedAt).getTime() >= cutoff)
        );
      })
      .sort((first, second) => {
        if (sort === "oldest") return first.submittedAt.localeCompare(second.submittedAt);
        if (sort === "title") return first.title.localeCompare(second.title);
        if (sort === "priority") return priorityRank[first.priority] - priorityRank[second.priority];
        if (sort === "status") return first.status.localeCompare(second.status);
        return second.submittedAt.localeCompare(first.submittedAt);
      });
  }, [state.reports, query, category, priority, status, buildingFilter, dateRange, sort]);

  const pageCount = Math.max(1, Math.ceil(filteredReports.length / pageSize));
  const visibleReports = filteredReports.slice((page - 1) * pageSize, page * pageSize);
  const hasActiveFilters =
    Boolean(query.trim()) ||
    category !== "all" ||
    priority !== "all" ||
    status !== "all" ||
    buildingFilter !== "all" ||
    dateRange !== "all";

  const statusCounts = useMemo(
    () => ({
      all: state.reports.length,
      Pending: state.reports.filter((r) => r.status === "Pending").length,
      Assigned: state.reports.filter((r) => r.status === "Assigned").length,
      "In Progress": state.reports.filter((r) => r.status === "In Progress").length,
      Resolved: state.reports.filter((r) => r.status === "Resolved").length,
      Rejected: state.reports.filter((r) => r.status === "Rejected").length,
    }),
    [state.reports],
  );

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
    <RoleGuard allowed={["admin"]}>
    <FacilityShell>
      <PageHeader
        title="Issue Reports"
        description="Search, filter, and assign reported campus facility issues."
        action={
          pendingUnassignedCount > 0 ? (
            <Button size="sm" onClick={autoMatchAllPending}>
              <Wand2 className="h-3.5 w-3.5" /> Auto-match {pendingUnassignedCount} pending
            </Button>
          ) : undefined
        }
      />

      {/* Unified filter & status bar */}
      <div className="mb-4 rounded-lg border border-border bg-card p-3">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search ID, title, or room..."
              className="h-8 bg-background pl-8 text-xs"
              aria-label="Search reports"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FilterSelect
              label="Priority"
              value={priority}
              values={priorities}
              onChange={(v) => {
                setPriority(v);
                setPage(1);
              }}
            />
            <FilterSelect
              label="Category"
              value={category}
              values={[...new Set([...issueCategories, ...(state.settings.customCategories ?? []), ...state.settings.enabledCategories])]}
              onChange={(v) => {
                setCategory(v);
                setPage(1);
              }}
            />
            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger className="h-8 w-36 bg-background text-xs" aria-label="Sort reports">
                <ArrowDownUp className="mr-1 h-3 w-3" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="priority">Urgent first</SelectItem>
                <SelectItem value="status">Status A–Z</SelectItem>
                <SelectItem value="title">Title A–Z</SelectItem>
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                  setPriority("all");
                  setStatus("all");
                  setBuildingFilter("all");
                  setDateRange("all");
                  setPage(1);
                }}
              >
                <RotateCcw className="mr-1 h-3 w-3" /> Reset
              </Button>
            )}
            <span className="ml-auto hidden text-xs tabular-nums text-muted-foreground xl:inline-block">
              {filteredReports.length} of {state.reports.length}
            </span>
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
          {(["all", ...issueStatuses] as const).map((item) => {
            const active = status === item;
            const count = statusCounts[item];
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setStatus(item);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                }`}
              >
                <span>{item === "all" ? "All" : item}</span>
                <span
                  className={`rounded-sm px-1.5 py-0.2 text-[10px] tabular-nums ${
                    active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <Card className="overflow-hidden rounded-lg border-border shadow-none">
        {!ready ? (
          <TableSkeleton rows={6} />
        ) : visibleReports.length === 0 ? (
          <EmptyState
            title="No matching reports"
            detail="Try clearing a filter or using a broader search."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                  setPriority("all");
                  setStatus("all");
                  setBuildingFilter("all");
                  setDateRange("all");
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead className="bg-muted/60 text-[11px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">Issue</th>
                  <th className="px-3.5 py-2.5 font-medium">Location</th>
                  <th className="px-3.5 py-2.5 font-medium">Priority</th>
                  <th className="px-3.5 py-2.5 font-medium">Status</th>
                  <th className="px-3.5 py-2.5 font-medium">Assignee</th>
                  <th className="px-3.5 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visibleReports.map((report) => {
                  const assigned = state.personnel.find((member) => member.id === report.assignedPersonnelId);
                  const sla = getSlaInfo(report);
                  return (
                    <tr key={report.id} className="align-middle transition-colors hover:bg-muted/30">
                      <td className="max-w-[280px] px-3.5 py-2.5">
                        <div className="flex items-center gap-2">
                          <Link
                            to="/issues/$issueId"
                            params={{ issueId: report.id }}
                            className="shrink-0 rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-primary hover:underline"
                          >
                            {report.id}
                          </Link>
                          <Link
                            to="/issues/$issueId"
                            params={{ issueId: report.id }}
                            className="truncate text-sm font-medium text-foreground hover:text-primary"
                          >
                            {report.title}
                          </Link>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {report.category} · {report.reportedBy} · {formatDate(report.submittedAt)}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {report.building} · {report.location}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <PriorityBadge priority={report.priority} />
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="flex flex-col items-start gap-0.5">
                          <StatusBadge status={report.status} />
                          <span className="text-[10px] text-muted-foreground">{sla.label}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        {assigned ? (
                          <div className="flex items-center gap-2">
                            <PersonAvatar name={assigned.name} size="small" />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">{assigned.name}</p>
                              {report.assignmentMeta && (
                                <p className="text-[10px] text-muted-foreground">
                                  {report.assignmentMeta.score}% match
                                </p>
                              )}
                            </div>
                          </div>
                        ) : (
                          <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                            <Link to="/matching" search={{ issueId: report.id }}>
                              <Sparkles className="h-3 w-3 text-primary" /> Match
                            </Link>
                          </Button>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                            <Link to="/issues/$issueId" params={{ issueId: report.id }}>
                              View <ArrowRight className="h-3 w-3" />
                            </Link>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={() => openEditor(report)}
                            aria-label={`Edit ${report.id}`}
                            title="Edit report"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => setDeletingReport(report)}
                            aria-label={`Delete ${report.id}`}
                            title="Delete report"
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground sm:text-sm">
        <p>
          Showing {filteredReports.length === 0 ? 0 : (page - 1) * pageSize + 1}–
          {Math.min(page * pageSize, filteredReports.length)} of {filteredReports.length} reports
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            Previous
          </Button>
          <span className="tabular-nums">
            Page {page} of {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pageCount}
            onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
          >
            Next
          </Button>
        </div>
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Edit issue report</DialogTitle>
            <DialogDescription>
              Update the report title and description. Current status and assignment stay unchanged.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="edit-title" className="text-xs">Issue title</Label>
              <Input id="edit-title" className="h-8 text-xs" value={editTitle} onChange={(event) => setEditTitle(event.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="edit-description" className="text-xs">Description</Label>
              <Textarea
                id="edit-description"
                className="text-xs"
                value={editDescription}
                onChange={(event) => setEditDescription(event.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={saveEdit}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(deletingReport)} onOpenChange={(open) => !open && setDeletingReport(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete issue report {deletingReport?.id}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes {deletingReport?.title} from the local workspace records. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep report</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deletingReport) deleteReport(deletingReport.id);
                setDeletingReport(null);
              }}
            >
              Delete report
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </FacilityShell>
    </RoleGuard>
  );
}

const weightFields: { key: keyof MatchingWeights; label: string }[] = [
  { key: "expertise", label: "Expertise & skill keywords" },
  { key: "availability", label: "Availability readiness" },
  { key: "workload", label: "Active workload balance" },
  { key: "location", label: "Campus location proximity" },
  { key: "trackRecord", label: "Resolution track record" },
];

export function MatchingPage({ initialIssueId }: { initialIssueId?: string }) {
  const { state, assignPersonnel, autoMatchAllPending, updateSettings } = useFacilityCare();
  const candidateReports = state.reports.filter(
    (report) => report.status !== "Resolved" && report.status !== "Rejected",
  );
  const [selectedId, setSelectedId] = useState(initialIssueId ?? "");
  const [inspectedPersonnelId, setInspectedPersonnelId] = useState<string | null>(null);
  const [preset, setPreset] = useState<MatchingPresetId | "custom">("balanced");

  useEffect(() => {
    if (initialIssueId) {
      setSelectedId(initialIssueId);
      setInspectedPersonnelId(null);
    }
  }, [initialIssueId]);

  const weights = state.settings.matchingWeights ?? defaultMatchingWeights;
  const normalized = normalizeWeights(weights);

  const selected =
    candidateReports.find((report) => report.id === selectedId) ??
    candidateReports.find((report) => report.status === "Pending" && !report.assignedPersonnelId) ??
    candidateReports[0];

  const matches = useMemo(
    () => (selected ? getPersonnelMatches(selected, state.personnel, state.reports, weights) : []),
    [selected, state.personnel, state.reports, weights],
  );
  const topEligible = matches.find((match) => match.eligible);
  const pendingUnassignedCount = state.reports.filter(
    (report) => report.status === "Pending" && !report.assignedPersonnelId,
  ).length;

  const applyPreset = (id: MatchingPresetId) => {
    setPreset(id);
    updateSettings({ matchingWeights: { ...matchingPresets[id].weights } });
  };

  const updateWeight = (key: keyof MatchingWeights, value: number) => {
    setPreset("custom");
    updateSettings({ matchingWeights: { ...weights, [key]: value } });
  };

  return (
    <RoleGuard allowed={["admin"]}>
    <FacilityShell>
      <PageHeader
        title="Matching Results"
        description="1. Select an open issue → 2. Review ranked 5-factor scores → 3. Assign technician."
        action={
          pendingUnassignedCount > 0 ? (
            <Button size="sm" onClick={autoMatchAllPending}>
              <Wand2 className="h-3.5 w-3.5" /> Auto-match {pendingUnassignedCount} pending
            </Button>
          ) : undefined
        }
      />
      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <Card className="rounded-lg border-border p-4 shadow-none">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-foreground">Open Issues</h2>
              <span className="rounded-sm bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {candidateReports.length}
              </span>
            </div>
            {candidateReports.length === 0 ? (
              <EmptyState title="No open issues" detail="All reports are currently resolved or closed." />
            ) : (
              <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
                {candidateReports.map((report) => {
                  const assignee = state.personnel.find((p) => p.id === report.assignedPersonnelId);
                  const isSelected = selected?.id === report.id;
                  return (
                    <button
                      type="button"
                      key={report.id}
                      onClick={() => {
                        setSelectedId(report.id);
                        setInspectedPersonnelId(null);
                      }}
                      className={`w-full rounded-md border p-2.5 text-left transition-colors ${
                        isSelected
                          ? "border-primary bg-primary/[0.06]"
                          : "border-border hover:bg-muted/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {!assignee && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" title="Unassigned" />}
                            <span className="font-mono text-[10px] font-medium text-primary">{report.id}</span>
                          </div>
                          <p className="mt-0.5 truncate text-xs font-medium text-foreground">{report.title}</p>
                        </div>
                        <PriorityBadge priority={report.priority} />
                      </div>
                      <p className="mt-1 truncate text-[11px] text-muted-foreground">
                        {report.building} · {report.location}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
                        <span>{report.category}</span>
                        <span className={assignee ? "font-medium text-foreground" : "text-amber-600 dark:text-amber-400"}>
                          {assignee ? assignee.name : "Needs assignment"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Card>

          <Card className="rounded-lg border-border p-4 shadow-none">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">Scoring Weights</h2>
              </div>
              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => applyPreset("balanced")}>
                Reset
              </Button>
            </div>

            <div className="mt-2.5">
              <Select
                value={preset}
                onValueChange={(value) => {
                  if (value !== "custom") applyPreset(value as MatchingPresetId);
                }}
              >
                <SelectTrigger className="h-8 text-xs" aria-label="Matching preset">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(matchingPresets).map(([id, item]) => (
                    <SelectItem key={id} value={id}>
                      {item.label}
                    </SelectItem>
                  ))}
                  {preset === "custom" && <SelectItem value="custom">Custom weights</SelectItem>}
                </SelectContent>
              </Select>
            </div>

            <div className="mt-3 space-y-2.5">
              {weightFields.map(({ key, label }) => {
                const pct = Math.round(normalized[key] * 100);
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">{label}</span>
                      <span className="font-semibold tabular-nums text-foreground">{pct}%</span>
                    </div>
                    <Slider
                      value={[weights[key]]}
                      min={0}
                      max={60}
                      step={5}
                      aria-label={label}
                      onValueChange={([next]) => updateWeight(key, next ?? 0)}
                    />
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="min-w-0">
          {selected ? (
            <>
              <Card className="rounded-lg border-border p-4 shadow-none">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-[11px] font-medium text-primary">
                        {selected.id}
                      </span>
                      <h2 className="text-base font-semibold text-foreground">{selected.title}</h2>
                      <PriorityBadge priority={selected.priority} />
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {selected.category} · {selected.building}, {selected.location}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selected.status} />
                    <SlaBadge sla={getSlaInfo(selected)} />
                    {topEligible && (
                      <Button
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => assignPersonnel(selected.id, topEligible.personnel.id, "recommended")}
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Assign Top Match ({topEligible.personnel.name.split(" ")[0]})
                      </Button>
                    )}
                  </div>
                </div>
              </Card>

              <div className="mt-4 mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Recommended Maintenance Personnel</h3>
                  <p className="text-xs text-muted-foreground">
                    Click any technician below to bring their full 5-factor breakdown to the top.
                  </p>
                </div>
              </div>
              {matches.length === 0 ? (
                <EmptyState
                  title="No personnel available"
                  detail="Add a team member to generate a recommendation."
                />
              ) : (() => {
                const focusedMatch =
                  matches.find((match) => match.personnel.id === inspectedPersonnelId) ?? matches[0];
                const focusedRank = focusedMatch ? matches.indexOf(focusedMatch) + 1 : 1;
                const otherMatches = matches.filter((match) => match.personnel.id !== focusedMatch?.personnel.id);
                return (
                  <div className="space-y-2.5">
                    {focusedMatch && (
                      <MatchScoreCard
                        key={focusedMatch.personnel.id}
                        match={focusedMatch}
                        rank={focusedRank}
                        expanded
                        reportId={selected.id}
                        onAssign={() => assignPersonnel(selected.id, focusedMatch.personnel.id, "recommended")}
                      />
                    )}
                    {otherMatches.map((match) => {
                      const rank = matches.indexOf(match) + 1;
                      return (
                        <MatchScoreCard
                          key={match.personnel.id}
                          match={match}
                          rank={rank}
                          expanded={false}
                          reportId={selected.id}
                          onSelect={() => setInspectedPersonnelId(match.personnel.id)}
                          onAssign={() => assignPersonnel(selected.id, match.personnel.id, "recommended")}
                        />
                      );
                    })}
                  </div>
                );
              })()}
              {selected.assignedPersonnelId && (
                <p className="mt-3 text-xs text-muted-foreground">
                  This issue already has an assignee. Choosing a recommendation will reassign the task and log the new
                  match score.
                </p>
              )}
            </>
          ) : (
            <EmptyState title="Choose a report" detail="Select an open issue to review ranked personnel." />
          )}
        </div>
      </div>
    </FacilityShell>
    </RoleGuard>
  );
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Image could not be read"));
    reader.onerror = () => reject(new Error("Image could not be read"));
    reader.readAsDataURL(file);
  });
}

const timelineSteps: { label: string; status: IssueStatus; icon: typeof CircleDot }[] = [
  { label: "Pending", status: "Pending", icon: FileText },
  { label: "Under Review", status: "Pending", icon: Eye },
  { label: "Assigned", status: "Assigned", icon: UserRound },
  { label: "In Progress", status: "In Progress", icon: Wrench },
  { label: "Resolved", status: "Resolved", icon: Check },
];

function timelineIndex(status: IssueStatus): number {
  return status === "Pending" ? 1 : status === "Assigned" ? 2 : status === "In Progress" ? 3 : status === "Resolved" ? 4 : -1;
}

export function IssueDetailPage({ issueId }: { issueId: string }) {
  const { state, assignPersonnel, updateStatus, reopenReport, updateReport, addProgressNote, addFeedback } =
    useFacilityCare();
  const navigate = useNavigate();
  const report = state.reports.find((item) => item.id === issueId);
  const user = currentUser(state);
  const assigned = report ? state.personnel.find((person) => person.id === report.assignedPersonnelId) : undefined;
  const allowed = Boolean(
    state.role === "admin" ||
      state.role === "sys_admin" ||
      (state.role === "maintenance" && user.personnelId === report?.assignedPersonnelId) ||
      (report && report.reportedById === user.id),
  );

  useEffect(() => {
    if (report && !allowed && state.isAuthenticated) {
      navigate({ to: "/", replace: true });
    }
  }, [report, allowed, state.isAuthenticated, navigate]);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState("");
  const [resolution, setResolution] = useState(report?.resolution ?? "");
  const [rating, setRating] = useState(report?.feedback?.rating ?? 0);
  const [feedbackText, setFeedbackText] = useState(report?.feedback?.comment ?? "");
  const [manualPersonnel, setManualPersonnel] = useState(report?.assignedPersonnelId ?? "");
  const [reopenReason, setReopenReason] = useState("");
  const [reopenOpen, setReopenOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);

  const weights = state.settings.matchingWeights ?? defaultMatchingWeights;
  const matches = useMemo(
    () => (report ? getPersonnelMatches(report, state.personnel, state.reports, weights) : []),
    [report, state.personnel, state.reports, weights],
  );
  const isAdmin = state.role === "admin";
  const isAssignedPersonnel = state.role === "maintenance" && user.personnelId === report?.assignedPersonnelId;
  const reporterCanRate =
    (state.role === "student" || state.role === "staff" || state.role === "reporter") &&
    report?.status === "Resolved" &&
    report.reportedById === user.id;
  const canReopen =
    (report?.status === "Resolved" || report?.status === "Rejected") &&
    (isAdmin || report.reportedById === user.id);

  if (!report) {
    return (
      <FacilityShell>
        <PageHeader title="Report not found" description="This report may have been removed from the records." />
        <Button asChild variant="outline">
          <Link to="/issues">
            <ArrowLeft /> Back to reports
          </Link>
        </Button>
      </FacilityShell>
    );
  }
  if (!allowed) return null;

  const sla = getSlaInfo(report);
  const canUpdateStatus = isAdmin || isAssignedPersonnel;
  const currentIndex = timelineIndex(report.status);
  const timelineFor = (status: IssueStatus) => [...report.timeline].reverse().find((event) => event.status === status);
  const rejectedEvent = timelineFor("Rejected");

  const submitProgress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!note.trim()) {
      toast.error("Add a progress note before saving.");
      return;
    }
    addProgressNote(report.id, note.trim(), photo || undefined);
    setNote("");
    setPhoto("");
  };
  const submitResolve = () => {
    if (!resolution.trim()) {
      toast.error("Enter a resolution description first.");
      return;
    }
    updateReport(report.id, { resolution: resolution.trim() });
    updateStatus(report.id, "Resolved", resolution.trim());
  };

  return (
    <FacilityShell>
      <div className="mb-5">
        <Button asChild variant="ghost" size="sm">
          <Link
            to={
              state.role === "maintenance"
                ? "/tasks"
                : state.role === "student" || state.role === "staff" || state.role === "reporter"
                  ? "/my-reports"
                  : "/issues"
            }
          >
            <ArrowLeft /> Back to{" "}
            {state.role === "maintenance"
              ? "maintenance tracking"
              : state.role === "student" || state.role === "staff" || state.role === "reporter"
                ? "my reports"
                : "issue reports"}
          </Link>
        </Button>
      </div>
      <PageHeader
        eyebrow={`${report.id} · Submitted ${formatDate(report.submittedAt)}`}
        title={report.title}
        description={report.description}
        action={
          <>
            <PriorityBadge priority={report.priority} />
            <StatusBadge status={report.status} />
            <SlaBadge sla={sla} />
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)]">
        <div className="space-y-5">
          <Card className="rounded-lg border-border p-5 shadow-xs">
            <SectionHeading title="Issue Details" detail="Complete report information, SLA window, and attachment" />
            <div className="mb-4 rounded-md border border-border/70 bg-muted/30 p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Description</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-foreground">{report.description}</p>
            </div>
            <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-muted-foreground">Category</p>
                <p className="mt-1 text-sm font-medium text-foreground">{report.category}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Priority & SLA</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <PriorityBadge priority={report.priority} />
                  <SlaBadge sla={sla} />
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Building</p>
                <p className="mt-1 text-sm font-medium text-foreground">{report.building}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Room / specific location</p>
                <p className="mt-1 text-sm font-medium text-foreground">{report.location}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Reported by</p>
                <p className="mt-1 text-sm font-medium text-foreground">{report.reportedBy}</p>
                <p className="text-xs capitalize text-muted-foreground">{report.reporterRole}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Assigned personnel</p>
                <p className="mt-1 text-sm font-medium text-foreground">{assigned?.name ?? "Not assigned"}</p>
                {report.assignmentMeta && assigned && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {report.assignmentMeta.score}% match ({report.assignmentMeta.method})
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Submitted</p>
                <p className="mt-1 text-sm font-medium text-foreground">{formatDate(report.submittedAt, true)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Last updated</p>
                <p className="mt-1 text-sm font-medium text-foreground">
                  {formatDate(report.timeline[report.timeline.length - 1]?.at ?? report.submittedAt, true)}
                </p>
              </div>
            </div>
            {report.status !== "Rejected" && (
              <div className="mt-4 border-t border-border pt-4">
                <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                  <span>SLA target window ({sla.targetHours}h)</span>
                  <span className="font-medium text-foreground">{sla.label}</span>
                </div>
                <Progress value={sla.progressPercent} className="h-1.5" aria-label="SLA progress" />
              </div>
            )}
            <div className="mt-5 border-t border-border pt-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">Attached photo</p>
                {report.image && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => setLightboxPhoto(report.image)}
                  >
                    <Maximize2 className="mr-1 h-3 w-3" /> View full size
                  </Button>
                )}
              </div>
              {report.image ? (
                <button
                  type="button"
                  onClick={() => setLightboxPhoto(report.image)}
                  className="group relative block w-full overflow-hidden rounded-md border border-border bg-muted/20 text-left focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <img
                    src={report.image}
                    alt="Issue attachment"
                    className="max-h-96 w-full object-contain transition-transform duration-200 group-hover:scale-[1.01]"
                  />
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-md border border-dashed border-border bg-muted/20 px-3 py-4 text-xs text-muted-foreground">
                  <ImageIcon className="h-4 w-4 shrink-0 opacity-70" />
                  <span>No photo attached to this report.</span>
                </div>
              )}
            </div>
          </Card>

          <Card className="rounded-lg border-border p-5 shadow-xs">
            <SectionHeading title="Status Timeline" detail="Lifecycle trace from submission to resolution" />
            {report.status === "Rejected" ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-md border border-status-rejected/40 bg-status-rejected/30 p-4">
                  <Ban className="mt-0.5 h-5 w-5 shrink-0 text-status-rejected-foreground" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">Report closed as Rejected</p>
                    {rejectedEvent && (
                      <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        {rejectedEvent.note} · {rejectedEvent.actor} ({formatDate(rejectedEvent.at, true)})
                      </p>
                    )}
                  </div>
                </div>
                <ol className="relative ml-2 border-l border-border pl-6">
                  {report.timeline.map((event, idx) => (
                    <li key={`${event.at}-${idx}`} className="relative pb-4 last:pb-0">
                      <span className="absolute -left-[1.8rem] top-1 h-2.5 w-2.5 rounded-full bg-primary" />
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-foreground">{event.status}</span>
                        <span className="text-muted-foreground">{formatDate(event.at, true)}</span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {event.note} · {event.actor}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <ol className="relative ml-2 border-l border-border pl-6">
                {timelineSteps.map((step, index) => {
                  const event =
                    step.label === "Pending"
                      ? report.timeline[0]
                      : step.label === "Under Review"
                        ? timelineFor("Pending")
                        : timelineFor(step.status);
                  const done = report.status === "Resolved" ? index <= 4 : index <= currentIndex;
                  const active = report.status !== "Resolved" && index === currentIndex;
                  return (
                    <li key={step.label} className={`relative pb-6 last:pb-0 ${done ? "" : "opacity-50"}`}>
                      <span
                        className={`absolute -left-[2.05rem] top-0 flex h-6 w-6 items-center justify-center rounded-full border ${
                          done
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background text-muted-foreground"
                        }`}
                      >
                        <step.icon className="h-3 w-3" />
                      </span>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className={`text-sm font-medium ${active ? "text-primary" : "text-foreground"}`}>
                          {step.label}
                          {active && (
                            <span className="ml-2 rounded-sm bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                              Current
                            </span>
                          )}
                        </p>
                        {event && <span className="text-xs text-muted-foreground">{formatDate(event.at, true)}</span>}
                      </div>
                      {event && (
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                          {event.note} <span className="text-foreground/70">· {event.actor}</span>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ol>
            )}
          </Card>

          {report.progressNotes.length > 0 && (
            <Card className="rounded-lg border-border p-5 shadow-xs">
              <SectionHeading
                title="Work Progress Updates"
                detail={`${report.progressNotes.length} update${report.progressNotes.length === 1 ? "" : "s"}`}
              />
              <div className="space-y-4">
                {[...report.progressNotes].reverse().map((item) => (
                  <div key={item.id} className="border-l-2 border-primary/25 pl-4">
                    <div className="flex flex-wrap justify-between gap-2">
                      <p className="text-sm font-medium text-foreground">{item.author}</p>
                      <time className="text-xs text-muted-foreground">{formatDate(item.at, true)}</time>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.text}</p>
                    {item.photo && (
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(item.photo ?? null)}
                        className="mt-3 block overflow-hidden rounded-md border border-border bg-muted/20 focus:outline-none focus:ring-2 focus:ring-ring"
                      >
                        <img
                          src={item.photo}
                          alt="Maintenance progress photo"
                          className="max-h-60 object-contain"
                        />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {report.status === "Resolved" && report.resolution && (
            <Card className="rounded-lg border-status-resolved/50 bg-status-resolved/40 p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Check className="h-5 w-5 text-status-resolved-foreground" />
                  <h2 className="font-semibold text-foreground">Resolution completed</h2>
                </div>
                {canReopen && (
                  <Button variant="outline" size="sm" onClick={() => setReopenOpen(true)}>
                    <RotateCcw /> Issue persists? Reopen
                  </Button>
                )}
              </div>
              <p className="mt-2 text-sm leading-6 text-foreground">{report.resolution}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Completed {report.resolvedAt ? formatDate(report.resolvedAt, true) : "—"}
              </p>
            </Card>
          )}
        </div>

        <aside className="space-y-5">
          {isAdmin && (
            <Card className="rounded-lg border-border p-5 shadow-xs">
              <SectionHeading title="Personnel Matching" detail="Top recommended maintenance staff" />
              <div className="mb-4 rounded-md bg-muted/60 p-3 text-xs leading-5 text-muted-foreground">
                {report.category} expertise · {report.building} location · {report.priority} priority
              </div>
              {assigned && (
                <div className="mb-4 flex items-center gap-3 rounded-md border border-border p-3">
                  <PersonAvatar name={assigned.name} size="small" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground">{assigned.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Current assignee · {assigned.availability}
                      {report.assignmentMeta ? ` · ${report.assignmentMeta.score}% match` : ""}
                    </p>
                  </div>
                </div>
              )}
              {matches.slice(0, 3).map((match, index) => (
                <div key={match.personnel.id} className="mb-3 last:mb-0">
                  <MatchScoreCard
                    match={match}
                    rank={index + 1}
                    reportId={report.id}
                    onAssign={() => assignPersonnel(report.id, match.personnel.id, "recommended")}
                  />
                </div>
              ))}
              {matches.length > 0 && (
                <div className="mt-4 border-t border-border pt-4">
                  <Label htmlFor="manual-person">Manually select another person</Label>
                  <div className="mt-2 flex gap-2">
                    <Select value={manualPersonnel} onValueChange={setManualPersonnel}>
                      <SelectTrigger id="manual-person" className="min-w-0 flex-1">
                        <SelectValue placeholder="Select personnel" />
                      </SelectTrigger>
                      <SelectContent>
                        {state.personnel.map((person) => (
                          <SelectItem key={person.id} value={person.id}>
                            {person.name} · {person.specialization}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      disabled={!manualPersonnel}
                      onClick={() => assignPersonnel(report.id, manualPersonnel, "manual")}
                    >
                      Assign
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          )}

          {canUpdateStatus && (
            <Card className="rounded-lg border-border p-5 shadow-xs">
              <SectionHeading
                title={isAssignedPersonnel ? "Update Task" : "Manage Status"}
                detail={
                  isAssignedPersonnel ? "Only your assigned tasks are available here." : "Record progress or resolution."
                }
              />
              {report.status === "Assigned" && (
                <Button
                  className="mb-3 w-full"
                  variant="outline"
                  onClick={() => updateStatus(report.id, "In Progress", "Work acknowledged and started on site.")}
                >
                  <Wrench /> Start work
                </Button>
              )}
              {report.status === "In Progress" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="resolution-description">Resolution description</Label>
                    <Textarea
                      id="resolution-description"
                      rows={3}
                      value={resolution}
                      onChange={(event) => setResolution(event.target.value)}
                      placeholder="Describe the work completed"
                    />
                  </div>
                  <Button className="mt-3 w-full" onClick={submitResolve}>
                    <Check /> Mark as resolved
                  </Button>
                </>
              )}
              {(report.status === "Pending" || report.status === "Assigned") && isAdmin && (
                <div className="mt-3 flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => updateStatus(report.id, "Rejected", "Report reviewed and rejected by an administrator.")}
                  >
                    Reject report
                  </Button>
                  {report.status === "Pending" && (
                    <Button asChild className="flex-1">
                      <Link to="/matching" search={{ issueId: report.id }}>
                        <Sparkles /> Find match
                      </Link>
                    </Button>
                  )}
                </div>
              )}
              {report.status === "Rejected" && isAdmin && (
                <Button
                  className="mt-3 w-full"
                  variant="outline"
                  onClick={() => updateStatus(report.id, "Pending", "Report returned to pending review.")}
                >
                  Return to pending
                </Button>
              )}
              {report.status === "Resolved" && (
                <p className="rounded-md bg-status-resolved/40 p-3 text-sm text-status-resolved-foreground">
                  This issue is resolved.
                </p>
              )}
              <form className="mt-4 border-t border-border pt-4" onSubmit={submitProgress}>
                <div className="space-y-2">
                  <Label htmlFor="progress-note">Add a progress note</Label>
                  <Textarea
                    id="progress-note"
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Record a work update"
                  />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <Label htmlFor="progress-photo" className="cursor-pointer text-xs text-muted-foreground">
                    {photo ? "Photo attached" : "Add progress photo"}
                    <Input
                      id="progress-photo"
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        if (file) {
                          try {
                            setPhoto(await readImage(file));
                          } catch {
                            toast.error("Could not load that image.");
                          }
                        }
                      }}
                    />
                  </Label>
                  <Button size="sm" variant="outline" type="submit">
                    <MessageSquareText /> Save note
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {reporterCanRate && (
            <Card className="rounded-lg border-border p-5 shadow-xs">
              <SectionHeading title="Rate this resolution" detail="Your feedback updates technician track records." />
              {report.feedback && (
                <div className="mb-3 rounded-md bg-status-resolved/40 px-3 py-2 text-sm text-status-resolved-foreground">
                  <span className="font-semibold">Your feedback: {report.feedback.rating}/5</span>
                  {report.feedback.comment && <p className="mt-1 text-xs text-foreground">{report.feedback.comment}</p>}
                </div>
              )}
              <div className="flex gap-1" role="radiogroup" aria-label="Resolution rating">
                {[1, 2, 3, 4, 5].map((value) => (
                  <Button
                    key={value}
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`${value} star${value > 1 ? "s" : ""}`}
                    aria-pressed={rating === value}
                    onClick={() => setRating(value)}
                  >
                    <Star
                      className={`h-5 w-5 ${
                        value <= rating
                          ? "fill-status-pending-foreground text-status-pending-foreground"
                          : "text-muted-foreground"
                      }`}
                    />
                  </Button>
                ))}
              </div>
              <Textarea
                className="mt-3"
                rows={3}
                value={feedbackText}
                onChange={(event) => setFeedbackText(event.target.value)}
                placeholder="Optional comments"
              />
              <Button
                className="mt-3 w-full"
                disabled={rating < 1}
                onClick={() => addFeedback(report.id, rating, feedbackText.trim())}
              >
                {report.feedback ? "Update feedback" : "Submit feedback"}
              </Button>
            </Card>
          )}

          <Card className="rounded-lg border-border p-5 shadow-xs">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-secondary text-secondary-foreground">
                <CalendarDays className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">Submitted</p>
                <p className="text-xs text-muted-foreground">{formatDate(report.submittedAt, true)}</p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3 border-t border-border pt-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-muted text-muted-foreground">
                <MapPin className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground">Campus location</p>
                <p className="text-xs text-muted-foreground">
                  {report.building} · {report.location}
                </p>
              </div>
            </div>
          </Card>
        </aside>
      </div>

      <Dialog open={reopenOpen} onOpenChange={setReopenOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Reopen issue {report.id}?</DialogTitle>
            <DialogDescription>
              Describe why the facility issue still needs attention. The report will return to Pending status.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reopen-reason" className="text-xs">Reason for reopening</Label>
            <Textarea
              id="reopen-reason"
              className="text-xs"
              rows={3}
              value={reopenReason}
              onChange={(event) => setReopenReason(event.target.value)}
              placeholder="e.g. Outlet is still loose after replacement"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setReopenOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => {
                reopenReport(report.id, reopenReason);
                setReopenOpen(false);
                setReopenReason("");
              }}
            >
              Reopen issue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(lightboxPhoto)} onOpenChange={(open) => !open && setLightboxPhoto(null)}>
        <DialogContent className="max-w-3xl p-3 sm:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm">Attached photo — {report.id}</DialogTitle>
            <DialogDescription className="text-xs">{report.title}</DialogDescription>
          </DialogHeader>
          {lightboxPhoto && (
            <div className="overflow-hidden rounded-md border border-border bg-muted/20">
              <img
                src={lightboxPhoto}
                alt={`Full-size photo for ${report.id}`}
                className="max-h-[75vh] w-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </FacilityShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Issue Assignments Page — dedicated view of all assigned & in-progress issues
// ─────────────────────────────────────────────────────────────────────────────
export function IssueAssignmentsPage() {
  const { state, updateStatus } = useFacilityCare();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"Assigned" | "In Progress" | "all">("all");

  const assignedReports = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return state.reports
      .filter((r) => {
        const statusMatch =
          statusFilter === "all"
            ? r.status === "Assigned" || r.status === "In Progress"
            : r.status === statusFilter;
        const textMatch =
          !needle ||
          r.id.toLowerCase().includes(needle) ||
          r.title.toLowerCase().includes(needle) ||
          r.building.toLowerCase().includes(needle) ||
          r.location.toLowerCase().includes(needle);
        return statusMatch && textMatch && r.assignedPersonnelId;
      })
      .sort((a, b) => {
        const p = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
        return p[a.priority] - p[b.priority] || b.submittedAt.localeCompare(a.submittedAt);
      });
  }, [state.reports, query, statusFilter]);

  const counts = useMemo(() => ({
    assigned: state.reports.filter((r) => r.status === "Assigned" && r.assignedPersonnelId).length,
    inProgress: state.reports.filter((r) => r.status === "In Progress" && r.assignedPersonnelId).length,
    unassigned: state.reports.filter((r) => r.status === "Pending" && !r.assignedPersonnelId).length,
  }), [state.reports]);

  return (
    <RoleGuard allowed={["admin"]}>
    <FacilityShell>
      <PageHeader
        eyebrow="Assignment tracking"
        title="Issue Assignments"
        description="Monitor all assigned and in-progress facility reports, their personnel, SLA status, and work progress."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground">
              {counts.assigned + counts.inProgress} active assignments
            </span>
            <Button asChild size="sm">
              <Link to="/matching"><Sparkles className="h-4 w-4" /> Run Matching</Link>
            </Button>
          </div>
        }
      />

      {/* KPI row */}
      <div className="mb-6 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <p className="text-xs text-muted-foreground">Assigned</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{counts.assigned}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Awaiting start</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <p className="text-xs text-muted-foreground">In Progress</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{counts.inProgress}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Work underway</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 shadow-xs">
          <p className="text-xs text-muted-foreground">Unassigned Pending</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{counts.unassigned}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Need matching</p>
        </div>
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ID, title, or room"
            className="pl-9"
            aria-label="Search assignments"
          />
        </div>
        <div className="flex gap-2">
          {(["all", "Assigned", "In Progress"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === s
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {s === "all" ? "All Active" : s}
            </button>
          ))}
        </div>
      </div>

      {assignedReports.length === 0 ? (
        <Card className="rounded-lg border-border p-5 shadow-none">
          <EmptyState
            title={query ? "No matching assignments" : "No active assignments"}
            detail={
              query
                ? "Try clearing your search."
                : "Assign pending reports to personnel using the matching engine."
            }
            action={
              <Button asChild>
                <Link to="/matching"><Sparkles className="h-4 w-4" /> Open matching</Link>
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden rounded-lg border-border shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-[13px]">
              <thead className="border-b border-border bg-muted/40 text-xs font-medium text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Report</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Assigned To</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">SLA</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assignedReports.map((report) => {
                  const person = state.personnel.find((p) => p.id === report.assignedPersonnelId);
                  const sla = getSlaInfo(report);
                  return (
                    <tr key={report.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <Link
                          to="/issues/$issueId"
                          params={{ issueId: report.id }}
                          className="font-medium text-foreground hover:text-primary"
                        >
                          {report.title}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted-foreground">{report.id}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {report.building} · {report.location}
                      </td>
                      <td className="px-4 py-3">
                        {person ? (
                          <div className="flex items-center gap-2">
                            <PersonAvatar name={person.name} size="small" />
                            <div>
                              <p className="font-medium text-foreground">{person.name}</p>
                              <p className="text-xs text-muted-foreground">{person.specialization}</p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <PriorityBadge priority={report.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={report.status} />
                      </td>
                      <td className="px-4 py-3">
                        <SlaBadge sla={sla} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          {report.status === "Assigned" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => updateStatus(report.id, "In Progress", "Work started by administrator.")}
                            >
                              <Wrench className="h-3.5 w-3.5" /> Start
                            </Button>
                          )}
                          <Button asChild size="sm" variant="ghost">
                            <Link to="/issues/$issueId" params={{ issueId: report.id }}>
                              <Eye className="h-3.5 w-3.5" />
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
        </Card>
      )}

      {counts.unassigned > 0 && (
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-border bg-muted/30 p-4">
          <GitBranch className="mt-0.5 h-4 w-4 text-primary" />
          <div>
            <p className="text-sm font-semibold text-foreground">
              {counts.unassigned} pending {counts.unassigned === 1 ? "report" : "reports"} need matching
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Use the matching engine to rank and assign the most suitable maintenance personnel for each unassigned report.
            </p>
            <Button asChild size="sm" variant="outline" className="mt-2">
              <Link to="/matching"><Sparkles className="h-4 w-4" /> Open matching engine</Link>
            </Button>
          </div>
        </div>
      )}
    </FacilityShell>
    </RoleGuard>
  );
}
