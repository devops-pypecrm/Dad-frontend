import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { cn, isAdmin, isOrgAdmin, isSuperAdmin, isManager, canAccessSettings, formatRoleName } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Users,
  ArrowLeftRight,
  Building,
  Target,
  CheckSquare,
  Megaphone,
  Presentation,
  Settings,
  LogOut,
  Zap,
  GitBranch,
  MapPin,
  Phone,
  PhoneCall,
  Package,
  FileText,
  FileInput,
  Mail,
  Trophy,
  CalendarDays,
  ListChecks,
  Copy,
  Network,
  Sparkles,
  Newspaper,
  Flame,
  PenLine,
  TrendingUp,
  Lightbulb,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  RefreshCw,
  AlertTriangle,
  Globe,
  CreditCard,
  Smartphone,
  Percent,
  Bug,
  MailQuestion,
  Contact as ContactIcon,
  UsersRound,
  BookOpen,
  Trash2,
  PlayCircle,
  Inbox,
  Bot,
  FileCheck2,
  Reply,
  Sprout,
  ToggleRight,
  Instagram as InstagramIcon,
  UserPlus as UserPlusIcon,
  History,
  Send,
  Plug,
  Receipt,
  BellRing,
  BarChart3,
  Wrench,
  MessageSquare,
  CalendarClock,
  BrainCircuit,
  UsersRound as TeamIcon,
  Workflow,
  HeartPulse,
  MessagesSquare,
  SlidersHorizontal,
  PartyPopper,
  Snowflake,
  TreeDeciduous,
  Gift,
  Star,
  Candy,
} from "lucide-react";
import { WhatsAppLogo } from "@/components/icons/BrandLogos";
import Logo from "./Logo";
import { SidebarScene, TwoSnowmen } from "@/components/christmas/ChristmasArt";
import { useChristmasTheme } from "@/hooks/useChristmasTheme";
import { memo, useState, useEffect } from "react";
import { api } from "@/services/api";
import { clearAndroidToken } from "@/utils/androidBridge";
import { useSocket } from "@/contexts/useSocket";

// Emoji icon so the scheduling section stands apart from the line icons
/** Christmas-theme swaps: only icons whose meaning survives (snowflake = dashboard, gift = products, star = goals, bell = announce...). */
const XMAS_ICONS = new Map<unknown, unknown>([
  [LayoutDashboard, Snowflake], [Package, Gift], [Trophy, Star], [Target, Star],
  [Megaphone, BellRing], [Users, TwoSnowmen], [Sprout, TreeDeciduous], [Percent, Candy],
]);

const XIcon = ({ icon, xmas, ...props }: { icon: any; xmas: boolean; className?: string }) => {
  const Icon = (xmas && XMAS_ICONS.get(icon)) || icon;
  return <Icon {...props} />;
};

const SchedulingEmoji = ({ className }: { className?: string }) => (
  <span className={cn("inline-flex items-center justify-center text-[13px] leading-none", className)} aria-hidden>🗓️</span>
);

const menuGroups = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      // { title: "Analytics", href: "/analytics", icon: PieChart, role: "org_admin" },
    ]
  },
  {
    title: "Sales Engine",
    items: [
      { title: "Leads", href: "/leads", icon: Users },
      { title: "Lead Transfers", href: "/leads/transfers", icon: ArrowLeftRight },
      { title: "Transfer Log", href: "/leads/transfer-log", icon: History, role: "admin" },
      { title: "Re-Enquiries", href: "/re-enquiries", icon: RefreshCw, role: "admin" },
      { title: "Duplicates", href: "/duplicates", icon: Copy, role: "admin" },
      { title: "Accounts", href: "/accounts", icon: Building },
      { title: "Contacts", href: "/contacts", icon: ContactIcon },
      { title: "Opportunities", href: "/opportunities", icon: Target },
      { title: "Products", href: "/products", icon: Package },
      { title: "EMI Schedules", href: "/emi-schedules", icon: CreditCard },
      { title: "Incentives", href: "/sales/commissions", icon: Percent },
      { title: "Sales Targets", href: "/sales-targets", icon: Trophy },
    ]
  },
  {
    title: "Productivity",
    items: [
      { title: "Follow-ups", href: "/follow-ups", icon: ListChecks },
      { title: "Calendar", href: "/calendar", icon: CalendarDays },
      // { title: "Goals", href: "/goals", icon: Trophy, role: "org_admin" },
      { title: "Reports", href: "/reports", icon: FileText },
      // { title: "AI Writer", href: "/ai-writer", icon: Sparkles, role: "org_admin" },
    ]
  },
  {
    title: "Marketing",
    items: [
      { title: "Campaigns", href: "/marketing", icon: Megaphone, role: "admin" },
      { title: "Ads Manager", href: "/marketing/ads-manager", icon: Presentation, role: "admin" },
      { title: "SMS", href: "/marketing/sms", icon: Smartphone, role: "admin" },
      { title: "Web Forms", href: "/marketing/forms", icon: FileInput, role: "admin" },
      { title: "Email Lists", href: "/marketing/lists", icon: Mail, role: "admin" },
    ]
  },
  {
    title: "AI Insights",
    items: [
      { title: "Insights Overview", href: "/ai-insights/overview", icon: BrainCircuit, role: "admin" },
      { title: "Team Performance", href: "/ai-insights/team", icon: TeamIcon, role: "admin" },
      { title: "Pipeline & Leads", href: "/ai-insights/pipeline", icon: Workflow, role: "admin" },
      { title: "Customer Feedback", href: "/ai-insights/feedback", icon: HeartPulse, role: "admin" },
      { title: "Ask AI", href: "/ai-insights/chat", icon: MessagesSquare, role: "admin" },
      { title: "AI Settings", href: "/ai-insights/settings", icon: SlidersHorizontal, role: "admin" },
    ]
  },
  {
    title: "WhatsApp",
    items: [
      { title: "Team Inbox", href: "/whatsapp/inbox", icon: Inbox },
      { title: "Templates", href: "/whatsapp/templates", icon: FileCheck2, role: "admin" },
      { title: "Campaigns", href: "/whatsapp/campaigns", icon: Megaphone, role: "admin" },
      { title: "Chatbot & AI", href: "/whatsapp/chatbot", icon: Bot, role: "admin" },
      { title: "Auto Responder", href: "/whatsapp/responder", icon: Reply, role: "admin" },
      { title: "Lead Nurturing", href: "/whatsapp/nurturing", icon: Sprout, role: "admin" },
      { title: "Automations", href: "/whatsapp/automations", icon: Zap, role: "admin" },
      { title: "Analytics", href: "/whatsapp/analytics", icon: BarChart3, role: "admin" },
      { title: "Growth Tools", href: "/whatsapp/tools", icon: Wrench, role: "admin" },
      { title: "WhatsApp Settings", href: "/whatsapp/settings", icon: WhatsAppLogo, role: "admin" },
    ]
  },
  {
    title: "WhatsApp Bot",
    items: [
      { title: "My WhatsApp", href: "/my-whatsapp", icon: Smartphone },
      { title: "Bot Chats", href: "/wa-bot", icon: Bot },
      { title: "Connect Number", href: "/wa-bot/connect", icon: Smartphone },
      { title: "Bot Settings", href: "/wa-bot/settings", icon: Settings },
    ]
  },
  {
    title: "Instagram",
    items: [
      { title: "Shared Inbox", href: "/instagram/inbox", icon: InstagramIcon },
      { title: "Instagram Chatbots", href: "/instagram/chatbots", icon: Bot, role: "admin" },
      { title: "Ask To Follow", href: "/instagram/ask-to-follow", icon: UserPlusIcon, role: "admin" },
      { title: "Insights", href: "/instagram/insights", icon: BarChart3, role: "admin" },
      { title: "Comments", href: "/instagram/comments", icon: MessageSquare, role: "admin" },
      { title: "Publishing", href: "/instagram/publishing", icon: CalendarClock, role: "admin" },
      { title: "DM Setup", href: "/instagram/dm-setup", icon: Wrench, role: "admin" },
    ]
  },
  {
    title: "Happilee",
    items: [
      { title: "Overview", href: "/happilee/overview", icon: Plug },
      { title: "Templates", href: "/happilee/templates", icon: FileText },
      { title: "Send & Broadcast", href: "/happilee/send", icon: Send },
      { title: "Message Log", href: "/happilee/messages", icon: History },
      { title: "Docs", href: "/happilee/docs", icon: BookOpen },
    ]
  },
  {
    title: "Bonvoice",
    items: [
      { title: "Call Log", href: "/bonvoice/calls", icon: PhoneCall },
      { title: "Bonvoice Setup", href: "/bonvoice/setup", icon: Wrench, role: "admin" },
    ]
  },
  {
    title: "Field Force",
    items: [
      { title: "Field Operations", href: "/field-force", icon: MapPin },
    ]
  },
  {
    title: "Connect",
    items: [
      { title: "Call Logs", href: "/calls", icon: PhoneCall },
      { title: "Call Insights", href: "/calls/insights", icon: Sparkles },
      // { title: "Communications", href: "/communications", icon: Phone, role: "org_admin" },
    ]
  },
  {
    title: "Scheduling",
    items: [
      { title: "Event Types", href: "/scheduling/event-types", icon: SchedulingEmoji, role: undefined },
      { title: "Availability", href: "/scheduling/availability", icon: SchedulingEmoji, role: undefined },
      { title: "Bookings", href: "/scheduling/bookings", icon: SchedulingEmoji, role: undefined },
    ]
  },
  {
    title: "AI",
    items: [
      { title: "Assistant", href: "/ai/assistant", icon: Sparkles, role: "org_admin" },
      { title: "Daily Briefing", href: "/ai/briefing", icon: Newspaper, role: "org_admin" },
      { title: "Hot Leads", href: "/ai/hot-leads", icon: Flame, role: "org_admin" },
      { title: "Smart Compose", href: "/ai/compose", icon: PenLine, role: "org_admin" },
      { title: "Forecast & Risk", href: "/ai/forecast", icon: TrendingUp, role: "org_admin" },
      { title: "Team Coach", href: "/ai/coach", icon: Lightbulb, role: "org_admin" },
    ]
  },
  {
    title: "System",
    items: [
      { title: "Training", href: "/training", icon: BookOpen },
      { title: "Workflows", href: "/workflows", icon: GitBranch, feature: "workflow_automation" },
      { title: "Automation", href: "/automation", icon: Zap, feature: "workflow_automation" },
      { title: "Hierarchy", href: "/organisation/hierarchy", icon: Network, role: "admin" },
      { title: "Trash", href: "/trash", icon: Trash2, role: "org_admin" },
      { title: "Settings", href: "/settings", icon: Settings },
      { title: "Report Issue", href: "/issues", icon: Bug },
    ]
  },
];

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (value: boolean) => void;
}

// recursive team member component
const TeamMemberItem = ({ member, level = 0 }: { member: any, level?: number }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [subordinates, setSubordinates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { onlineUsers } = useSocket();
  const isOnline = onlineUsers.includes(member.id);

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isExpanded && member.hasSubordinates && subordinates.length === 0) {
      setIsLoading(true);
      api.get(`/users/my-team?parentId=${member.id}`)
        .then(res => setSubordinates(res.data.team || []))
        .finally(() => setIsLoading(false));
    }
    setIsExpanded(!isExpanded);
  };

  return (
    <div className="space-y-1">
      <div
        className={cn(
          "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-sidebar-hover/50 transition-colors cursor-pointer group",
          level > 0 && "ml-4 border-l border-sidebar-border/30"
        )}
        onClick={() => navigate(`/users/${member.id}`)}
      >
        <div className="relative shrink-0">
          <div className="h-6 w-6 rounded-full bg-sidebar-active/20 flex items-center justify-center text-[10px] font-bold text-sidebar-active">
            {member.firstName?.charAt(0)}{member.lastName?.charAt(0)}
          </div>
          {isOnline && (
            <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full bg-green-500 border border-sidebar-bg ring-1 ring-green-500/20 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-sidebar-text truncate group-hover:text-sidebar-active transition-colors">
            {member.firstName} {member.lastName}
          </p>
          <p className="text-[10px] text-sidebar-text/60 truncate font-medium">{formatRoleName(member.role)}</p>
        </div>
        {member.hasSubordinates && (
          <button
            onClick={handleToggle}
            className="h-5 w-5 rounded-md hover:bg-sidebar-hover flex items-center justify-center text-sidebar-text/60 hover:text-sidebar-text transition-all"
          >
            {isLoading ? (
              <div className="h-3 w-3 border-2 border-sidebar-active/30 border-t-sidebar-active rounded-full animate-spin" />
            ) : (
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", isExpanded && "rotate-180")} />
            )}
          </button>
        )}
      </div>
      {isExpanded && subordinates.length > 0 && (
        <div className="space-y-1">
          {subordinates.map(sub => (
            <TeamMemberItem key={sub.id} member={sub} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

export function SidebarContent({ isCollapsed, setIsCollapsed }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const xmas = useChristmasTheme();

  const [user, setUser] = useState(() => {
    const userStr = localStorage.getItem('userInfo');
    if (userStr) {
      try { return JSON.parse(userStr); } catch (e) { console.error(e); }
    }
    return null;
  });

  useEffect(() => {
    const handleRefresh = (e: any) => {
      if (e.detail) setUser(e.detail);
    };
    window.addEventListener('auth-refresh', handleRefresh);
    return () => window.removeEventListener('auth-refresh', handleRefresh);
  }, []);

  const userIsSuperAdmin = isSuperAdmin(user);

  const { data: pendingLostApprovals = [] } = useQuery({
    queryKey: ["lost-approvals"],
    queryFn: async () => {
      const res = await api.get("/opportunities/lost-approvals");
      return (res.data?.opportunities || []) as any[];
    },
    enabled: !!user && !userIsSuperAdmin,
    refetchInterval: 60000,
  });
  const lostApprovalsCount = pendingLostApprovals.length;

  // My Team data for sidebar hierarchy
  const [teamData, setTeamData] = useState<{ team: any[]; managedBranches: any[] }>({ team: [], managedBranches: [] });
  const [teamExpanded, setTeamExpanded] = useState(false);
  const [systemExpanded, setSystemExpanded] = useState(false);

  // Auto-expand System group if active page is under System
  useEffect(() => {
    const isSystemRoute = ['/training', '/workflows', '/automation', '/organisation/hierarchy', '/trash', '/settings', '/issues'].some(
      route => pathname === route || pathname.startsWith(route + '/')
    );
    if (isSystemRoute) {
      setSystemExpanded(true);
    }
  }, [pathname]);

  useEffect(() => {
    if (user && !userIsSuperAdmin) {
      api.get('/users/my-team')
        .then(res => setTeamData(res.data || { team: [], managedBranches: [] }))
        .catch(() => { });
    }
  }, [user, userIsSuperAdmin]);



  const handleLogout = () => {
    localStorage.removeItem('userInfo');
    localStorage.removeItem('autoLogin');
    clearAndroidToken();
    navigate('/login');
  };

  const whatsAppEnabled = Array.isArray(user?.organisation?.enabledFeatures) && user.organisation.enabledFeatures.includes('whatsapp');

  const instagramEnabled = Array.isArray(user?.organisation?.enabledFeatures) && user.organisation.enabledFeatures.includes('instagram');

  const aiEnabled = Array.isArray(user?.organisation?.enabledFeatures) && user.organisation.enabledFeatures.includes('ai_assistant');

  const orgEnabledFeatures: string[] = Array.isArray(user?.organisation?.enabledFeatures) ? user.organisation.enabledFeatures : [];

  const filteredGroups = userIsSuperAdmin ? [] : menuGroups.filter(g => (g.title !== 'WhatsApp' || whatsAppEnabled) && (g.title !== 'Instagram' || instagramEnabled) && (g.title !== 'Happilee' || orgEnabledFeatures.includes('happilee')) && (g.title !== 'Bonvoice' || orgEnabledFeatures.includes('bonvoice')) && (g.title !== 'AI Insights' || orgEnabledFeatures.includes('ai_insights')) && (g.title !== 'AI' || aiEnabled)).map(group => ({
    ...group,
    items: group.items.filter(item => {
      if (item.title === 'Settings') return canAccessSettings(user);
      if ((item as any).feature && !orgEnabledFeatures.includes((item as any).feature)) return false;
      if (item.role === 'admin' && !isAdmin(user)) return false;
      if (item.role === 'org_admin' && !isOrgAdmin(user)) return false;
      if (item.role === 'manager' && !isManager(user)) return false;
      return true;
    })
  })).filter(group => group.items.length > 0);

  // Several feature routes are nested below a broader route (for example
  // /leads/transfers also starts with /leads). Select only the longest,
  // most-specific matching menu href so two entries can never be active.
  const activeMenuHref = filteredGroups
    .flatMap(group => group.items)
    .filter(item => pathname === item.href || pathname.startsWith(item.href + '/'))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className={cn(
      "sb-root flex flex-col h-full bg-sidebar-bg text-sidebar-text transition-all duration-300 border-r border-sidebar-border overflow-hidden",
      isCollapsed ? "w-20" : "w-64"
    )}>
      {/* Logo & Toggle - Fixed Height Section */}
      <div className={cn(
        "relative flex h-20 items-center shrink-0",
        isCollapsed ? "justify-center px-0" : "justify-between px-6"
      )}>
        <Link to="/dashboard" className="flex items-center gap-3">
          <Logo size="lg" showText={!isCollapsed} />
        </Link>
        {!isCollapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(true)}
            className="h-8 w-8 text-sidebar-text bg-sidebar-hover/50 hover:text-sidebar-text hover:bg-sidebar-hover rounded-full"
          >
            <ChevronLeft className="h-4 w-4 stroke-[1.75]" />
          </Button>
        )}

      </div>

      {/* Scrollable Navigation Area */}
      <nav data-tour="sidebar-nav" className="flex-1 overflow-y-auto py-4 px-3 scrollbar-hide overflow-x-hidden">
        <div className="space-y-6">
          {/* Super Admin Section */}
          {userIsSuperAdmin && (
            <div className="mb-2 space-y-1">
              <Link to="/super-admin" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname === '/super-admin' ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <ShieldCheck className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname === '/super-admin' ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Dashboard</span>}
              </Link>
              <Link to="/super-admin?tab=overview" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname === '/super-admin' && (!location.search || location.search.includes('tab=overview')) ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <Building className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", (pathname === '/super-admin' && (!location.search || location.search.includes('tab=overview'))) ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Organisations</span>}
              </Link>
              <Link to="/super-admin?tab=plans" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                location.search.includes('tab=plans') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <CreditCard className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", location.search.includes('tab=plans') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>License Plans</span>}
              </Link>
              <Link to="/super-admin?tab=training" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                location.search.includes('tab=training') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <PlayCircle className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", location.search.includes('tab=training') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Training Videos</span>}
              </Link>
              <Link to="/super-admin?tab=features" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                location.search.includes('tab=features') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <ToggleRight className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", location.search.includes('tab=features') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Feature Settings</span>}
              </Link>
              <Link to="/super-admin/billing" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/billing') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <Receipt className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/billing') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Billing</span>}
              </Link>
              <Link to="/super-admin/seo" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/seo') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <Globe className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/seo') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>SEO Panel</span>}
              </Link>
              <Link to="/super-admin/appearance" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/appearance') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <PartyPopper className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/appearance') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Appearance</span>}
              </Link>
              <Link to="/super-admin?tab=roles" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                location.search.includes('tab=roles') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <ShieldCheck className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", location.search.includes('tab=roles') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>System Roles</span>}
              </Link>
              <Link to="/super-admin/restore" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/restore') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <AlertTriangle className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/restore') ? "text-sidebar-bg text-red-500" : "text-red-400 group-hover:text-red-500")} />
                {!isCollapsed && <span className="text-red-400 group-hover:text-red-500">Restore Data</span>}
              </Link>
              <Link to="/super-admin/enquiries" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/enquiries') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <MailQuestion className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/enquiries') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Enquiries</span>}
              </Link>
              <Link to="/super-admin/broadcasts" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/broadcasts') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <Megaphone className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/broadcasts') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Broadcasts</span>}
              </Link>
              <Link to="/super-admin/issues" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/issues') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <Bug className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/issues') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Reported Issues</span>}
              </Link>
              <Link to="/super-admin/helper-logs" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/helper-logs') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <PhoneCall className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/helper-logs') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Helper Logs</span>}
              </Link>
              <Link to="/super-admin/notification-audit" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/notification-audit') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <BellRing className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/notification-audit') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>Notification Audit</span>}
              </Link>
              <Link to="/super-admin/ai-integration" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/super-admin/ai-integration') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <Sparkles className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/super-admin/ai-integration') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>AI Integration</span>}
              </Link>
              <Link to="/settings" className={cn(
                "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                pathname.startsWith('/settings') ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
              )}>
                <Settings className={cn("h-5 w-5 shrink-0 transition-colors stroke-[1.75]", pathname.startsWith('/settings') ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text")} />
                {!isCollapsed && <span>General Settings</span>}
              </Link>
            </div>
          )}

          {/* Filtered Grouped Menu */}
          {filteredGroups.map((group, groupIndex) => {
            if (group.title === "System") {
              const isAnySystemActive = ['/training', '/workflows', '/automation', '/organisation/hierarchy', '/trash', '/settings', '/issues'].some(
                route => pathname === route || pathname.startsWith(route + '/')
              );
              
              return (
                <div key={groupIndex}>
                  {groupIndex > 0 && <div className="mx-3 mt-2 mb-3 border-t border-sidebar-text/15" />}
                  <div className="space-y-1">
                  {/* Collapsible System Button Header */}
                  <button
                    onClick={() => {
                      if (isCollapsed) {
                        setIsCollapsed(false);
                      }
                      setSystemExpanded(!systemExpanded);
                    }}
                    className={cn(
                      "w-full group flex items-center justify-between rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                      isAnySystemActive 
                        ? "bg-sidebar-active text-white hover:bg-sidebar-active/90" 
                        : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                      isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Settings className={cn(
                        "h-5 w-5 shrink-0 transition-colors stroke-[1.75]",
                        isAnySystemActive ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text"
                      )} />
                      {!isCollapsed && <span>System</span>}
                    </div>
                    {!isCollapsed && (
                      <ChevronDown className={cn(
                        "h-4 w-4 shrink-0 transition-transform text-sidebar-text/60 group-hover:text-sidebar-text/80", 
                        systemExpanded && "rotate-180"
                      )} />
                    )}
                  </button>

                  {/* Collapsible System Sub-items list */}
                  {systemExpanded && !isCollapsed && (
                    <div className="pl-4 ml-4 border-l border-sidebar-border/30 space-y-1 mt-1 transition-all duration-200">
                      {group.items.map((item, itemIndex) => {
                        const isActive = activeMenuHref === item.href;
                        return (
                          <Link
                            key={itemIndex}
                            to={item.href}
                            className={cn(
                              "group flex items-center gap-3 rounded-[10px] px-4 py-2.5 text-xs font-medium transition-all duration-200",
                              isActive ? "bg-sidebar-active text-white" : "text-sidebar-text/70 hover:text-sidebar-text hover:bg-sidebar-hover/40"
                            )}
                          >
                            <XIcon icon={item.icon} xmas={xmas} className={cn(
                              "h-4 w-4 shrink-0 transition-colors stroke-[1.75]",
                              isActive ? "text-white" : "text-sidebar-text/60 group-hover:text-sidebar-text"
                            )} />
                            <span className="flex-1 truncate">{item.title}</span>
                            {item.href === "/opportunities" && lostApprovalsCount > 0 && (
                              <span className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold bg-amber-500 text-white">
                                {lostApprovalsCount}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                  </div>
                </div>
              );
            }

            return (
              <div key={groupIndex}>
                {groupIndex > 0 && <div className="mx-3 mt-2 mb-3 border-t border-sidebar-text/15" />}
                <div className="space-y-1">
                {!isCollapsed && (
                  <div className="px-3 text-xs font-medium text-sidebar-text/70 uppercase tracking-wider mb-2 mt-2">
                    {group.title}
                  </div>
                )}
                {group.items.map((item, itemIndex) => {
                  const isActive = activeMenuHref === item.href;
                  return (
                    <Link
                      key={itemIndex}
                      to={item.href}
                      className={cn(
                        "group flex items-center gap-3 rounded-[10px] px-4 py-3 text-sm font-medium transition-all duration-200",
                        isActive ? "bg-sidebar-active text-white" : "text-sidebar-text/80 hover:text-sidebar-text hover:bg-sidebar-hover",
                        isCollapsed && "justify-center px-0 w-12 h-12 mx-auto"
                      )}
                    >
                      <XIcon icon={item.icon} xmas={xmas} className={cn(
                        "h-5 w-5 shrink-0 transition-colors stroke-[1.75]",
                        isActive ? "text-white" : "text-sidebar-text/70 group-hover:text-sidebar-text"
                      )} />
                      {!isCollapsed && <span>{item.title}</span>}
                    </Link>
                  );
                })}
                </div>
              </div>
            );
          })}
        </div>
      </nav>

      {/* My Team - Collapsible hierarchy section */}
      {!isCollapsed && teamData.team.length > 0 && (
        <div className="border-t border-sidebar-border shrink-0">
          <button
            onClick={() => setTeamExpanded(!teamExpanded)}
            className="w-full flex items-center justify-between px-4 py-3 text-xs font-medium text-sidebar-text/70 uppercase tracking-wider hover:text-sidebar-text transition-colors"
          >
            <div className="flex items-center gap-2">
              <UsersRound className="h-3.5 w-3.5" />
              <span>My Team ({teamData.team.length})</span>
            </div>
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", teamExpanded && "rotate-180")} />
          </button>
          {teamExpanded && (
            <div className="px-3 pb-3 space-y-1 max-h-60 overflow-y-auto scrollbar-hide">
              {teamData.team.map((member: any) => (
                <TeamMemberItem key={member.id} member={member} />
              ))}
            </div>
          )}
        </div>
      )}

      {xmas && !isCollapsed && <SidebarScene className="xmas-scene" />}

      {/* Footer - Fixed Height Section */}
      <div className="p-4 border-t border-sidebar-border bg-sidebar-bg mt-auto shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="h-9 w-9 rounded-lg bg-sidebar-active flex items-center justify-center text-sm font-bold text-sidebar-bg shadow-sm">
              {user?.firstName?.charAt(0) || 'U'}
            </div>
            <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-green-500 border-2 border-sidebar-bg shadow-[0_0_8px_rgba(34,197,94,0.4)]" />
          </div>
          {!isCollapsed && (
            <>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-bold truncate text-sidebar-text">{user?.firstName} {user?.lastName}</p>
                  {user?.role && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-sidebar-hover text-sidebar-text/80 font-medium shrink-0 border border-sidebar-border">
                      {formatRoleName(user.role, user.roleName)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-sidebar-text/80 truncate">{user?.email}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                className="h-8 w-8 text-sidebar-text/70 hover:text-sidebar-text hover:bg-sidebar-hover shrink-0"
              >
                <LogOut className="h-4 w-4 stroke-[1.75]" />
              </Button>
            </>
          )}
          {isCollapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="h-8 w-8 mx-auto text-sidebar-text/70 hover:text-sidebar-text hover:bg-sidebar-hover shrink-0"
            >
              <LogOut className="h-4 w-4 stroke-[1.75]" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SidebarComponent({ className, isCollapsed, setIsCollapsed }: SidebarProps & { className?: string }) {
  return (
    <div className={cn(
      "sb-outer flex flex-col bg-sidebar-bg relative h-full lg:h-screen transition-all duration-300",
      isCollapsed ? "w-20" : "w-full lg:w-64",
      className
    )}>
      <SidebarContent isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />

      {/* Expand Button - Moved outside to avoid clipping */}
      {isCollapsed && (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(false)}
          className="absolute -right-3 top-20 translate-y-2 h-6 w-6 rounded-full bg-sidebar-active text-white shadow-lg border-2 border-background hover:bg-sidebar-active/90 z-50 p-0.5"
        >
          <ChevronRight className="h-3 w-3 stroke-[1.75]" />
        </Button>
      )}
    </div>
  );
}

export const Sidebar = memo(SidebarComponent);
