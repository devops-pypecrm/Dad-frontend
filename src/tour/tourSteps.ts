export interface ProductTourStep {
  id: string;
  moduleId: string;
  chapter: string;
  title: string;
  description: string;
  tip?: string;
  route: string;
  selector?: string;
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
}

export const PRODUCT_TOUR_STEPS: ProductTourStep[] = [
  {
    id: 'welcome-sandbox',
    moduleId: 'getting-started',
    chapter: 'Getting Started',
    title: 'Welcome to the Interactive Product Tour',
    description:
      'You are now inside a 100% isolated Training Sandbox populated with realistic dummy leads, deals, calls, and analytics. Nothing you click, edit, or create here touches your real CRM data.',
    tip: 'Use the Next / Back buttons or your Left & Right arrow keys to move through every module.',
    route: '/dashboard',
    placement: 'center',
  },
  {
    id: 'sidebar-navigation',
    moduleId: 'getting-started',
    chapter: 'Getting Started',
    title: 'Module Navigation Sidebar',
    description:
      'Every workspace lives here — Overview, Sales Engine (Leads, Contacts, Opportunities, Products), Connect (Call Logs), Productivity (Follow-ups, Calendar, Reports), and System settings.',
    tip: 'Your role permissions automatically control which sections appear in your sidebar.',
    route: '/dashboard',
    selector: '[data-tour="sidebar-nav"]',
    placement: 'right',
  },
  {
    id: 'header-quick-actions',
    moduleId: 'getting-started',
    chapter: 'Getting Started',
    title: 'Global Search, Quick Lead & Live Alerts',
    description:
      'Search across leads, contacts, and deals instantly from the top bar (or press Cmd/Ctrl + K), add an urgent lead in seconds with the lightning button, and view real-time assignment notifications.',
    route: '/dashboard',
    selector: '[data-tour="header-actions"]',
    placement: 'bottom',
  },
  {
    id: 'dashboard-kpis',
    moduleId: 'getting-started',
    chapter: 'Dashboard',
    title: 'Live Pipeline & Revenue Snapshot',
    description:
      'Track Expected Revenue, active Pipeline deals, pending Follow-ups, Won/Lost counts, and Win Rate at a glance. Every KPI tile is clickable and drills straight into its filtered list.',
    tip: 'Changing the Branch or Date Range dropdown scopes every card and chart on the Dashboard together.',
    route: '/dashboard',
    selector: '[data-tour="dashboard-kpis"]',
    placement: 'bottom',
  },
  {
    id: 'dashboard-calls-stages',
    moduleId: 'getting-started',
    chapter: 'Dashboard',
    title: 'Call Connectivity & Funnel Health',
    description:
      'Monitor connected vs. total calls synced from the mobile helper app alongside your live lead distribution across every funnel stage and rep leaderboard.',
    route: '/dashboard',
    selector: '[data-tour="dashboard-calls-stages"]',
    placement: 'top',
  },
  {
    id: 'leads-overview',
    moduleId: 'leads',
    chapter: 'Lead Management',
    title: 'Centralized Lead Management Hub',
    description:
      'All incoming enquiries — from Meta Lead Ads, Website Forms, Google Ads, WhatsApp, or CSV imports — land here automatically with round-robin or campaign-based assignment.',
    tip: 'Filter by View, Owner, Branch, Source, Campaign, Status, or Date Range, or add a dummy lead with "+ New Lead".',
    route: '/leads',
    selector: '[data-tour="leads-header"]',
    placement: 'bottom',
  },
  {
    id: 'leads-list-actions',
    moduleId: 'leads',
    chapter: 'Lead Management',
    title: 'Lead Scores, Statuses & Bulk Actions',
    description:
      'Spot high-intent prospects via AI Lead Scores and Re-Enquiry badges, update statuses inline, or select multiple rows to run Bulk Assign and Bulk Status updates.',
    route: '/leads',
    selector: '[data-tour="leads-table"]',
    placement: 'top',
  },
  {
    id: 'lead-detail-360',
    moduleId: 'leads',
    chapter: 'Lead 360° View',
    title: '360° Lead Profile & Activity Timeline',
    description:
      'Inside a lead profile you see every touchpoint in one chronological timeline — call recordings, WhatsApp threads, notes, products of interest, and status history — plus one-click Convert to Opportunity.',
    tip: 'Try changing Siddharth’s status or logging a note later in Free Sandbox Mode — it updates only in memory!',
    route: '/leads/tour-lead-1',
    selector: '[data-tour="lead-detail-main"]',
    placement: 'bottom',
  },
  {
    id: 'opportunities-pipeline',
    moduleId: 'sales',
    chapter: 'Sales Pipeline',
    title: 'Opportunities & Visual Deal Pipeline',
    description:
      'Converted leads become Opportunities tracked across your pipeline stages (Prospecting → Qualification → Proposal → Negotiation → Closed Won / Lost). Switch between Kanban cards and List view anytime.',
    tip: 'Always close deals using Closed Won / Closed Lost so payment records or loss reasons are captured accurately.',
    route: '/opportunities',
    selector: '[data-tour="opportunities-board"]',
    placement: 'top',
  },
  {
    id: 'follow-ups-queue',
    moduleId: 'engagement',
    chapter: 'Follow-ups & Tasks',
    title: 'Smart Follow-up Queue',
    description:
      'Never miss a callback. Follow-ups automatically group into Overdue, Due Today, and Upcoming buckets so reps know the exact next conversations to prioritize each morning.',
    route: '/follow-ups',
    selector: '[data-tour="followups-main"]',
    placement: 'bottom',
  },
  {
    id: 'call-logs-recordings',
    moduleId: 'engagement',
    chapter: 'Call Tracking',
    title: 'Call Logs & Synced Recordings',
    description:
      'Every inbound, outbound, and missed call synced from the Android app is logged with carrier-verified duration and attached audio recordings ready for playback and coaching.',
    route: '/calls',
    selector: '[data-tour="calls-kpis"]',
    placement: 'bottom',
  },
  {
    id: 'products-catalog',
    moduleId: 'sales',
    chapter: 'Product Catalog',
    title: 'Products, Courses & Shareable Pages',
    description:
      'Maintain your courses, services, or SKU catalog once — attach items to leads, generate quotes on opportunities, and share branded product landing links directly with prospects.',
    route: '/products',
    selector: '[data-tour="products-main"]',
    placement: 'bottom',
  },
  {
    id: 'reports-analytics',
    moduleId: 'reports',
    chapter: 'Reports & Analytics',
    title: 'Full-Funnel Reports & Leaderboards',
    description:
      'Dive into Sales Book, Expected Revenue, Daily Reports, Call Analytics, Source ROI, and per-user performance rankings. You can now either keep practicing freely in this Dummy Sandbox or exit back to your live CRM!',
    tip: 'Click "Practice in Sandbox" to test clicking around on dummy data, or "Finish & Exit" to restore your live workspace.',
    route: '/reports',
    selector: '[data-tour="reports-grid"]',
    placement: 'top',
  },
];
