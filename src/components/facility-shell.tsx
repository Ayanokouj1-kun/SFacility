import { useState, type ReactNode } from "react";
import {
  Activity,
  Bell,
  Building2,
  ChartNoAxesCombined,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  MapPin,
  Menu,
  Settings2,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, initials, type Role } from "@/lib/facilitycare";

const adminItems = [
  { label: "Overview", to: "/", icon: LayoutDashboard },
  { label: "Issue reports", to: "/issues", icon: ClipboardList },
  { label: "Match recommendations", to: "/matching", icon: Sparkles },
  { label: "Personnel", to: "/personnel", icon: Wrench },
  { label: "Locations", to: "/locations", icon: MapPin },
  { label: "Analytics", to: "/analytics", icon: ChartNoAxesCombined },
  { label: "User accounts", to: "/users", icon: Users },
  { label: "Settings", to: "/settings", icon: Settings2 },
] as const;

const staffItems = [
  { label: "My dashboard", to: "/", icon: LayoutDashboard },
  { label: "My reports", to: "/my-reports", icon: ClipboardList },
  { label: "Report an issue", to: "/report", icon: Wrench },
] as const;

const maintenanceItems = [
  { label: "My dashboard", to: "/", icon: LayoutDashboard },
  { label: "Assigned tasks", to: "/tasks", icon: ClipboardList },
] as const;

const pathLabels: Record<string, string> = {
  "/": "Overview",
  "/issues": "Issue reports",
  "/matching": "Match recommendations",
  "/personnel": "Personnel",
  "/locations": "Locations",
  "/analytics": "Reports & analytics",
  "/users": "User accounts",
  "/settings": "Settings",
  "/my-reports": "My reports",
  "/report": "Report an issue",
  "/tasks": "Assigned tasks",
  "/notifications": "Notifications",
};

function initialsForRole(role: Role): string {
  return role === "admin" ? "Administrator" : role === "maintenance" ? "Maintenance personnel" : role === "staff" ? "Teacher / staff" : "Student";
}

export function FacilityShell({ children }: { children: ReactNode }) {
  const { state, setRole } = useFacilityCare();
  const pathname = useRouterState({ select: (router) => router.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const user = currentUser(state);
  const unread = state.notifications.filter((notification) => !notification.read).length;
  const items = state.role === "admin" ? adminItems : state.role === "maintenance" ? maintenanceItems : staffItems;
  const heading = Object.entries(pathLabels).find(([path]) => path === pathname)?.[1]
    ?? (pathname.startsWith("/issues/") ? "Report details" : pathname.startsWith("/personnel/") ? "Personnel profile" : "FacilityCare");

  const navContent = (
    <>
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
          <Building2 className="h-5 w-5" />
        </span>
        {(!collapsed || mobileOpen) && <div className="min-w-0"><p className="font-semibold text-sidebar-foreground">FacilityCare</p><p className="text-[11px] text-muted-foreground">School operations</p></div>}
        {mobileOpen && <Button className="ml-auto" variant="ghost" size="icon" aria-label="Close menu" onClick={() => setMobileOpen(false)}><X /></Button>}
      </div>
      <div className="border-b border-sidebar-border px-3 py-4">
        {(!collapsed || mobileOpen) && <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Workspace</p>}
        <nav aria-label="Main navigation" className="space-y-1">
          {items.map((item) => {
            const active = item.to === "/" ? pathname === "/" : pathname === item.to || pathname.startsWith(`${item.to}/`);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                title={collapsed && !mobileOpen ? item.label : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors ${active ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"} ${collapsed && !mobileOpen ? "justify-center px-0" : ""}`}
              >
                <item.icon className="h-[18px] w-[18px] shrink-0" />
                {(!collapsed || mobileOpen) && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
          <Link
            to="/notifications"
            onClick={() => setMobileOpen(false)}
            title={collapsed && !mobileOpen ? "Notifications" : undefined}
            className={`flex min-h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors ${pathname === "/notifications" ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/70 hover:text-sidebar-foreground"} ${collapsed && !mobileOpen ? "justify-center px-0" : ""}`}
          >
            <Bell className="h-[18px] w-[18px] shrink-0" />
            {(!collapsed || mobileOpen) && <span className="flex-1">Notifications</span>}
            {unread > 0 && (!collapsed || mobileOpen) && <span className="rounded-full bg-sidebar-primary px-1.5 py-0.5 text-[10px] font-semibold text-sidebar-primary-foreground">{unread}</span>}
          </Link>
        </nav>
      </div>
      {(!collapsed || mobileOpen) && (
        <div className="mt-auto p-3">
          <div className="rounded-md border border-sidebar-border bg-sidebar-accent/40 p-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-sidebar-primary" />
              <p className="text-xs font-medium text-sidebar-foreground">Demo workspace</p>
            </div>
            <p className="mt-1 text-[11px] leading-4 text-muted-foreground">Changes are saved in this browser.</p>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        <aside className={`hidden shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex ${collapsed ? "w-[4.5rem]" : "w-64"}`}>
          {navContent}
        </aside>
        {mobileOpen && <div className="fixed inset-0 z-40 bg-foreground/30 md:hidden" onClick={() => setMobileOpen(false)} />}
        <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl transition-transform md:hidden ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
          {navContent}
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Button className="md:hidden" variant="ghost" size="icon" aria-label="Open menu" onClick={() => setMobileOpen(true)}><Menu /></Button>
              <Button className="hidden md:inline-flex" variant="ghost" size="icon" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed((value) => !value)}>
                {collapsed ? <ChevronRight /> : <ChevronLeft />}
              </Button>
              <div className="hidden h-5 w-px bg-border sm:block" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{heading}</p>
                <p className="hidden text-xs text-muted-foreground sm:block">{state.settings.schoolName}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <Select value={state.role} onValueChange={(value) => setRole(value as Role)}>
                <SelectTrigger className="h-9 w-[132px] border-transparent bg-muted/70 text-xs sm:w-[182px] sm:text-sm" aria-label="Switch demo role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  <SelectItem value="admin">Administrator</SelectItem>
                  <SelectItem value="maintenance">Maintenance personnel</SelectItem>
                  <SelectItem value="student">Student</SelectItem>
                  <SelectItem value="staff">Teacher / Staff</SelectItem>
                </SelectContent>
              </Select>
              <Link to="/notifications" className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>
                <Bell className="h-5 w-5" />
                {unread > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-destructive ring-2 ring-background" />}
              </Link>
              <div className="hidden items-center gap-2 border-l border-border pl-3 sm:flex">
                <Avatar className="h-8 w-8"><AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">{initials(user.name)}</AvatarFallback></Avatar>
                <div className="hidden min-w-0 lg:block">
                  <p className="max-w-36 truncate text-xs font-medium text-foreground">{user.name}</p>
                  <p className="text-[10px] text-muted-foreground">{initialsForRole(state.role)}</p>
                </div>
              </div>
            </div>
          </header>
          <main className="w-full flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-[1500px]">{children}</div>
          </main>
          <footer className="border-t border-border px-4 py-3 text-center text-xs text-muted-foreground sm:px-6">
            <span className="inline-flex items-center gap-1.5"><Activity className="h-3.5 w-3.5" /> FacilityCare · {state.settings.campus}</span>
          </footer>
        </div>
      </div>
    </div>
  );
}