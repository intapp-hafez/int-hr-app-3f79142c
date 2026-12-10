export type AdminPageCategory =
  | "general"
  | "core_hr"
  | "attendance"
  | "finance"
  | "operations"
  | "settings";

export type AdminNavItemDef = {
  to: string;
  slug: string;
  label: string;
  i18nKey?: string;
  category: AdminPageCategory;
  icon: string;
  exact?: boolean;
  aliases?: string[];
};

export type AdminNavEntryDef =
  | { type: "item"; item: AdminNavItemDef }
  | {
      type: "group";
      group: {
        id: string;
        label: string;
        i18nKey?: string;
        icon: string;
        items: AdminNavItemDef[];
      };
    };

/**
 * Single Source of Truth for the Admin Sidebar ("slider").
 * Any new item added here is AUTOMATICALLY registered in PERMISSION_PAGES
 * (/admin/settings/roles?tab=allowed-pages) and route access control.
 */
export const ADMIN_SIDEBAR_DEF: AdminNavEntryDef[] = [
  {
    type: "item",
    item: {
      to: "/admin",
      slug: "dashboard",
      label: "Dashboard",
      i18nKey: "dashboard",
      category: "general",
      icon: "LayoutDashboard",
      exact: true,
    },
  },
  {
    type: "item",
    item: {
      to: "/admin/projects",
      slug: "projects",
      label: "Projects",
      i18nKey: "projects",
      category: "general",
      icon: "Folder",
    },
  },
  {
    type: "item",
    item: {
      to: "/admin/chat",
      slug: "chat",
      label: "Messages & Chat",
      i18nKey: "messagesAndChat",
      category: "general",
      icon: "MessageSquare",
      aliases: ["/admin/sticky-notes"],
    },
  },
  {
    type: "group",
    group: {
      id: "employees",
      label: "Employees",
      i18nKey: "employees",
      icon: "Users",
      items: [
        {
          to: "/admin/employees",
          slug: "employees",
          label: "Employees",
          i18nKey: "employees",
          category: "core_hr",
          icon: "Users",
          aliases: ["/admin/activity-timeline", "/admin/manpower", "/admin/reassign-managers"],
        },
        {
          to: "/admin/contracts",
          slug: "contracts",
          label: "Contracts",
          i18nKey: "contracts",
          category: "core_hr",
          icon: "FileSignature",
        },
        {
          to: "/admin/kpi-evaluations",
          slug: "kpi-evaluations",
          label: "KPI Evaluations",
          i18nKey: "kpiEvaluations",
          category: "core_hr",
          icon: "Award",
        },
        {
          to: "/admin/recruitment",
          slug: "recruitment",
          label: "Recruitment",
          category: "core_hr",
          icon: "Briefcase",
        },
      ],
    },
  },
  {
    type: "group",
    group: {
      id: "operations",
      label: "Operations",
      i18nKey: "operations",
      icon: "Sliders",
      items: [
        {
          to: "/admin/attendance",
          slug: "attendance",
          label: "Attendance",
          i18nKey: "attendance",
          category: "attendance",
          icon: "Clock",
        },
        {
          to: "/admin/tracking",
          slug: "tracking",
          label: "Live Tracking",
          category: "operations",
          icon: "Navigation",
        },
        {
          to: "/admin/geofencing",
          slug: "geofencing",
          label: "Geo-Fencing",
          i18nKey: "geofencing",
          category: "operations",
          icon: "MapPin",
          aliases: ["/admin/work-locations"],
        },
        {
          to: "/admin/applied-trip-allowances",
          slug: "applied-trip-allowances",
          label: "Applied Trip Allowances",
          category: "attendance",
          icon: "Navigation",
        },
        {
          to: "/admin/trip-allowances",
          slug: "trip-allowances",
          label: "Trip Allowance Management",
          category: "attendance",
          icon: "Wallet",
        },
        {
          to: "/admin/leaves",
          slug: "leaves",
          label: "Leaves",
          i18nKey: "leaves",
          category: "attendance",
          icon: "CalendarDays",
        },
        {
          to: "/admin/audit",
          slug: "audit",
          label: "Audit Logs",
          i18nKey: "auditLogs",
          category: "operations",
          icon: "ScrollText",
          aliases: [
            "/admin/biometrics-health",
            "/admin/face-notifications",
            "/admin/biometric-terminals",
            "/admin/notification-activity",
          ],
        },
      ],
    },
  },
  {
    type: "group",
    group: {
      id: "payrolls",
      label: "Payrolls",
      i18nKey: "payrolls",
      icon: "Wallet",
      items: [
        {
          to: "/admin/payroll",
          slug: "payroll",
          label: "Payroll",
          i18nKey: "payroll",
          category: "finance",
          icon: "Wallet",
          aliases: ["/admin/payroll-settings"],
        },
        {
          to: "/admin/advances",
          slug: "advances",
          label: "Advances",
          i18nKey: "advances",
          category: "finance",
          icon: "Banknote",
        },
      ],
    },
  },
  {
    type: "item",
    item: {
      to: "/admin/reports",
      slug: "reports",
      label: "Reports",
      i18nKey: "reports",
      category: "operations",
      icon: "FileBarChart2",
    },
  },
  {
    type: "item",
    item: {
      to: "/admin/directory",
      slug: "directory",
      label: "Directory",
      i18nKey: "directory",
      category: "core_hr",
      icon: "Building2",
    },
  },
  {
    type: "item",
    item: {
      to: "/admin/settings",
      slug: "settings",
      label: "Settings",
      i18nKey: "settings",
      category: "settings",
      icon: "Settings",
    },
  },
  {
    type: "item",
    item: {
      to: "/admin/org-chart",
      slug: "org-chart",
      label: "Org Chart",
      i18nKey: "orgChart",
      category: "core_hr",
      icon: "Network",
    },
  },
];

/**
 * Additional admin sub-pages not shown directly in the top-level sidebar
 * that also support role/user page permissions.
 */
export const EXTRA_ADMIN_PAGES: AdminNavItemDef[] = [
  { to: "/admin/employee-access", slug: "employee-access", label: "Employee Access", category: "core_hr", icon: "KeyRound" },
  { to: "/admin/leaves-requests", slug: "leaves-requests", label: "Leave Requests", category: "attendance", icon: "CalendarDays" },
  { to: "/admin/shifts", slug: "shifts", label: "Shifts", category: "attendance", icon: "Clock" },
  { to: "/admin/holidays", slug: "holidays", label: "Holidays", category: "attendance", icon: "CalendarDays" },
  { to: "/admin/holiday-types", slug: "holiday-types", label: "Holiday Types", category: "attendance", icon: "CalendarDays" },
  { to: "/admin/allowances", slug: "allowances", label: "Allowances", category: "finance", icon: "Calculator" },
  { to: "/admin/late-penalties", slug: "late-penalties", label: "Late Penalties", category: "finance", icon: "AlertTriangle" },
  { to: "/admin/targets-overtime", slug: "targets-overtime", label: "Targets / Overtime", category: "finance", icon: "TrendingUp" },
  { to: "/admin/kpis", slug: "kpis", label: "KPIs", category: "finance", icon: "BarChart3" },
  { to: "/admin/networks", slug: "networks", label: "Networks & Devices", category: "operations", icon: "Network", aliases: ["/admin/devices"] },
  { to: "/admin/settings/roles", slug: "roles", label: "Roles & Permissions", category: "settings", icon: "Shield" },
];

export type PermissionPageDef = {
  slug: string;
  label: string;
  category: AdminPageCategory;
  path: string;
  icon: string;
};

/**
 * Automatically built from ADMIN_SIDEBAR_DEF + EXTRA_ADMIN_PAGES (deduplicated by slug).
 */
export const ALL_ADMIN_PERMISSION_PAGES: PermissionPageDef[] = (() => {
  const seen = new Set<string>();
  const out: PermissionPageDef[] = [];
  const push = (item: AdminNavItemDef) => {
    if (seen.has(item.slug)) return;
    seen.add(item.slug);
    out.push({
      slug: item.slug,
      label: item.label,
      category: item.category,
      path: item.to,
      icon: item.icon,
    });
  };
  for (const entry of ADMIN_SIDEBAR_DEF) {
    if (entry.type === "item") push(entry.item);
    else entry.group.items.forEach(push);
  }
  EXTRA_ADMIN_PAGES.forEach(push);
  return out;
})();

const ROUTE_MATCHERS: { prefix: string; slug: string; exact?: boolean }[] = (() => {
  const list: { prefix: string; slug: string; exact?: boolean }[] = [];
  const collect = (item: AdminNavItemDef) => {
    list.push({ prefix: item.to, slug: item.slug, exact: item.exact });
    for (const a of item.aliases ?? []) list.push({ prefix: a, slug: item.slug });
  };
  for (const entry of ADMIN_SIDEBAR_DEF) {
    if (entry.type === "item") collect(entry.item);
    else entry.group.items.forEach(collect);
  }
  EXTRA_ADMIN_PAGES.forEach(collect);
  // Longest prefix first so /admin/settings/roles matches before /admin/settings, and /admin last
  return list.sort((a, b) => b.prefix.length - a.prefix.length);
})();

export function resolveAdminPageSlug(path: string): string | null {
  if (path === "/admin" || path === "/admin/") return "dashboard";
  for (const m of ROUTE_MATCHERS) {
    if (m.exact) {
      if (path === m.prefix) return m.slug;
    } else if (path.startsWith(m.prefix)) {
      return m.slug;
    }
  }
  return null;
}
