import { cn } from "@altintel/ui";
import {
  Bell,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  DatabaseZap,
  FlaskConical,
  LayoutDashboard,
  Microscope,
  Search,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  matchPrefix?: string;
};

const navItems: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/scanner", label: "Scanner", icon: Search },
  { to: "/market-lab", label: "Market Lab", icon: FlaskConical },
  { to: "/analysis/BTCUSDT", label: "Deep Analysis", icon: Microscope, matchPrefix: "/analysis" },
  { to: "/watchlist-alerts", label: "Alerts", icon: Bell },
  { to: "/journal", label: "Journal", icon: BookOpen },
  { to: "/settings/data-health", label: "Health", icon: DatabaseZap }
];

export function AppLayout({ children }: { children: ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.localStorage.getItem("altintel.sidebar.collapsed") === "true";
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem("altintel.sidebar.collapsed", String(next));
      return next;
    });
  };

  return (
    <div className="app-grid min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden border-r border-border bg-background/95 py-4 transition-[width,padding] duration-200 lg:flex lg:flex-col",
          sidebarCollapsed ? "w-20 px-2" : "w-64 px-3"
        )}
      >
        <div className={cn("flex items-start gap-2", sidebarCollapsed ? "justify-center" : "justify-between")}>
          <BrandBlock collapsed={sidebarCollapsed} />
          <button
            type="button"
            aria-label={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            title={sidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            onClick={toggleSidebar}
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-border bg-panel text-muted transition hover:border-border-strong hover:text-foreground",
              sidebarCollapsed && "absolute right-[-18px] top-5 bg-background shadow-[0_0_0_1px_rgba(243,240,232,0.08)]"
            )}
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
        <nav className="mt-6 space-y-1">
          {navItems.map((item) => (
            <DesktopNavItem key={item.to} {...item} collapsed={sidebarCollapsed} />
          ))}
        </nav>
      </aside>

      <div className={cn("min-h-screen pb-20 transition-[margin] duration-200 lg:pb-0", sidebarCollapsed ? "lg:ml-20" : "lg:ml-64")}>
        <header className="sticky top-0 z-20 border-b border-border bg-background/92 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex w-full items-center justify-between gap-3">
            <BrandInline />
          </div>
        </header>

        <main className="w-full px-4 py-4 lg:px-6 lg:py-6">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-7 border-t border-border bg-background/96 px-1 py-2 backdrop-blur lg:hidden">
        {navItems.map((item) => (
          <MobileNavItem key={item.to} {...item} />
        ))}
      </nav>
    </div>
  );
}

function BrandBlock({ collapsed = false }: { collapsed?: boolean }) {
  if (collapsed) {
    return (
      <div className="flex h-12 w-12 items-center justify-center rounded-[8px] border border-border bg-panel">
        <div className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-border-strong bg-panel-strong font-mono text-sm font-bold text-green">
          AI
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[8px] border border-border bg-panel p-3">
      <BrandInline />
    </div>
  );
}

function BrandInline() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-8 w-8 items-center justify-center rounded-[8px] border border-border-strong bg-panel-strong font-mono text-sm font-bold text-green">
        AI
      </div>
      <div>
        <div className="text-sm font-semibold leading-none text-foreground">AltIntel</div>
      </div>
    </div>
  );
}

function DesktopNavItem({ to, label, icon: Icon, matchPrefix, collapsed = false }: NavItem & { collapsed?: boolean }) {
  const location = useLocation();
  const prefixActive = matchPrefix ? location.pathname.startsWith(matchPrefix) : false;
  return (
    <NavLink
      to={to}
      title={label}
      className={({ isActive }) =>
        cn(
          "flex h-10 items-center rounded-[6px] text-sm text-muted transition hover:bg-panel hover:text-foreground",
          collapsed ? "justify-center px-0" : "gap-3 px-3",
          (isActive || prefixActive) && "bg-panel-strong text-foreground"
        )
      }
    >
      <Icon className="h-4 w-4" />
      {!collapsed && label}
    </NavLink>
  );
}

function MobileNavItem({ to, label, icon: Icon, matchPrefix }: NavItem) {
  const location = useLocation();
  const prefixActive = matchPrefix ? location.pathname.startsWith(matchPrefix) : false;
  return (
    <NavLink
      to={to}
      aria-label={label}
      title={label}
      className={({ isActive }) =>
        cn(
          "flex min-h-12 flex-col items-center justify-center gap-1 rounded-[6px] text-[10px] text-muted",
          (isActive || prefixActive) && "bg-panel text-foreground"
        )
      }
    >
      <Icon className="h-4 w-4" />
      <span className="max-w-full truncate">{label.split(" ")[0]}</span>
    </NavLink>
  );
}
