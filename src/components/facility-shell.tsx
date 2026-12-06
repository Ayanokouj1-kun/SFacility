import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  Bell,
  Building2,
  ChartNoAxesCombined,
  ChevronDown,
  ClipboardList,
  GitBranch,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  ScrollText,
  Search,
  Settings2,
  Sparkles,
  Sun,
  UserCircle,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFacilityCare } from "@/context/facilitycare-store";
import { currentUser, initials, type Role } from "@/lib/facilitycare";

interface NavItem {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const sysAdminSections: NavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard }],
  },
  {
    title: "System",
    items: [
      { label: "User Management", to: "/users", icon: Users },
      { label: "System Logs", to: "/logs", icon: ScrollText },
      { label: "Settings", to: "/settings", icon: Settings2 },
    ],
  },
  {
    title: "Resources",
    items: [
      { label: "Facility Management", to: "/locations", icon: MapPin },
      { label: "Personnel Management", to: "/personnel", icon: Wrench },
      { label: "Reports & Analytics", to: "/analytics", icon: ChartNoAxesCombined },
    ],
  },
];

const facilityAdminSections: NavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard }],
  },
  {
    title: "Operations",
    items: [
      { label: "Issue Reports", to: "/issues", icon: ClipboardList },
      { label: "Issue Assignments", to: "/assignments", icon: GitBranch },
      { label: "Matching Results", to: "/matching", icon: Sparkles },
    ],
  },
  {
    title: "Monitoring",
    items: [
      { label: "Reports & Analytics", to: "/analytics", icon: ChartNoAxesCombined },
    ],
  },
];

const reporterSections: NavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard }],
  },
  {
    title: "Issue Reporting",
    items: [
      { label: "My Reports", to: "/my-reports", icon: ClipboardList },
      { label: "Report an Issue", to: "/report", icon: Wrench },
    ],
  },
];

const maintenanceSections: NavSection[] = [
  {
    title: "Overview",
    items: [{ label: "Dashboard", to: "/", icon: LayoutDashboard }],
  },
  {
    title: "Operations",
    items: [{ label: "Maintenance Tracking", to: "/tasks", icon: ClipboardList }],
  },
];

const pathLabels: Record<string, string> = {
  "/": "Dashboard",
  "/issues": "Issue Reports",
  "/assignments": "Issue Assignments",
  "/matching": "Matching Results",
  "/personnel": "Personnel Management",
  "/locations": "Facility Management",
  "/analytics": "Reports & Analytics",
  "/users": "User Management",
  "/logs": "System Logs",
  "/settings": "Settings",
  "/my-reports": "My Reports",
  "/report": "Report an Issue",
  "/tasks": "Maintenance Tracking",
  "/notifications": "Notifications",
  "/profile": "My Profile",
  "/login": "Role Login Panel",
};

export function roleDisplayLabel(role: Role): string {
  switch (role) {
    case "sys_admin":
      return "System Administrator";
    case "admin":
      return "Facility Administrator";
    case "maintenance":
      return "Maintenance Personnel";
    case "student":
      return "Student";
    case "staff":
      return "Faculty / Staff";
    case "reporter":
      return "Reporter";
    default:
      return "Reporter";
  }
}

export function RoleGuard({ allowed, children }: { allowed: Role[]; children: ReactNode }) {
  const { state } = useFacilityCare();
  const navigate = useNavigate();
  const isAllowed = allowed.includes(state.role);

  useEffect(() => {
    if (!isAllowed && state.isAuthenticated) {
      navigate({ to: "/", replace: true });
    }
  }, [isAllowed, state.isAuthenticated, navigate]);

  if (!isAllowed) return null;
  return <>{children}</>;
}

export function FacilityShell({ children }: { children: ReactNode }) {
  const { state, theme, toggleTheme, logout } = useFacilityCare();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (router) => router.location.pathname });
  const collapsed = true;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  // If user is logged out and not already on /login, redirect or show an authentication banner
  useEffect(() => {
    if (!state.isAuthenticated && pathname !== "/login") {
      navigate({ to: "/login" });
    }
  }, [state.isAuthenticated, pathname, navigate]);

  const user = currentUser(state);
  const unread = state.notifications.filter((notification) => !notification.read).length;
  const sections =
    state.role === "sys_admin"
      ? sysAdminSections
      : state.role === "admin"
        ? facilityAdminSections
        : state.role === "maintenance"
          ? maintenanceSections
          : reporterSections;

  const heading =
    Object.entries(pathLabels).find(([path]) => path === pathname)?.[1] ??
    (pathname.startsWith("/issues/")
      ? `Issue ${pathname.replace("/issues/", "")}`
      : pathname.startsWith("/personnel/")
        ? "Personnel Profile"
        : "SmartFacility");

  const searchableReports = useMemo(() => {
    const needle = globalQuery.trim().toLowerCase();
    if (!needle) return [];
    const accessible = state.reports.filter(
      (report) =>
        state.role === "admin" || state.role === "sys_admin" ||
        (state.role === "maintenance" && report.assignedPersonnelId === user.personnelId) ||
        report.reportedById === user.id,
    );
    return accessible
      .filter(
        (report) =>
          report.id.toLowerCase().includes(needle) ||
          report.title.toLowerCase().includes(needle) ||
          report.building.toLowerCase().includes(needle) ||
          report.location.toLowerCase().includes(needle),
      )
      .slice(0, 5);
  }, [globalQuery, state.reports, state.role, user.id, user.personnelId]);

  const renderNavLink = (item: NavItem) => {
    const active =
      item.to === "/"
        ? pathname === "/"
        : pathname === item.to || pathname.startsWith(`${item.to}/`);
    const isCollapsedDesktop = collapsed && !mobileOpen;

    const linkElement = (
      <Link
        key={item.to}
        to={item.to}
        onClick={() => setMobileOpen(false)}
        className={`group relative flex min-h-9 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
          active
            ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
            : "text-sidebar-foreground/75 hover:bg-muted/70 hover:text-sidebar-foreground"
        } ${isCollapsedDesktop ? "justify-center px-0" : ""}`}
      >
        {active && !isCollapsedDesktop && (
          <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-primary" />
        )}
        <item.icon className={`h-[18px] w-[18px] shrink-0 ${active ? "text-primary" : ""}`} />
        {!isCollapsedDesktop && <span className="truncate">{item.label}</span>}
      </Link>
    );

    if (isCollapsedDesktop) {
      return (
        <Tooltip key={item.to}>
          <TooltipTrigger asChild>{linkElement}</TooltipTrigger>
          <TooltipContent side="right">{item.label}</TooltipContent>
        </Tooltip>
      );
    }

    return linkElement;
  };

  const navContent = (
    <>
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-sidebar-border px-4">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className={`flex min-w-0 items-center group ${collapsed && !mobileOpen ? "mx-auto justify-center" : ""}`}
        >
          {collapsed && !mobileOpen ? (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-background/80 p-0.5 border border-border/60 shadow-2xs overflow-hidden transition-transform group-hover:scale-105">
              <img src="/favico.png" alt="SmartFacility" className="h-full w-full object-contain" />
            </span>
          ) : (
            <img
              src="/header.png"
              alt="SmartFacility"
              className="h-9 w-auto max-w-[165px] object-contain transition-transform group-hover:scale-[1.02]"
            />
          )}
        </Link>
        {mobileOpen && (
          <Button
            className="ml-auto"
            variant="ghost"
            size="icon"
            aria-label="Close menu"
            onClick={() => setMobileOpen(false)}
          >
            <X />
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <nav aria-label="Main navigation" className="space-y-5">
          {sections.map((section) => (
            <div key={section.title}>
              {(!collapsed || mobileOpen) && (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {section.title}
                </p>
              )}
              <div className="space-y-1">{section.items.map((item) => renderNavLink(item))}</div>
            </div>
          ))}

          <div>
            {(!collapsed || mobileOpen) && (
              <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Alerts
              </p>
            )}
            {collapsed && !mobileOpen ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    to="/notifications"
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex min-h-9 items-center justify-center rounded-md text-sm transition-colors ${
                      pathname === "/notifications"
                        ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/75 hover:bg-muted/70 hover:text-sidebar-foreground"
                    }`}
                  >
                    <Bell className="h-[18px] w-[18px] shrink-0" />
                    {unread > 0 && (
                      <span className="absolute right-2.5 top-2 h-2 w-2 rounded-full bg-primary" />
                    )}
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="right">
                  Notifications{unread > 0 ? ` (${unread})` : ""}
                </TooltipContent>
              </Tooltip>
            ) : (
              <Link
                to="/notifications"
                onClick={() => setMobileOpen(false)}
                className={`relative flex min-h-9 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                  pathname === "/notifications"
                    ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/75 hover:bg-muted/70 hover:text-sidebar-foreground"
                }`}
              >
                {pathname === "/notifications" && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-primary" />
                )}
                <Bell
                  className={`h-[18px] w-[18px] shrink-0 ${pathname === "/notifications" ? "text-primary" : ""}`}
                />
                <span className="flex-1 truncate">Notifications</span>
                {unread > 0 && (
                  <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    {unread}
                  </span>
                )}
              </Link>
            )}
          </div>
        </nav>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="flex min-h-screen">
        <aside
          className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 md:flex ${
            collapsed ? "w-[4.5rem]" : "w-64"
          }`}
        >
          {navContent}
        </aside>

        {mobileOpen && (
          <div
            className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-[1px] md:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-xl transition-transform duration-200 md:hidden ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {navContent}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <Button
                className="md:hidden"
                variant="ghost"
                size="icon"
                aria-label="Open menu"
                onClick={() => setMobileOpen(true)}
              >
                <Menu />
              </Button>
              <Link
                to="/"
                aria-label="SmartFacility Dashboard"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border/60 bg-background/80 p-1 transition-transform hover:scale-105 md:hidden"
              >
                <img
                  src="/favico.png"
                  alt="SmartFacility"
                  className="h-full w-full object-contain"
                />
              </Link>
              <nav aria-label="Breadcrumb" className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Link to="/" className="hidden items-center gap-1.5 hover:text-foreground sm:inline-flex">
                    <img src="/favico.png" alt="" className="h-4 w-4 object-contain" />
                    <span>SmartFacility</span>
                  </Link>
                  <span className="hidden sm:inline">/</span>
                  <span className="truncate font-semibold text-foreground sm:text-sm">
                    {heading}
                  </span>
                </div>
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
              <div className="relative hidden lg:block">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={globalQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
                  onChange={(event) => setGlobalQuery(event.target.value)}
                  placeholder="Quick search issue ID or room..."
                  aria-label="Global quick search"
                  className="h-9 w-60 bg-background pl-8 text-xs"
                />
                {searchFocused && globalQuery.trim().length > 0 && (
                  <div className="absolute right-0 top-11 z-50 w-80 rounded-md border border-border bg-popover p-1.5 shadow-md">
                    {searchableReports.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-muted-foreground">
                        No matching reports found.
                      </p>
                    ) : (
                      searchableReports.map((report) => (
                        <button
                          key={report.id}
                          type="button"
                          onMouseDown={() => {
                            setGlobalQuery("");
                            navigate({ to: "/issues/$issueId", params: { issueId: report.id } });
                          }}
                          className="flex w-full items-start justify-between gap-2 rounded-sm px-2.5 py-2 text-left text-xs hover:bg-accent"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{report.title}</p>
                            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                              {report.id} · {report.building}, {report.location}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-sm bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {report.status}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleTheme}
                    aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                  >
                    {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Link
                    to="/notifications"
                    className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
                  >
                    <Bell className="h-[18px] w-[18px]" />
                    {unread > 0 && (
                      <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive ring-2 ring-card" />
                    )}
                  </Link>
                </TooltipTrigger>
                <TooltipContent>
                  Notifications{unread > 0 ? ` (${unread} unread)` : ""}
                </TooltipContent>
              </Tooltip>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-md border border-border bg-background px-2 py-1 text-left transition-colors hover:bg-accent focus:outline-hidden focus:ring-2 focus:ring-ring"
                    aria-label="User profile menu"
                  >
                    <Avatar className="h-7 w-7">
                      {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.name} className="object-cover" />}
                      <AvatarFallback className="bg-primary text-[11px] font-semibold text-primary-foreground">
                        {initials(user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="hidden min-w-0 sm:block">
                      <p className="max-w-32 truncate text-xs font-medium text-foreground">
                        {user.name}
                      </p>
                      <p className="truncate text-[10px] text-muted-foreground">
                        {roleDisplayLabel(state.role)}
                      </p>
                    </div>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10 shrink-0">
                        {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.name} className="object-cover" />}
                        <AvatarFallback className="bg-primary text-sm font-semibold text-primary-foreground">
                          {initials(user.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground">{user.name}</p>
                        <p className="text-xs font-normal text-muted-foreground">{user.email}</p>
                        <p className="mt-0.5 text-[11px] font-normal text-muted-foreground">{roleDisplayLabel(state.role)}</p>
                      </div>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile">
                      <UserCircle className="h-4 w-4" /> My Profile
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => {
                      logout();
                      navigate({ to: "/login" });
                    }}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut className="h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="w-full flex-1 px-4 py-5 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-[1480px]">{children}</div>
          </main>

          <footer className="border-t border-border bg-card/50 px-4 py-3 text-center text-xs text-muted-foreground sm:px-6">
            <span className="inline-flex items-center gap-1.5">
              <Link to="/" aria-label="SmartFacility Home" className="inline-flex items-center hover:opacity-80">
                <img src="/favico.png" alt="SmartFacility" className="h-3.5 w-3.5 object-contain" />
              </Link>
              SmartFacility · {state.settings.schoolName} ({state.settings.campus})
            </span>
          </footer>
        </div>
      </div>
    </div>
  );
}
