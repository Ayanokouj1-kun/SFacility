import type { ReactNode } from "react";
import { ArrowUpRight, Building2, CircleHelp } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { initials, type IssueStatus, type Priority } from "@/lib/facilitycare";

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-primary">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold text-foreground sm:text-3xl">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string | number;
  detail?: string;
  icon: typeof Building2;
  tone?: "primary" | "blue" | "green" | "amber" | "violet";
}) {
  const toneClass = {
    primary: "bg-primary/10 text-primary",
    blue: "bg-secondary text-secondary-foreground",
    green: "bg-status-resolved text-status-resolved-foreground",
    amber: "bg-status-pending text-status-pending-foreground",
    violet: "bg-status-progress text-status-progress-foreground",
  }[tone];
  return (
    <Card className="rounded-lg border-border bg-card p-4 shadow-none sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">{value}</p>
          {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${toneClass}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
    </Card>
  );
}

export function StatusBadge({ status }: { status: IssueStatus }) {
  const className = {
    Pending: "border-transparent bg-status-pending text-status-pending-foreground",
    Assigned: "border-transparent bg-status-assigned text-status-assigned-foreground",
    "In Progress": "border-transparent bg-status-progress text-status-progress-foreground",
    Resolved: "border-transparent bg-status-resolved text-status-resolved-foreground",
    Rejected: "border-transparent bg-status-rejected text-status-rejected-foreground",
  }[status];
  return <Badge className={`whitespace-nowrap ${className}`}>{status}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const className = {
    Low: "border-border bg-muted text-muted-foreground",
    Medium: "border-transparent bg-status-assigned text-status-assigned-foreground",
    High: "border-transparent bg-status-pending text-status-pending-foreground",
    Urgent: "border-transparent bg-status-rejected text-status-rejected-foreground",
  }[priority];
  return <Badge className={`whitespace-nowrap ${className}`}>{priority}</Badge>;
}

export function PersonAvatar({ name, size = "default" }: { name: string; size?: "default" | "small" }) {
  return (
    <Avatar className={size === "small" ? "h-8 w-8" : "h-10 w-10"}>
      <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}

export function SectionHeading({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        {detail && <p className="mt-1 text-sm text-muted-foreground">{detail}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <CircleHelp className="h-6 w-6" />
      </span>
      <h3 className="mt-4 font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{detail}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LocationLabel({ building, location }: { building: string; location: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
      <Building2 className="h-4 w-4 shrink-0" />
      <span className="truncate">{building} · {location}</span>
    </span>
  );
}

export function OpenIssueButton({ reportId }: { reportId: string }) {
  return (
    <Button asChild size="sm" variant="outline">
      <Link to="/issues/$issueId" params={{ issueId: reportId }}>
        View report <ArrowUpRight className="h-4 w-4" />
      </Link>
    </Button>
  );
}