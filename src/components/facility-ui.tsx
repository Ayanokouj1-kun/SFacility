import type { ReactNode } from "react";
import { ArrowUpRight, Building2, CircleHelp } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { initials, type Availability, type IssueStatus, type Priority, type SlaInfo } from "@/lib/facilitycare";

export function PageHeader({
  eyebrow: _eyebrow,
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
    <div className="mb-4 flex flex-col gap-2.5 border-b border-border pb-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
          {title}
        </h1>
        {description && (
          <p className="mt-0.5 max-w-2xl text-xs text-muted-foreground">{description}</p>
        )}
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
    blue: "bg-status-assigned text-status-assigned-foreground",
    green: "bg-status-resolved text-status-resolved-foreground",
    amber: "bg-status-pending text-status-pending-foreground",
    violet: "bg-status-progress text-status-progress-foreground",
  }[tone];
  return (
    <Card className="rounded-lg border-border bg-card p-4 shadow-xs transition-colors hover:border-primary/30 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground sm:text-[13px]">{label}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-foreground sm:text-3xl">
            {value}
          </p>
          {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
        </div>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${toneClass}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
    </Card>
  );
}

export function StatusBadge({ status }: { status: IssueStatus | "Under Review" }) {
  const className = {
    Pending: "border-transparent bg-status-pending text-status-pending-foreground",
    "Under Review": "border-transparent bg-status-pending text-status-pending-foreground",
    Assigned: "border-transparent bg-status-assigned text-status-assigned-foreground",
    "In Progress": "border-transparent bg-status-progress text-status-progress-foreground",
    Resolved: "border-transparent bg-status-resolved text-status-resolved-foreground",
    Rejected: "border-transparent bg-status-rejected text-status-rejected-foreground",
  }[status];
  return (
    <Badge className={`gap-1.5 whitespace-nowrap font-medium ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden="true" />
      {status}
    </Badge>
  );
}

export function AvailabilityBadge({ availability }: { availability: Availability }) {
  const label = availability === "Busy" ? "Assigned" : availability;
  const className =
    availability === "Available"
      ? "border-transparent bg-status-resolved text-status-resolved-foreground"
      : availability === "Busy"
        ? "border-transparent bg-status-assigned text-status-assigned-foreground"
        : "border-border bg-muted text-muted-foreground";
  return (
    <Badge className={`gap-1.5 whitespace-nowrap font-medium ${className}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const className = {
    Low: "border-border bg-muted text-muted-foreground",
    Medium: "border-transparent bg-status-assigned text-status-assigned-foreground",
    High: "border-transparent bg-status-pending text-status-pending-foreground",
    Urgent: "border-transparent bg-status-rejected text-status-rejected-foreground",
  }[priority];
  return <Badge className={`whitespace-nowrap font-medium ${className}`}>{priority}</Badge>;
}

export function SlaBadge({ sla }: { sla: SlaInfo }) {
  const className = {
    "On Track": "border-transparent bg-status-assigned/80 text-status-assigned-foreground",
    "Due Soon": "border-transparent bg-status-pending text-status-pending-foreground",
    Overdue: "border-transparent bg-status-rejected text-status-rejected-foreground",
    Met: "border-transparent bg-status-resolved text-status-resolved-foreground",
    "Closed Late": "border-transparent bg-status-pending text-status-pending-foreground",
    Closed: "border-border bg-muted text-muted-foreground",
  }[sla.status];
  return <Badge className={`whitespace-nowrap font-medium ${className}`}>{sla.label}</Badge>;
}

export function CircularScoreGauge({
  score,
  size = 56,
  label = "match",
}: {
  score: number;
  size?: number;
  label?: string;
}) {
  const strokeWidth = 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={clamped >= 80 ? "text-primary" : clamped >= 60 ? "text-chart-4" : "text-muted-foreground"}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-xs font-semibold tabular-nums text-foreground">{clamped}%</span>
        {label && <span className="mt-0.5 text-[8px] uppercase tracking-wider text-muted-foreground">{label}</span>}
      </div>
    </div>
  );
}

export function PersonAvatar({ name, size = "default" }: { name: string; size?: "default" | "small" }) {
  return (
    <Avatar className={size === "small" ? "h-8 w-8" : "h-10 w-10"}>
      <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

export function SectionHeading({
  title,
  detail,
  action,
}: {
  title: string;
  detail?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-foreground sm:text-lg">{title}</h2>
        {detail && <p className="mt-0.5 text-xs text-muted-foreground sm:text-[13px]">{detail}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <CircleHelp className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-foreground sm:text-base">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground sm:text-sm">{detail}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border p-4">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center justify-between gap-4 py-3">
          <div className="space-y-2">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="h-6 w-20" />
        </div>
      ))}
    </div>
  );
}

export function LocationLabel({ building, location }: { building: string; location: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground sm:text-[13px]">
      <Building2 className="h-3.5 w-3.5 shrink-0" />
      <span className="truncate">
        {building} · {location}
      </span>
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
