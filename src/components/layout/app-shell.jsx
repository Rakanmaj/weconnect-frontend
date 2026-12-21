import Link from "@/router";
import { usePathname, useRouter } from "@/router";
import { AuthError, useAuth } from "@/lib/auth";
import { LayoutDashboard, Briefcase, Code, Award, ClipboardCheck, User, TrendingUp, Bell, CircleUser, Settings, Users, UserCheck, Star, CreditCard, Building2, UsersRound, ShieldCheck, Building, FolderKanban, Activity, Repeat, AlertTriangle, BarChart3, Menu, X, ChevronLeft, LogOut, Search, BadgeCheck, BellRing, BrainCircuit, ChartNoAxesCombined, CircleDollarSign, FileCode2, Handshake, PanelsTopLeft, Repeat2, Route, Scale, SlidersHorizontal, UserRound, UserSearch, WalletCards, } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Logo, LogoMark } from "@/components/brand/logo";
import { useState } from "react";
import { canUseCompanyPath } from '@/lib/company-access';
import { ActionCount, ActionProvider, PageActions, usePendingActions } from "@/components/layout/action-indicators";
import { ShellSearch, ShellSearchTrigger } from '@/components/layout/shell-search';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
const iconMap = {
    LayoutDashboard,
    Briefcase,
    Code,
    Award,
    ClipboardCheck,
    User,
    TrendingUp,
    Bell,
    CircleUser,
    Settings,
    Users,
    UserCheck,
    Star,
    CreditCard,
    Building2,
    UsersRound,
    ShieldCheck,
    Building,
    FolderKanban,
    Activity,
    Repeat,
    AlertTriangle,
    BarChart3,
    BadgeCheck,
    BellRing,
    BrainCircuit,
    ChartNoAxesCombined,
    CircleDollarSign,
    FileCode2,
    Handshake,
    PanelsTopLeft,
    Repeat2,
    Route,
    Scale,
    SlidersHorizontal,
    UserRound,
    UserSearch,
    WalletCards,
};
export function AppShell(props) {
    const {user}=props;
    return <ActionProvider key={user.id+":"+(user.companyAccess?.companyId || "")}><WorkspaceShell {...props}/></ActionProvider>;
}

function WorkspaceShell({ children, navItems, user, portal }) {
    const {sections,total}=usePendingActions();
    const count = href => sections.get(href)?.length || 0;
    const auth = useAuth();
    const router = useRouter();
    const [signOutError, setSignOutError] = useState("");
    const [signingOut, setSigningOut] = useState(false);
    async function signOut(event) {
        event.preventDefault();
        if (signingOut) return;
        setSigningOut(true);
        setSignOutError("");
        try {
            await auth.logout();
            router.replace(portal === "admin" ? "/admin/login" : "/login");
        } catch (error) { setSignOutError(error.message); setSigningOut(false); }
    }
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const portalColors = {
        developer: "border-l-primary",
        company: "border-l-teal",
        admin: "border-l-navy",
    };
    return (<div className="workspace-shell flex min-h-screen bg-slate-50">
      <ShellSearch open={searchOpen} onOpenChange={setSearchOpen} navItems={navItems} portal={portal} />
      {/* Mobile overlay */}
      {sidebarOpen && (<div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setSidebarOpen(false)}/>)}

      {/* Sidebar */}
      <aside className={cn("fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 transition-all duration-200 bg-white", portal === "admin" ? "bg-[#0A1628] border-[#1E293B]" : "bg-white", collapsed ? "w-[68px]" : "w-64", sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")}>
        <div className={cn("flex h-16 items-center border-b px-4", portal === "admin" ? "admin-sidebar-border border-[#1E293B]" : "border-border", collapsed && "justify-center")}>
          {!collapsed && (<Link href="/" className="flex items-center min-w-0">
              <Logo iconSize={28} inverted={portal === "admin"}/>
            </Link>)}
          {collapsed && <LogoMark size={36}/>}
          <button className={cn("ml-auto lg:hidden p-1.5 rounded-[6px]", portal === "admin" ? "hover:bg-white/10 text-white" : "hover:bg-surface")} onClick={() => setSidebarOpen(false)}>
            <X className="h-4 w-4"/>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = iconMap[item.icon] || LayoutDashboard;
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (<Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)} className={cn("group relative flex items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium transition-colors min-w-0 min-h-[44px]", portal === "admin"
                    ? cn("admin-nav-link", isActive && "admin-nav-active")
                    : isActive
                        ? "bg-muted/60 text-foreground border-l-2 border-primary -ml-px pl-[calc(0.5rem-1px)]"
                        : "text-muted hover:bg-muted/40 hover:text-foreground border-l-2 border-transparent", collapsed && "justify-center px-2")} title={collapsed ? item.label : undefined} aria-label={count(item.href) ? item.label+", "+count(item.href)+" actions needed" : item.label}>
                <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all", portal === "admin"
                    ? isActive ? "bg-white/15 text-white" : "bg-white/[0.06] text-slate-300 group-hover:bg-white/10"
                    : isActive ? "bg-primary text-white shadow-sm shadow-primary/20" : "bg-surface text-muted")}>
                  <Icon className="h-[17px] w-[17px]" strokeWidth={2.1}/>
                </span>
                {!collapsed && <span className="truncate">{item.label}</span>}
                <ActionCount count={count(item.href)} className={collapsed ? "absolute -right-1 -top-1" : "ml-auto"}/>
              </Link>);
        })}
        </nav>

        <div className={cn("border-t p-3", portal === "admin" ? "admin-sidebar-border border-[#1E293B]" : "border-border")}>
          <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
            <Avatar name={user.name} size="sm"/>
            {!collapsed && (<div className="min-w-0 flex-1">
                <p className={cn("text-sm font-medium truncate", portal === "admin" ? "admin-user-name text-white" : "text-navy")}>
                  {user.name}
                </p>
                <p className={cn("text-caption truncate capitalize", portal === "admin" && "admin-user-role")}>
                  {portal === 'company' ? user.role : portal}
                </p>
              </div>)}
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className={cn("flex-1 flex flex-col min-w-0 transition-all duration-200", collapsed ? "lg:ml-[68px]" : "lg:ml-64")}>
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 lg:px-8">
          <button className="relative lg:hidden p-2.5 min-h-11 min-w-11 rounded-lg hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary" onClick={() => setSidebarOpen(true)} aria-label={total ? "Open navigation, "+total+" actions needed" : "Open navigation"}>
            <Menu className="h-5 w-5"/>
            <ActionCount count={total} className="absolute right-0 top-0"/>
          </button>
          <button className="relative hidden lg:flex p-2 rounded-[6px] hover:bg-surface text-muted" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}>
            <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")}/>
            {collapsed&&<ActionCount count={total} className="absolute -right-2 -top-1"/>}
          </button>

          <div className="flex-1 max-w-md hidden sm:flex justify-center lg:justify-start">
            <ShellSearchTrigger onOpen={() => setSearchOpen(true)} />
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button type="button" className="sm:hidden flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border/50 text-muted" onClick={() => setSearchOpen(true)} aria-label="Search">
              <Search className="h-5 w-5"/>
            </button>
            <Link href={`/${portal}/notifications`} className="relative flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border/50 text-muted transition-all hover:bg-muted/40 hover:text-foreground" aria-label="Notifications">
              <BellRing className="h-[18px] w-[18px]"/>
              <ActionCount count={count("/"+portal+"/notifications")} className="absolute -right-1 -top-1"/>
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex min-h-11 items-center gap-2 rounded-lg border border-border/50 px-2 hover:bg-muted/40 outline-none focus-visible:ring-2 focus-visible:ring-primary">
                <Avatar name={user.name} size="sm"/>
                <span className="hidden md:inline text-sm font-medium truncate max-w-[8rem]">{user.name}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="truncate">{user.name}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(portal !== "company" || canUseCompanyPath(auth.user, `/${portal}/settings`)) && (
                  <DropdownMenuItem asChild>
                    <Link href={`/${portal}/settings`} className="flex items-center gap-2">
                      <SlidersHorizontal className="h-4 w-4"/> Settings
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={e => { e.preventDefault(); void signOut(e); }} className="text-red-600 focus:text-red-600">
                  <LogOut className="h-4 w-4 mr-2"/> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Content */}
        <main className={cn("flex-1 p-4 lg:p-8 max-w-[1400px] w-full mx-auto pb-24 lg:pb-8", portalColors[portal])}>
          {signOutError && <div className="mb-4"><AuthError message={signOutError} /></div>}
          <PageActions/>
          {children}
        </main>
      </div>

      {/* Mobile bottom nav for developer */}
      {portal === "developer" && (<nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-border bg-white px-2 py-2 lg:hidden">
          {navItems.slice(0, 5).map((item) => {
                const Icon = iconMap[item.icon] || LayoutDashboard;
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                return (<Link key={item.href} href={item.href} className={cn("relative flex flex-col items-center gap-0.5 px-2 py-1 min-w-0", isActive ? "text-primary" : "text-muted")}>
                <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg", isActive ? "bg-primary text-white" : "bg-surface")}>
                  <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={2.1}/>
                </span>
                <span className="text-[10px] truncate max-w-[56px]">{item.label.split(" ")[0]}</span>
                <ActionCount count={count(item.href)} className="absolute right-0 top-0"/>
              </Link>);
            })}
        </nav>)}
    </div>);
}
