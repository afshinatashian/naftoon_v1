import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { api, type ApiEnvelope } from '@/lib/api';
import { AuthProvider } from '@/providers/auth-provider';
import { ThemeProvider, useTheme } from '@/providers/theme-provider';
import { QueryProvider } from '@/providers/query-provider';
import { AppShell } from '@/components/layout/app-shell';
import { ProtectedRoute } from '@/components/layout/protected-route';
import { LoginRoute } from '@/routes/login';
import { DashboardRoute } from '@/routes/dashboard';
import { NotFoundRoute } from '@/routes/not-found';
import { ArticlesListRoute } from '@/features/articles/list-route';
import { ArticleCreateRoute } from '@/features/articles/create-route';
import { ArticleEditRoute } from '@/features/articles/edit-route';
import { FaqListRoute, FaqCreateRoute, FaqEditRoute } from '@/features/faq';
import { TeamListRoute, TeamCreateRoute, TeamEditRoute } from '@/features/team';
import { TestimonialsListRoute, TestimonialCreateRoute, TestimonialEditRoute } from '@/features/testimonials';
import { LocationsListRoute, LocationCreateRoute, LocationEditRoute } from '@/features/locations';
import { ProductsListRoute, ProductCreateRoute, ProductEditRoute } from '@/features/products';
import { ServicesListRoute, ServiceCreateRoute, ServiceEditRoute } from '@/features/services';
import { InquiriesListRoute, InquiryDetailRoute } from '@/features/inquiries';
import { SubscriptionsListRoute, SubscriptionDetailRoute } from '@/features/subscriptions';
import { UsersListRoute, UserEditRoute } from '@/features/users';
import { MediaListRoute } from '@/features/media';
import { PricingListRoute, PriceSourceCreateRoute, PriceSourceEditRoute } from '@/features/pricing';
import { SettingsRoute } from '@/features/settings';

/**
 * Pull the favicon URL from /settings/public on app mount and apply it to the
 * admin's <link rel="icon">. Keeps a single source of truth with the public
 * site — admins manage both icons from Site Settings.
 */
function FaviconSync() {
  useEffect(() => {
    let cancelled = false;
    api
      .get<ApiEnvelope<{ faviconUrl?: string | null }>>('/settings/public')
      .then((res) => {
        if (cancelled) return;
        const url = (res.data?.faviconUrl || '').trim();
        if (!url) return;
        let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        const lower = url.toLowerCase().split('?')[0];
        if (lower.endsWith('.svg')) link.type = 'image/svg+xml';
        else if (lower.endsWith('.png')) link.type = 'image/png';
        else if (lower.endsWith('.ico')) link.type = 'image/x-icon';
        else link.removeAttribute('type');
        link.href = url;
      })
      .catch(() => {
        /* keep default favicon */
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}

function ThemedToaster() {
  const { resolved } = useTheme();
  return (
    <Toaster
      theme={resolved}
      position="top-right"
      closeButton
      richColors
      toastOptions={{
        classNames: {
          toast: 'border border-border bg-popover text-popover-foreground shadow-floating',
        },
      }}
    />
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <QueryProvider>
        <AuthProvider>
          <TooltipProvider delayDuration={200}>
            <FaviconSync />
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginRoute />} />
                <Route
                  path="/"
                  element={
                    <ProtectedRoute>
                      <AppShell />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<DashboardRoute />} />

                  <Route path="articles" element={<ArticlesListRoute />} />
                  <Route path="articles/new" element={<ArticleCreateRoute />} />
                  <Route path="articles/:id" element={<ArticleEditRoute />} />

                  <Route path="faq" element={<FaqListRoute />} />
                  <Route path="faq/new" element={<FaqCreateRoute />} />
                  <Route path="faq/:id" element={<FaqEditRoute />} />

                  <Route path="team" element={<TeamListRoute />} />
                  <Route path="team/new" element={<TeamCreateRoute />} />
                  <Route path="team/:id" element={<TeamEditRoute />} />

                  <Route path="testimonials" element={<TestimonialsListRoute />} />
                  <Route path="testimonials/new" element={<TestimonialCreateRoute />} />
                  <Route path="testimonials/:id" element={<TestimonialEditRoute />} />

                  <Route path="locations" element={<LocationsListRoute />} />
                  <Route path="locations/new" element={<LocationCreateRoute />} />
                  <Route path="locations/:id" element={<LocationEditRoute />} />

                  <Route path="products" element={<ProductsListRoute />} />
                  <Route path="products/new" element={<ProductCreateRoute />} />
                  <Route path="products/:id" element={<ProductEditRoute />} />

                  <Route path="services" element={<ServicesListRoute />} />
                  <Route path="services/new" element={<ServiceCreateRoute />} />
                  <Route path="services/:id" element={<ServiceEditRoute />} />

                  <Route path="inquiries" element={<InquiriesListRoute />} />
                  <Route path="inquiries/:id" element={<InquiryDetailRoute />} />

                  <Route path="subscriptions" element={<SubscriptionsListRoute />} />
                  <Route path="subscriptions/:id" element={<SubscriptionDetailRoute />} />

                  <Route path="users" element={<UsersListRoute />} />
                  <Route path="users/:id" element={<UserEditRoute />} />

                  <Route path="settings" element={<SettingsRoute />} />

                  <Route path="media" element={<MediaListRoute />} />

                  <Route path="pricing" element={<PricingListRoute />} />
                  <Route path="pricing/sources/new" element={<PriceSourceCreateRoute />} />
                  <Route path="pricing/sources/:id" element={<PriceSourceEditRoute />} />

                  <Route path="*" element={<NotFoundRoute />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
            <ThemedToaster />
          </TooltipProvider>
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
