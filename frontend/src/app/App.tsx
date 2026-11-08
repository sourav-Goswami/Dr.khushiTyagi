import { useEffect } from 'react';
import { RouterProvider } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { queryClient } from '@/lib/queryClient';
import { refreshSession } from '@/lib/http';
import { useAuthStore } from '@/stores/authStore';
import { I18nProvider } from '@/i18n';
import { LanguagePicker } from '@/i18n/LanguagePicker';
import { BrandFavicon } from '@/components/brand/Logo';
import { AnalyticsTracker } from '@/analytics/AnalyticsTracker';
import { ThemeSync } from '@/site/useTheme';
import { SeoSync } from '@/site/SeoSync';
import { FestivalLayer } from '@/festivals/FestivalLayer';
import { router } from './router';

/** Restores the session from the refresh cookie once, before protected routes decide anything. */
function useSessionBootstrap() {
  useEffect(() => {
    refreshSession().finally(() => useAuthStore.getState().finishBootstrap());
  }, []);
}

export function App() {
  useSessionBootstrap();
  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <RouterProvider router={router} />
        <LanguagePicker router={router} />
        <AnalyticsTracker router={router} />
        <BrandFavicon />
        <ThemeSync />
        <SeoSync router={router} />
        <FestivalLayer router={router} />
      </I18nProvider>
      <Toaster
        position="top-center"
        toastOptions={{
          classNames: {
            toast: '!rounded-2xl !border-ink/10 !bg-paper !font-sans !text-ink !shadow-xl',
            description: '!text-mute',
          },
        }}
      />
    </QueryClientProvider>
  );
}
