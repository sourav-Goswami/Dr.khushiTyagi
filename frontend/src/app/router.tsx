import { lazy, Suspense, type ComponentType } from 'react';
import { createBrowserRouter, Navigate, Outlet } from 'react-router';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AppShell } from '@/components/layout/AppShell';
import { PageLoader } from '@/components/ui/Spinner';
import { GuestOnly, RequireRole } from '@/features/auth/RequireRole';
import { RouteError } from './RouteError';

const RELOADED = 'mm.reloadedForUpdate';

/**
 * A page's code can't be found when a new version was deployed while this tab was open (each build names its files
 * by content, and the old ones are gone). Reload once to pick up the new version; if it still fails, show the error.
 */
async function loadFresh(loader: () => Promise<Record<string, unknown>>) {
  try {
    const module = await loader();
    sessionStorage.removeItem(RELOADED);
    return module;
  } catch (error) {
    const last = Number(sessionStorage.getItem(RELOADED) ?? 0);
    if (Date.now() - last > 30_000) {
      sessionStorage.setItem(RELOADED, String(Date.now()));
      window.location.reload();
      return new Promise<never>(() => {});
    }
    throw error;
  }
}

/** Code-splits each page; named exports keep the feature modules conventional. */
function page(loader: () => Promise<Record<string, unknown>>, name: string) {
  const Component = lazy(async () => ({ default: (await loadFresh(loader))[name] as ComponentType }));
  return (
    <Suspense fallback={<PageLoader />}>
      <Component />
    </Suspense>
  );
}

export const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: '/', element: page(() => import('@/features/landing/LandingPage'), 'LandingPage') },
          { path: '/properties', element: page(() => import('@/features/properties/PropertiesPage'), 'PropertiesPage') },
          { path: '/properties/:slug', element: page(() => import('@/features/properties/PropertyDetailPage'), 'PropertyDetailPage') },
        ],
      },
      { path: '/f/:slug', element: page(() => import('@/forms/FormPage'), 'FormPage') },
      { path: '/login', element: <GuestOnly>{page(() => import('@/features/auth/AuthPage'), 'LoginPage')}</GuestOnly> },
      { path: '/signup', element: <GuestOnly>{page(() => import('@/features/auth/AuthPage'), 'SignupPage')}</GuestOnly> },
      {
        element: (
          <RequireRole>
            <AppShell />
          </RequireRole>
        ),
        children: [
          { path: '/account', element: page(() => import('@/features/account/AccountPage'), 'AccountPage') },
          {
            path: '/app',
            element: (
              <RequireRole roles={['INVESTOR']}>
                <Outlet />
              </RequireRole>
            ),
            children: [
              { index: true, element: page(() => import('@/features/investor/dashboard/DashboardPage'), 'DashboardPage') },
              { path: 'portfolio', element: page(() => import('@/features/investor/portfolio/PortfolioPage'), 'PortfolioPage') },
              { path: 'earnings', element: page(() => import('@/features/investor/earnings/EarningsPage'), 'EarningsPage') },
              { path: 'discover', element: page(() => import('@/features/investor/discover/DiscoverPage'), 'DiscoverPage') },
              { path: 'invest/:slug', element: page(() => import('@/features/investor/invest/InvestPage'), 'InvestPage') },
              // The private exchange was retired; old links land on the portfolio.
              { path: 'exchange', element: <Navigate to="/app/portfolio" replace /> },
              { path: 'activity', element: page(() => import('@/features/investor/activity/ActivityPage'), 'ActivityPage') },
              { path: 'onboarding', element: page(() => import('@/features/investor/onboarding/OnboardingPage'), 'OnboardingPage') },
              { path: 'kyc', element: <Navigate to="/app/onboarding" replace /> },
            ],
          },
          {
            path: '/manage',
            element: (
              <RequireRole roles={['MANAGER', 'ADMIN']}>
                <Outlet />
              </RequireRole>
            ),
            children: [
              { index: true, element: page(() => import('@/features/manage/overview/ManageOverviewPage'), 'ManageOverviewPage') },
              { path: 'properties', element: page(() => import('@/features/manage/properties/ManagePropertiesPage'), 'ManagePropertiesPage') },
              { path: 'properties/new', element: page(() => import('@/features/manage/properties/PropertyEditorPage'), 'PropertyEditorPage') },
              { path: 'properties/:id', element: page(() => import('@/features/manage/properties/PropertyEditorPage'), 'PropertyEditorPage') },
              { path: 'subscriptions', element: page(() => import('@/features/manage/subscriptions/SubscriptionsPage'), 'SubscriptionsPage') },
              { path: 'investors', element: page(() => import('@/features/manage/investors/InvestorsPage'), 'InvestorsPage') },
              { path: 'withdrawals', element: page(() => import('@/features/manage/withdrawals/WithdrawalsPage'), 'WithdrawalsPage') },
              { path: 'distributions', element: page(() => import('@/features/manage/distributions/DistributionsPage'), 'DistributionsPage') },
              { path: 'trades', element: <Navigate to="/manage" replace /> },
              { path: 'leads', element: page(() => import('@/features/manage/leads/LeadsPage'), 'LeadsPage') },
              { path: 'analytics', element: page(() => import('@/features/analytics/AnalyticsPage'), 'AnalyticsPage') },
              {
                path: 'analytics/investors/:userId',
                element: page(() => import('@/features/analytics/InvestorAnalyticsPage'), 'InvestorAnalyticsPage'),
              },
            ],
          },
          {
            path: '/admin',
            element: (
              <RequireRole roles={['ADMIN']}>
                <Outlet />
              </RequireRole>
            ),
            children: [
              { index: true, element: page(() => import('@/features/admin/AdminOverviewPage'), 'AdminOverviewPage') },
              { path: 'users', element: page(() => import('@/features/admin/UsersPage'), 'UsersPage') },
              { path: 'audit', element: page(() => import('@/features/admin/AuditPage'), 'AuditPage') },
              { path: 'site', element: page(() => import('@/features/admin/site/SiteContentPage'), 'SiteContentPage') },
              { path: 'backups', element: page(() => import('@/features/admin/backups/BackupsPage'), 'BackupsPage') },
              { path: 'receiving-account', element: page(() => import('@/features/admin/payments/ReceivingAccountPage'), 'ReceivingAccountPage') },
              { path: 'festivals', element: page(() => import('@/features/admin/festivals/FestivalsPage'), 'FestivalsPage') },
              { path: 'forms', element: page(() => import('@/features/admin/forms/FormsPage'), 'FormsPage') },
              { path: 'forms/:id', element: page(() => import('@/features/admin/forms/FormBuilderPage'), 'FormBuilderPage') },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
