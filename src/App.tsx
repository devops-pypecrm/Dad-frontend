import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Suspense, lazy, useEffect, useState } from 'react';
import Login from './pages/Login';
import Enquire from './pages/Enquire';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import DashboardV2 from './pages/DashboardV2';
import Layout from './components/shared/Layout';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Terms from './pages/Terms';
import DataDeletion from './pages/DataDeletion';
import SharedProductPage from './pages/public/SharedProductPage';
const WebFormView = lazy(() => import('./pages/public/WebFormView'));
import LandingPageView from './pages/public/LandingPageView';
import DailySummaryView from './pages/public/DailySummaryView';
import { PageLoader } from './components/ui/page-loader';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { Toaster } from 'sonner'; 
import { ThemeProvider, useTheme } from 'next-themes';
import { SocketProvider } from './contexts/SocketContext';
import { CurrencyProvider } from './contexts/CurrencyContext';
import SSOCallback from './pages/SSOCallback';
import { socketService } from './services/socketService';
import ChristmasEffects from './components/christmas/ChristmasEffects';
const AppearanceSettingsPage = lazy(() => import('./pages/super-admin/appearance'));


// Lazy load secondary pages
const DownloadApp = lazy(() => import('./pages/DownloadApp'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const Help = lazy(() => import('./pages/Help'));
const HelpArticle = lazy(() => import('./pages/HelpArticle'));
const Features = lazy(() => import('./pages/Features'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Partners = lazy(() => import('./pages/Partners'));
const learnPage = (name: 'Academy' | 'Demos' | 'Tutorials' | 'Webinars' | 'Guides' | 'SupportCenter' | 'Services' | 'Customers' | 'CustomerStoryPage') =>
  lazy(() => import('./pages/learn/LearnPages').then((m) => ({ default: m[name] })));
const AcademyPage = learnPage('Academy');
const DemosPage = learnPage('Demos');
const TutorialsPage = learnPage('Tutorials');
const WebinarsPage = learnPage('Webinars');
const GuidesPage = learnPage('Guides');
const SupportCenterPage = learnPage('SupportCenter');
const ServicesPage = learnPage('Services');
const CustomersPage = learnPage('Customers');
const CustomerStoryRoute = learnPage('CustomerStoryPage');
const LeadsPage = lazy(() => import('./pages/leads'));
const CreateLeadPage = lazy(() => import('./pages/leads/new'));
const LeadDetailPage = lazy(() => import('./pages/leads/[id]'));
const BulkImportLeadsPage = lazy(() => import('./pages/leads/import'));
const ReEnquiriesPage = lazy(() => import('./pages/re-enquiries'));
const DuplicatesPage = lazy(() => import('./pages/duplicates'));
const UnattendedLeadsPage = lazy(() => import('./pages/leads/unattended'));
const NoActivityLeadsPage = lazy(() => import('./pages/leads/no-activity'));
const LeadTransfersPage = lazy(() => import('./pages/leads/transfers'));
const LeadTransferLogPage = lazy(() => import('./pages/leads/transfer-log'));
const UserProfilePage = lazy(() => import('./pages/users/[id]'));
const ContactsPage = lazy(() => import('./pages/contacts'));
const ContactDetailPage = lazy(() => import('./pages/contacts/[id]'));
const AccountsPage = lazy(() => import('./pages/accounts'));
const AccountDetailPage = lazy(() => import('./pages/accounts/[id]'));
const OpportunitiesPage = lazy(() => import('./pages/opportunities'));
const OpportunityDetailPage = lazy(() => import('./pages/opportunities/[id]'));
const EMISchedulesPage = lazy(() => import('./pages/emi-schedules'));
const MarketingPage = lazy(() => import('./pages/marketing'));
const AdsManager = lazy(() => import('./pages/marketing/AdsManager'));
const CreateCampaignPage = lazy(() => import('./pages/marketing/new-campaign'));
const CommunicationsPage = lazy(() => import('./pages/communications'));
const CalendarPage = lazy(() => import('./pages/calendar'));
const FollowUpsPage = lazy(() => import('./pages/follow-ups'));
const CallsPage = lazy(() => import('./pages/calls'));
const CallInsightsPage = lazy(() => import('./pages/calls/insights'));
const SettingsPage = lazy(() => import('./pages/settings'));
const AutomationPage = lazy(() => import('./pages/automation'));
const ProductsPage = lazy(() => import('./pages/products'));
const QuotesPage = lazy(() => import('./pages/quotes'));
const FieldForcePage = lazy(() => import('./pages/field-force'));
const GoalsPage = lazy(() => import('./pages/goals'));
const SalesTargetsPage = lazy(() => import('./pages/sales-targets'));
const CommissionsPage = lazy(() => import('./pages/sales/commissions'));
const ReportsPage = lazy(() => import('./pages/reports'));
import { WhatsAppFeatureRoute } from './components/WhatsApp/hub/WhatsAppFeatureRoute';
const WhatsAppInbox = lazy(() => import('./pages/WhatsAppInbox'));
const WhatsAppTemplatesPage = lazy(() => import('./pages/whatsapp/templates'));
const SMSCampaignsPage = lazy(() => import('./pages/marketing/sms'));
const WebFormsPage = lazy(() => import('./pages/marketing/forms'));
const WhatsAppCampaignsPage = lazy(() => import('./pages/whatsapp/campaigns'));
const WhatsAppCampaignDetailPage = lazy(() => import('./pages/whatsapp/campaigns/detail'));
const WhatsAppResponderPage = lazy(() => import('./pages/whatsapp/responder'));
const WhatsAppNurturingPage = lazy(() => import('./pages/whatsapp/nurturing'));
const WhatsAppAutomationsPage = lazy(() => import('./pages/whatsapp/automations'));
const WhatsAppChatbotPage = lazy(() => import('./pages/whatsapp/chatbot'));
const WhatsAppFlowEditorPage = lazy(() => import('./pages/whatsapp/chatbot/[id]'));
const WhatsAppSettingsPage = lazy(() => import('./pages/whatsapp/settings'));
import { HappileeFeatureRoute } from './components/happilee/HappileeFeatureRoute';
const HappileeOverview = lazy(() => import('./pages/happilee/overview'));
const HappileeTemplates = lazy(() => import('./pages/happilee/templates'));
const HappileeSend = lazy(() => import('./pages/happilee/send'));
const ComparisonsPage = lazy(() => import('./pages/Comparisons'));
const InstagramAutomationPage = lazy(() => import('./pages/InstagramAutomation'));
const HappileeDocs = lazy(() => import('./pages/happilee/docs'));
const HappileeMessages = lazy(() => import('./pages/happilee/messages'));
import { InstagramFeatureRoute } from './components/instagram/InstagramFeatureRoute';
const InstagramSharedInbox = lazy(() => import('./pages/instagram/inbox'));
const InstagramChatbotList = lazy(() => import('./pages/instagram/chatbots'));
const InstagramChatbotEditor = lazy(() => import('./pages/instagram/chatbots/editor'));
const WhatsAppAnalyticsPage = lazy(() => import('./pages/whatsapp/analytics'));
const WhatsAppGrowthToolsPage = lazy(() => import('./pages/whatsapp/tools'));
const InstagramInsightsPage = lazy(() => import('./pages/instagram/insights'));
const InstagramCommentsPage = lazy(() => import('./pages/instagram/comments'));
const InstagramPublishingPage = lazy(() => import('./pages/instagram/publishing'));
const InstagramDmSetupPage = lazy(() => import('./pages/instagram/dm-setup'));
const InstagramAskToFollow = lazy(() => import('./pages/instagram/ask-to-follow'));
const InstagramGateBotPage = lazy(() => import('./pages/instagram/ask-to-follow/bot'));
const EmailListsPage = lazy(() => import('./pages/marketing/lists'));

// Settings sub-pages
const ProfileSettingsPage = lazy(() => import('./pages/settings/profile'));
const TeamSettingsPage = lazy(() => import('./pages/settings/team'));
const BranchesSettingsPage = lazy(() => import('./pages/settings/organisation/Branches'));
const RolesSettingsPage = lazy(() => import('./pages/settings/roles'));
const CustomFieldsSettingsPage = lazy(() => import('./pages/settings/custom-fields'));
const TerritoriesSettingsPage = lazy(() => import('./pages/settings/territories'));
const SuperAdminDashboard = lazy(() => import('./pages/super-admin'));
const OrganisationDetailPage = lazy(() => import('./pages/super-admin/organisation/[id]'));
const SeoSettingsPage = lazy(() => import('./pages/super-admin/seo'));
const SuperAdminBillingPage = lazy(() => import('./pages/super-admin/billing'));
const SuperAdminRestorePage = lazy(() => import('./pages/super-admin/restore'));
const OrganisationSettingsPage = lazy(() => import('./pages/settings/organisation'));
const LeadScoringSettingsPage = lazy(() => import('./pages/settings/lead-scoring'));
const AssignmentRulesPage = lazy(() => import('./pages/settings/assignment-rules'));
const HierarchyPage = lazy(() => import('./pages/organisation/hierarchy'));
const AiWriterPage = lazy(() => import('./pages/marketing/ai-writer'));
const WorkflowsPage = lazy(() => import('./pages/automation/workflows'));
const CreateWorkflowPage = lazy(() => import('./pages/automation/new'));
const WorkflowDetailPage = lazy(() => import('./pages/automation/WorkflowDetail'));
const SalesBookPage = lazy(() => import('./pages/reports/SalesBook'));
const UserSalesPage = lazy(() => import('./pages/reports/UserSales'));
const ExpectedRevenuePage = lazy(() => import('./pages/reports/ExpectedRevenue'));
const AnalyticsPage = lazy(() => import('./pages/reports/analytics'));
const CampaignReportsPage = lazy(() => import('./pages/reports/campaigns'));
const FieldForceReportsPage = lazy(() => import('./pages/reports/field-force'));
const LeadReportsPage = lazy(() => import('./pages/reports/leads'));
const FollowUpReportsPage = lazy(() => import('./pages/reports/follow-ups'));
const AuditLogsReportPage = lazy(() => import('./pages/reports/audit-logs'));
const CallAnalyticsPage = lazy(() => import('./pages/reports/CallAnalytics'));
const UserTotalReportPage = lazy(() => import('./pages/reports/PerformanceReport'));
const UserTrendPage = lazy(() => import('./pages/trends/UserTrend'));
const BusinessTrendPage = lazy(() => import('./pages/trends/BusinessTrend'));
const DailyReportPage = lazy(() => import('./pages/reports/DailyReport'));
const LeadDistributionReportPage = lazy(() => import('./pages/reports/LeadDistribution'));
const SourceRoiReportPage = lazy(() => import('./pages/reports/SourceRoiReport'));
const IntegrationsSettingsPage = lazy(() => import('./pages/settings/Integrations'));
const BonvoiceSetupPage = lazy(() => import('./pages/bonvoice/Setup'));
const BonvoiceCallLogPage = lazy(() => import('./pages/bonvoice/CallLog'));
import { BonvoiceFeatureRoute } from './components/bonvoice/BonvoiceFeatureRoute';
import { AiInsightsFeatureRoute } from './components/ai-insights/AiInsightsFeatureRoute';
const AiInsightsLayout = lazy(() => import('./pages/ai-insights/kit').then(m => ({ default: m.AiInsightsLayout })));
const AiInsightsOverview = lazy(() => import('./pages/ai-insights/Overview'));
const AiInsightsTeam = lazy(() => import('./pages/ai-insights/Team'));
const AiInsightsPipeline = lazy(() => import('./pages/ai-insights/Pipeline'));
const AiInsightsFeedback = lazy(() => import('./pages/ai-insights/Feedback'));
const AiInsightsChat = lazy(() => import('./pages/ai-insights/Chat'));
const AiInsightsSettings = lazy(() => import('./pages/ai-insights/Settings'));
const PipelinesSettingsPage = lazy(() => import('./pages/settings/pipelines'));
const NotificationsSettingsPage = lazy(() => import('./pages/settings/notifications'));
const NotificationsPage = lazy(() => import('./pages/notifications'));
const CallRecordingSettingsPage = lazy(() => import('./pages/settings/call-recording'));
const WaBotChatsPage = lazy(() => import('./pages/wa-bot/chats'));
const WaBotConnectPage = lazy(() => import('./pages/wa-bot/connect'));
const WaBotSettingsPage = lazy(() => import('./pages/wa-bot/settings'));
const WaMinePage = lazy(() => import('./pages/wa-bot/mine'));
const ImportSettingsPage = lazy(() => import('./pages/settings/import'));
const BulkImportSettingsPage = lazy(() => import('./pages/settings/bulk-import'));
const BillingSettingsPage = lazy(() => import('./pages/settings/Billing'));
const AuditLogsPage = lazy(() => import('./pages/settings/audit-logs'));
const DeveloperSettingsPage = lazy(() => import('./pages/settings/developer'));
const SchedulingEventTypesPage = lazy(() => import('./pages/scheduling/EventTypes'));
const SchedulingAvailabilityPage = lazy(() => import('./pages/scheduling/Availability'));
const SchedulingBookingsPage = lazy(() => import('./pages/scheduling/Bookings'));
const PublicHostPage = lazy(() => import('./pages/scheduling/PublicBooking').then((m) => ({ default: m.PublicHostPage })));
const PublicEventPage = lazy(() => import('./pages/scheduling/PublicBooking').then((m) => ({ default: m.PublicEventPage })));
const ManageBookingPage = lazy(() => import('./pages/scheduling/ManageBooking'));
const GmailCallbackPage = lazy(() => import('./pages/settings/gmail-callback'));
const GoogleAdsCallbackPage = lazy(() => import('./pages/settings/google-ads-callback'));
const LeadStatusesSettingsPage = lazy(() => import('./pages/settings/lead-statuses'));
const BroadcastSettingsPage = lazy(() => import('./pages/settings/broadcast'));
const SSOLogin = lazy(() => import('./pages/SSOLogin'));

const ShufflerSettingsPage = lazy(() => import('./pages/settings/shuffler'));
const TrashPage = lazy(() => import('./pages/trash'));

const AiHubPage = lazy(() => import('./pages/ai-hub'));
const TrainingPage = lazy(() => import('./pages/Training'));
const DocsIndexPage = lazy(() => import('./pages/docs'));
const DocArticlePage = lazy(() => import('./pages/docs/[slug]'));

const IssuesPage = lazy(() => import('./pages/issues'));
const SuperAdminIssuesPage = lazy(() => import('./pages/super-admin/issues'));
const SuperAdminEnquiriesPage = lazy(() => import('./pages/super-admin/enquiries'));
const SuperAdminBroadcastsPage = lazy(() => import('./pages/super-admin/broadcasts'));
const SuperAdminHelperLogsPage = lazy(() => import('./pages/super-admin/helper-logs'));
const SuperAdminNotificationAuditPage = lazy(() => import('./pages/super-admin/notification-audit'));
const AiIntegrationPage = lazy(() => import('./pages/super-admin/ai-integration'));

const queryClient = new QueryClient({
 defaultOptions: {
  queries: {
   staleTime: 1000 * 60 * 5,
   gcTime: 1000 * 60 * 30,
   refetchOnWindowFocus: false,
   refetchOnMount: true,
   retry: 1
  },
 },
});

// Old flow-editor bookmarks (/marketing/whatsapp/flows/:id) keep working.
function LegacyFlowRedirect() {
  const { id } = useParams();
  return <Navigate to={`/whatsapp/chatbot/${id}`} replace />;
}

function LegacyHelpRedirect() {
  const { slug } = useParams();
  return <Navigate to={slug ? `/docs/${slug}` : '/docs'} replace />;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

function AuthListener() {
 const navigate = useNavigate();
 const queryClient = useQueryClient();
 useEffect(() => {
  const handleLogout = () => {
   queryClient.clear();
   // Disconnect socket so old user's room subscriptions are torn down immediately
   socketService.disconnect();
   navigate('/login', { replace: true });
  };
  window.addEventListener('auth-logout' as any, handleLogout);
  return () => window.removeEventListener('auth-logout' as any, handleLogout);
 }, [navigate, queryClient]);
 return null;
}


// The public website (landing, features, pricing, blog, legal, login...) is always light, whatever the
// visitor's system or saved app theme is. The signed-in app keeps its own theme switcher.
const PUBLIC_LIGHT_PATHS = /^\/(?:$|(?:login|sso-login|sso-callback|enquire|forgot-password|reset-password|privacy|privacy-policy|terms|blog|help|features|instagram-automation|comparisons|pricing|partners|download|data-deletion|pages)(?:\/|$))/;
function LightOnPublicPages() {
 const { pathname } = useLocation();
 const isPublic = PUBLIC_LIGHT_PATHS.test(pathname);
 useEffect(() => {
  if (!isPublic) return;
  const root = document.documentElement;
  const hadDark = root.classList.contains('dark');
  const force = () => {
   if (root.classList.contains('dark')) root.classList.remove('dark');
   if (!root.classList.contains('light')) root.classList.add('light');
   root.style.colorScheme = 'light';
  };
  force();
  const mo = new MutationObserver(force); // next-themes re-adds 'dark' when the system theme changes
  mo.observe(root, { attributes: true, attributeFilter: ['class', 'style'] });
  return () => {
   mo.disconnect();
   root.classList.remove('light');
   if (hadDark) root.classList.add('dark');
   root.style.colorScheme = hadDark ? 'dark' : 'light';
  };
 }, [isPublic]);
 return null;
}

function AppContent() {
 const [isAuthInitialized, setIsAuthInitialized] = useState(false);

 useEffect(() => {
  const syncWithAndroid = async (token: string) => {
   try {
    const { syncToken } = await import('./utils/mobileBridge');
    const { triggerAndroidLeadSync, saveAndroidToken, saveAndroidApiUrl } = await import('./utils/androidBridge');
    const { API_URL } = await import('./config');

    syncToken(token);
    saveAndroidToken(token);
    saveAndroidApiUrl(API_URL);
    triggerAndroidLeadSync(token);
   } catch (e) {
    console.error("Android sync failed", e);
   }
  };

  const initializeAuth = async () => {
   let userInfo = localStorage.getItem('userInfo');

   // 1. Try Android Native Recovery
   if (!userInfo) {
    try {
     const { getAndroidToken } = await import('./utils/androidBridge');
     const nativeToken = getAndroidToken();
     const autoLogin = localStorage.getItem('autoLogin') === 'true';

     if (nativeToken && autoLogin) {
      const placeholderInfo = { token: nativeToken, fromNative: true };
      localStorage.setItem('userInfo', JSON.stringify(placeholderInfo));
      userInfo = JSON.stringify(placeholderInfo);
     }
    } catch (e) {
     console.error("Android recovery failed", e);
    }
   }

   // 2. Validate and Sync Session
   if (userInfo) {
    try {
     const parsed = JSON.parse(userInfo);
     if (parsed.token) {
      await syncWithAndroid(parsed.token);

      // Failsafe: Double check if Android SharedPreferences holds the correct token
      try {
       const { getAndroidToken, saveAndroidToken, saveAndroidApiUrl } = await import('./utils/androidBridge');
       const { API_URL } = await import('./config');
       const nativeToken = getAndroidToken();
       if (nativeToken !== parsed.token) {
        console.warn("[SessionFailsafe] Token mismatch detected. Forcing native SharedPreferences sync.");
        saveAndroidToken(parsed.token);
        saveAndroidApiUrl(API_URL);
       }
      } catch (err) {
       console.error("Failsafe native token sync failed", err);
      }

      // 3. Fresh verification from API
      const { api } = await import('./services/api');
      const res = await api.get('/auth/me', { timeout: 5000 });
      if (res.data) {
       const updatedUser = { ...parsed, ...res.data };
       localStorage.setItem('userInfo', JSON.stringify(updatedUser));
       window.dispatchEvent(new CustomEvent('auth-refresh', { detail: updatedUser }));
      }
     }
    } catch (err) {
      const status = (err as any).response?.status;
      if (status === 401) {
       console.log('Session validation: Token is expired or unauthorized.');
       localStorage.removeItem('userInfo');
       localStorage.removeItem('autoLogin');
      } else {
       console.error('Session validation failed due to network or server error:', err);
      }
    }
   }

   setIsAuthInitialized(true);
  };

  // Failsafe: if initializeAuth hangs (e.g. network timeout), drop the loading screen
  // 4s for mobile WebView, 10s for desktop
  const isMobileWebView = !!(window as any).AndroidBridge;
  const FALLBACK_MS = isMobileWebView ? 4000 : 10000;
  const fallbackTimer = setTimeout(() => {
   console.warn('[Auth] Session check timed out — unblocking app');
   setIsAuthInitialized(true);
  }, FALLBACK_MS);

  initializeAuth().finally(() => {
   clearTimeout(fallbackTimer);
  });

  const handleAuthRefresh = (e: any) => {
   if (e.detail?.token) syncWithAndroid(e.detail.token);
  };
  window.addEventListener('auth-refresh' as any, handleAuthRefresh);

  const handleStorageChange = (e: StorageEvent) => {
   if (e.key === 'userInfo' && e.newValue) {
    try {
     const parsed = JSON.parse(e.newValue);
     if (parsed.token) syncWithAndroid(parsed.token);
    } catch { }
   }
  };
  window.addEventListener('storage', handleStorageChange);



  return () => {
   window.removeEventListener('auth-refresh' as any, handleAuthRefresh);
   window.removeEventListener('storage', handleStorageChange);
  };
 }, []);

 const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const userInfo = localStorage.getItem('userInfo');
  if (userInfo) {
   try {
    const parsed = JSON.parse(userInfo);
    if (parsed.token) {
     return <Navigate to="/dashboard" replace />;
    }
   } catch { }
  }
  return children;
 };

 if (!isAuthInitialized) {
  return <PageLoader text="Verifying session..." />;
 }

 return (
  <SocketProvider>
   <Router>
    <AuthListener />
    <ScrollToTop />
    <LightOnPublicPages />
    <Suspense fallback={<PageLoader text="Loading..." />}>
     <Routes>
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/sso-login" element={<Suspense fallback={<PageLoader text="Loading SSO" />}><PublicRoute><SSOLogin /></PublicRoute></Suspense>} />
      <Route path="/sso-callback" element={<SSOCallback />} />
      <Route path="/enquire" element={<PublicRoute><Enquire /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
      <Route path="/reset-password/:resetToken" element={<ResetPassword />} />
      <Route path="/pages/:slug" element={<LandingPageView />} />

      <Route element={<Layout />}>
       <Route path="/dashboard" element={<DashboardV2 />} />
       <Route path="/scheduling" element={<Navigate to="/scheduling/event-types" replace />} />
       <Route path="/scheduling/event-types" element={<SchedulingEventTypesPage />} />
       <Route path="/scheduling/availability" element={<SchedulingAvailabilityPage />} />
       <Route path="/scheduling/bookings" element={<SchedulingBookingsPage />} />
       <Route path="/old-dashboard" element={<Dashboard />} />
       <Route path="/trends/user" element={<UserTrendPage />} />
       <Route path="/trends/business" element={<BusinessTrendPage />} />
       <Route path="/leads" element={<LeadsPage />} />
       <Route path="/leads/transfers" element={<LeadTransfersPage />} />
       <Route path="/leads/transfer-log" element={<LeadTransferLogPage />} />
       <Route path="/leads/import" element={<BulkImportLeadsPage />} />
       <Route path="/leads/new" element={<CreateLeadPage />} />
       <Route path="/leads/:id" element={<LeadDetailPage />} />
       <Route path="/re-enquiries" element={<ReEnquiriesPage />} />
       <Route path="/duplicates" element={<DuplicatesPage />} />
       <Route path="/leads/unattended" element={<UnattendedLeadsPage />} />
       <Route path="/leads/no-activity" element={<NoActivityLeadsPage />} />
       <Route path="/contacts" element={<ContactsPage />} />
       <Route path="/contacts/:id" element={<ContactDetailPage />} />
       <Route path="/accounts" element={<AccountsPage />} />
       <Route path="/accounts/:id" element={<AccountDetailPage />} />
       <Route path="/opportunities" element={<OpportunitiesPage />} />
       <Route path="/opportunities/:id" element={<OpportunityDetailPage />} />
       <Route path="/emi-schedules" element={<EMISchedulesPage />} />
       <Route path="/marketing" element={<MarketingPage />} />
       {/* Old Ads dashboard retired - Ad Sets/Ads/creative drill-down were folded into AdsManager */}
       <Route path="/marketing/ads" element={<Navigate to="/marketing/ads-manager" replace />} />
       <Route path="/marketing/ads-manager" element={<AdsManager />} />
       <Route path="/marketing/sms" element={<SMSCampaignsPage />} />
       <Route path="/marketing/forms" element={<WebFormsPage />} />
       <Route path="/marketing/campaigns/new" element={<CreateCampaignPage />} />
       <Route path="/marketing/lists" element={<EmailListsPage />} />
       {/* Legacy WhatsApp URLs now live in the WhatsApp section */}
       <Route path="/marketing/whatsapp" element={<Navigate to="/whatsapp/campaigns" replace />} />
       <Route path="/marketing/whatsapp/automations" element={<Navigate to="/whatsapp/automations" replace />} />
       <Route path="/marketing/whatsapp/flows" element={<Navigate to="/whatsapp/chatbot" replace />} />
       <Route path="/marketing/whatsapp/flows/:id" element={<LegacyFlowRedirect />} />
       {/* <Route path="/communications" element={<CommunicationsPage />} /> */}
       <Route element={<AiInsightsFeatureRoute />}>
         <Route path="/ai-insights" element={<AiInsightsLayout />}>
           <Route index element={<Navigate to="overview" replace />} />
           <Route path="overview" element={<AiInsightsOverview />} />
           <Route path="team" element={<AiInsightsTeam />} />
           <Route path="pipeline" element={<AiInsightsPipeline />} />
           <Route path="feedback" element={<AiInsightsFeedback />} />
           <Route path="chat" element={<AiInsightsChat />} />
           <Route path="settings" element={<AiInsightsSettings />} />
         </Route>
       </Route>
       <Route element={<BonvoiceFeatureRoute />}>
         <Route path="/bonvoice" element={<Navigate to="/bonvoice/calls" replace />} />
         <Route path="/bonvoice/calls" element={<BonvoiceCallLogPage />} />
         <Route path="/bonvoice/setup" element={<BonvoiceSetupPage />} />
       </Route>
       <Route element={<HappileeFeatureRoute />}>
         <Route path="/happilee" element={<Navigate to="/happilee/overview" replace />} />
         <Route path="/happilee/overview" element={<HappileeOverview />} />
         <Route path="/happilee/templates" element={<HappileeTemplates />} />
         <Route path="/happilee/send" element={<HappileeSend />} />
         <Route path="/happilee/messages" element={<HappileeMessages />} />
         <Route path="/happilee/docs" element={<HappileeDocs />} />
       </Route>
       <Route element={<InstagramFeatureRoute />}>
         <Route path="/instagram" element={<Navigate to="/instagram/inbox" replace />} />
         <Route path="/instagram/inbox" element={<InstagramSharedInbox />} />
         <Route path="/instagram/chatbots" element={<InstagramChatbotList />} />
         <Route path="/instagram/chatbots/new" element={<InstagramChatbotEditor />} />
         <Route path="/instagram/chatbots/:id" element={<InstagramChatbotEditor />} />
         <Route path="/instagram/insights" element={<InstagramInsightsPage />} />
         <Route path="/instagram/comments" element={<InstagramCommentsPage />} />
         <Route path="/instagram/publishing" element={<InstagramPublishingPage />} />
         <Route path="/instagram/dm-setup" element={<InstagramDmSetupPage />} />
         <Route path="/instagram/ask-to-follow" element={<InstagramAskToFollow />} />
         <Route path="/instagram/ask-to-follow/new" element={<InstagramGateBotPage />} />
         <Route path="/instagram/ask-to-follow/:id" element={<InstagramGateBotPage />} />
       </Route>
       <Route element={<WhatsAppFeatureRoute />}>
         <Route path="/whatsapp" element={<Navigate to="/whatsapp/inbox" replace />} />
         <Route path="/whatsapp/inbox" element={<WhatsAppInbox />} />
         <Route path="/whatsapp/templates" element={<WhatsAppTemplatesPage />} />
         <Route path="/whatsapp/campaigns" element={<WhatsAppCampaignsPage />} />
         <Route path="/whatsapp/campaigns/:id" element={<WhatsAppCampaignDetailPage />} />
         <Route path="/whatsapp/chatbot" element={<WhatsAppChatbotPage />} />
         <Route path="/whatsapp/chatbot/:id" element={<WhatsAppFlowEditorPage />} />
         <Route path="/whatsapp/responder" element={<WhatsAppResponderPage />} />
         <Route path="/whatsapp/nurturing" element={<WhatsAppNurturingPage />} />
         <Route path="/whatsapp/automations" element={<WhatsAppAutomationsPage />} />
         <Route path="/whatsapp/analytics" element={<WhatsAppAnalyticsPage />} />
         <Route path="/whatsapp/tools" element={<WhatsAppGrowthToolsPage />} />
         <Route path="/whatsapp/settings" element={<WhatsAppSettingsPage />} />
       </Route>
       <Route path="/calendar" element={<CalendarPage />} />
       <Route path="/follow-ups" element={<FollowUpsPage />} />
       <Route path="/calls" element={<CallsPage />} />
       <Route path="/calls/insights" element={<CallInsightsPage />} />
       <Route path="/settings" element={<SettingsPage />} />
       {/* <Route path="/ai-writer" element={<AiWriterPage />} /> */}
       {/* <Route path="/analytics" element={<AnalyticsPage />} /> */}
       <Route path="/users/:id" element={<UserProfilePage />} />
       <Route path="/organisation/hierarchy" element={<HierarchyPage />} />
       <Route path="/settings/profile" element={<ProfileSettingsPage />} />
       <Route path="/settings/team" element={<TeamSettingsPage />} />
       <Route path="/settings/branches" element={<BranchesSettingsPage />} />
       <Route path="/settings/roles" element={<RolesSettingsPage />} />
       <Route path="/settings/pipelines" element={<PipelinesSettingsPage />} />
       <Route path="/settings/custom-fields" element={<CustomFieldsSettingsPage />} />
       <Route path="/settings/territories" element={<TerritoriesSettingsPage />} />
       <Route path="/settings/call-recording" element={<CallRecordingSettingsPage />} />
       <Route path="/wa-bot" element={<WaBotChatsPage />} />
       <Route path="/wa-bot/connect" element={<WaBotConnectPage />} />
       <Route path="/wa-bot/settings" element={<WaBotSettingsPage />} />
       <Route path="/my-whatsapp" element={<WaMinePage />} />
       <Route path="/settings/whatsapp-bot" element={<Navigate to="/wa-bot" replace />} />
       <Route path="/settings/import" element={<ImportSettingsPage />} />
       <Route path="/settings/bulk-import" element={<BulkImportSettingsPage />} />
       <Route path="/settings/billing" element={<BillingSettingsPage />} />
       <Route path="/settings/audit-logs" element={<AuditLogsPage />} />
       <Route path="/settings/developer" element={<DeveloperSettingsPage />} />

       <Route path="/settings/shuffler" element={<ShufflerSettingsPage />} />

       <Route path="/settings/broadcast" element={<BroadcastSettingsPage />} />
       <Route path="/automation" element={<AutomationPage />} />
       <Route path="/settings/organisation" element={<OrganisationSettingsPage />} />
       <Route path="/automation/new" element={<CreateWorkflowPage />} />
       <Route path="/automation/:id" element={<WorkflowDetailPage />} />
       <Route path="/workflows" element={<WorkflowsPage />} />
       <Route path="/products" element={<ProductsPage />} />
       <Route path="/quotes" element={<QuotesPage />} />
       <Route path="/field-force" element={<FieldForcePage />} />
       <Route path="/issues" element={<IssuesPage />} />
       <Route path="/ai" element={<Navigate to="/ai/assistant" replace />} />
      <Route path="/ai/:tab" element={<AiHubPage />} />
      <Route path="/training" element={<TrainingPage />} />
       <Route path="/training/docs" element={<DocsIndexPage />} />
       <Route path="/training/docs/:slug" element={<DocArticlePage />} />
       <Route path="/trash" element={<TrashPage />} />
       {/* <Route path="/goals" element={<GoalsPage />} /> */}
       <Route path="/sales-targets" element={<SalesTargetsPage />} />
       <Route path="/sales/commissions" element={<CommissionsPage />} />
       <Route path="/reports" element={<ReportsPage />} />
       <Route path="/reports/analytics" element={<AnalyticsPage />} />
       <Route path="/reports/sales-book" element={<SalesBookPage />} />
       <Route path="/reports/user-sales" element={<UserSalesPage />} />
       <Route path="/reports/expected-revenue" element={<ExpectedRevenuePage />} />
       <Route path="/reports/campaigns" element={<CampaignReportsPage />} />
       <Route path="/reports/field-force" element={<FieldForceReportsPage />} />
       <Route path="/reports/leads" element={<LeadReportsPage />} />
       <Route path="/reports/follow-ups" element={<FollowUpReportsPage />} />
       <Route path="/reports/audit-logs" element={<AuditLogsReportPage />} />
       <Route path="/reports/call-analytics" element={<CallAnalyticsPage />} />
       <Route path="/reports/user-total" element={<UserTotalReportPage />} />
       <Route path="/reports/daily" element={<DailyReportPage />} />
       <Route path="/reports/lead-distribution" element={<LeadDistributionReportPage />} />
       <Route path="/reports/source-roi" element={<SourceRoiReportPage />} />
       <Route path="/super-admin" element={<SuperAdminDashboard />} />
       <Route path="/super-admin/organisation/:id" element={<OrganisationDetailPage />} />
       <Route path="/super-admin/seo" element={<SeoSettingsPage />} />
       <Route path="/super-admin/appearance" element={<AppearanceSettingsPage />} />
       <Route path="/super-admin/billing" element={<SuperAdminBillingPage />} />
       <Route path="/super-admin/restore" element={<SuperAdminRestorePage />} />
       <Route path="/super-admin/issues" element={<SuperAdminIssuesPage />} />
       <Route path="/super-admin/enquiries" element={<SuperAdminEnquiriesPage />} />
       <Route path="/super-admin/broadcasts" element={<SuperAdminBroadcastsPage />} />
       <Route path="/super-admin/helper-logs" element={<SuperAdminHelperLogsPage />} />
 <Route path="/super-admin/notification-audit" element={<SuperAdminNotificationAuditPage />} />
       <Route path="/super-admin/ai-integration" element={<AiIntegrationPage />} />
       <Route path="/settings/lead-scoring" element={<LeadScoringSettingsPage />} />
       <Route path="/settings/assignment-rules" element={<AssignmentRulesPage />} />
       <Route path="/settings/integrations" element={<IntegrationsSettingsPage />} />
       <Route path="/settings/bonvoice" element={<Navigate to="/bonvoice/setup" replace />} />
       <Route path="/settings/notifications" element={<NotificationsSettingsPage />} />
       <Route path="/settings/lead-statuses" element={<LeadStatusesSettingsPage />} />
       <Route path="/settings/gmail-callback" element={<GmailCallbackPage />} />
       <Route path="/settings/google-ads-callback" element={<GoogleAdsCallbackPage />} />
       <Route path="/settings/whatsapp-accounts" element={<Navigate to="/whatsapp/settings" replace />} />
       <Route path="/notifications" element={<NotificationsPage />} />
      </Route>

      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />
      <Route path="/docs" element={<Help />} />
      <Route path="/docs/:slug" element={<HelpArticle />} />
      <Route path="/help" element={<LegacyHelpRedirect />} />
      <Route path="/help/:slug" element={<LegacyHelpRedirect />} />
      <Route path="/features" element={<Features />} />
      <Route path="/instagram-automation" element={<InstagramAutomationPage />} />
      <Route path="/comparisons" element={<ComparisonsPage />} />
      <Route path="/pricing" element={<Pricing />} />
      <Route path="/partners" element={<Partners />} />
      <Route path="/academy" element={<AcademyPage />} />
      <Route path="/demos" element={<DemosPage />} />
      <Route path="/tutorials" element={<TutorialsPage />} />
      <Route path="/webinars" element={<WebinarsPage />} />
      <Route path="/guides" element={<GuidesPage />} />
      <Route path="/support-center" element={<SupportCenterPage />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/customers" element={<CustomersPage />} />
      <Route path="/customers/:slug" element={<CustomerStoryRoute />} />
      <Route path="/download" element={<DownloadApp />} />
      <Route path="/data-deletion" element={<DataDeletion />} />
      <Route path="/shared-product/:slug" element={<SharedProductPage />} />
      <Route path="/forms/:id" element={<WebFormView />} />
      <Route path="/book/:hostSlug" element={<PublicHostPage />} />
      <Route path="/book/:hostSlug/:eventSlug" element={<PublicEventPage />} />
      <Route path="/booking/:token" element={<ManageBookingPage />} />
      <Route path="/daily-summary/:token" element={<DailySummaryView />} />
      {/* Deliberately NOT wrapped in PublicRoute - a logged-in user visiting
          "/" directly (e.g. bookmarked it, or just typed the domain) should
          still see the marketing site, not get bounced straight to
          /dashboard. LandingNavbar reflects their logged-in state instead
          (Dashboard button in place of Login/Enquire). */}
      <Route path="/" element={<LandingPage />} />
     </Routes>
    </Suspense>
   </Router>
  </SocketProvider>
 );
}

import { HelmetProvider } from 'react-helmet-async';

function ThemedToaster() {
 const { resolvedTheme } = useTheme();
 return (
  <Toaster
   theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
   position="bottom-right"
   expand={true}
   richColors
   closeButton
   duration={4000}
   toastOptions={{ style: { borderRadius: '12px' } }}
  />
 );
}

function App() {
 return (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
   <HelmetProvider>
    <CurrencyProvider>
     <QueryClientProvider client={queryClient}>
      <AppContent />
      <ChristmasEffects />
      <ThemedToaster />
     </QueryClientProvider>
    </CurrencyProvider>
   </HelmetProvider>
  </ThemeProvider>
 );
}

export default App;
