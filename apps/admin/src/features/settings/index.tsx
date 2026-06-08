import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Save, Image as ImageIcon, Phone, Share2 } from 'lucide-react';
import { api, type ApiEnvelope } from '@/lib/api';
import { PageHeader } from '@/components/layout/page-header';
import { SaveBar } from '@/components/layout/save-bar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { FormField } from '@/components/ui/form-field';
import { FeaturedImageInput } from '@/components/fields/featured-image-input';
import { toast } from 'sonner';

interface SettingsPayload {
  headerLogoUrl: string;
  headerLogoMediaId: number | null;
  headerLogoAltText: string;
  siteName: string;
  faviconUrl: string;
  faviconMediaId: number | null;
  headerPhone: string;
  headerPhoneSecondary: string;
  contactEmail: string;
  socialTelegram: string;
  socialInstagram: string;
  socialTwitter: string;
  socialWhatsapp: string;
  socialLinkedin: string;
  socialYoutube: string;
}

const urlOrEmpty = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || /^https?:\/\//i.test(v), 'Must start with http:// or https://');

const phoneOrEmpty = z
  .string()
  .trim()
  .max(40)
  .refine((v) => v === '' || /^[+0-9()\-.\s]+$/.test(v), 'Only digits and + ( ) - . spaces');

const emailOrEmpty = z
  .string()
  .trim()
  .max(200)
  .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Invalid email');

const schema = z.object({
  headerLogoUrl: z.string().max(500).optional().default(''),
  headerLogoMediaId: z.number().int().positive().nullable().default(null),
  headerLogoAltText: z.string().max(200).default('Naftoon'),
  siteName: z.string().max(200).default('Naftoon'),
  faviconUrl: z.string().max(500).optional().default(''),
  faviconMediaId: z.number().int().positive().nullable().default(null),
  headerPhone: phoneOrEmpty.default(''),
  headerPhoneSecondary: phoneOrEmpty.default(''),
  contactEmail: emailOrEmpty.default(''),
  socialTelegram: urlOrEmpty.default(''),
  socialInstagram: urlOrEmpty.default(''),
  socialTwitter: urlOrEmpty.default(''),
  socialWhatsapp: urlOrEmpty.default(''),
  socialLinkedin: urlOrEmpty.default(''),
  socialYoutube: urlOrEmpty.default(''),
});
type FormValues = z.infer<typeof schema>;

function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const json = await api.get<ApiEnvelope<SettingsPayload>>('/settings');
      return json.data;
    },
  });
}

export function SettingsRoute() {
  const qc = useQueryClient();
  const { data, isLoading } = useSettings();

  const mutation = useMutation({
    mutationFn: async (values: FormValues) => {
      const json = await api.put<ApiEnvelope<SettingsPayload>>('/settings', values);
      return json.data;
    },
    onSuccess: (saved) => {
      qc.setQueryData(['settings'], saved);
      qc.invalidateQueries({ queryKey: ['settings'] });
      // Reset RHF state to the persisted payload so:
      //  - isDirty clears (SaveBar shows "saved")
      //  - FeaturedImageInput's initialUrl prop receives the fresh value
      reset({
        headerLogoUrl: saved.headerLogoUrl ?? '',
        headerLogoMediaId: saved.headerLogoMediaId ?? null,
        headerLogoAltText: saved.headerLogoAltText ?? 'Naftoon',
        siteName: saved.siteName ?? 'Naftoon',
        faviconUrl: saved.faviconUrl ?? '',
        faviconMediaId: saved.faviconMediaId ?? null,
        headerPhone: saved.headerPhone ?? '',
        headerPhoneSecondary: saved.headerPhoneSecondary ?? '',
        contactEmail: saved.contactEmail ?? '',
        socialTelegram: saved.socialTelegram ?? '',
        socialInstagram: saved.socialInstagram ?? '',
        socialTwitter: saved.socialTwitter ?? '',
        socialWhatsapp: saved.socialWhatsapp ?? '',
        socialLinkedin: saved.socialLinkedin ?? '',
        socialYoutube: saved.socialYoutube ?? '',
      });
      // Signal the public site that settings changed so its sessionStorage cache
      // gets invalidated across tabs.
      try { localStorage.setItem('naftoon_settings_bust', String(Date.now())); } catch { /* ignore */ }
      toast.success('Site settings saved');
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Save failed'),
  });

  const {
    register,
    handleSubmit,
    reset,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      headerLogoUrl: '',
      headerLogoMediaId: null,
      headerLogoAltText: 'Naftoon',
      siteName: 'Naftoon',
      faviconUrl: '',
      faviconMediaId: null,
      headerPhone: '',
      headerPhoneSecondary: '',
      contactEmail: '',
      socialTelegram: '',
      socialInstagram: '',
      socialTwitter: '',
      socialWhatsapp: '',
      socialLinkedin: '',
      socialYoutube: '',
    },
  });

  useEffect(() => {
    if (data) {
      reset({
        headerLogoUrl: data.headerLogoUrl ?? '',
        headerLogoMediaId: data.headerLogoMediaId ?? null,
        headerLogoAltText: data.headerLogoAltText ?? 'Naftoon',
        siteName: data.siteName ?? 'Naftoon',
        faviconUrl: data.faviconUrl ?? '',
        faviconMediaId: data.faviconMediaId ?? null,
        headerPhone: data.headerPhone ?? '',
        headerPhoneSecondary: data.headerPhoneSecondary ?? '',
        contactEmail: data.contactEmail ?? '',
        socialTelegram: data.socialTelegram ?? '',
        socialInstagram: data.socialInstagram ?? '',
        socialTwitter: data.socialTwitter ?? '',
        socialWhatsapp: data.socialWhatsapp ?? '',
        socialLinkedin: data.socialLinkedin ?? '',
        socialYoutube: data.socialYoutube ?? '',
      });
    }
  }, [data, reset]);

  const onSubmit = (values: FormValues) => mutation.mutate(values);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading settings…
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <PageHeader
        title="Site Settings"
        description="Centralized configuration that propagates across the public site."
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-4xl">
        {/* ===== Logo ===== */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
              <CardTitle>Logo</CardTitle>
            </div>
            <CardDescription>
              The logo displayed in the public site header. Recommended size 256×256, transparent PNG.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 lg:grid-cols-[1fr_280px]">
            <FormField label="Header logo">
              <Controller
                control={control}
                name="headerLogoMediaId"
                render={({ field }) => (
                  <FeaturedImageInput
                    value={field.value ?? undefined}
                    initialUrl={data?.headerLogoUrl || undefined}
                    onChange={(mediaId, url) => {
                      // Update both fields via react-hook-form so the form state
                      // is the single source of truth on submit.
                      field.onChange(mediaId);
                      setValue('headerLogoUrl', url ?? '', {
                        shouldDirty: true,
                        shouldValidate: true,
                        shouldTouch: true,
                      });
                    }}
                  />
                )}
              />
              {/* headerLogoUrl lives in RHF state via defaultValues — no hidden input needed */}
            </FormField>
            <div className="space-y-5">
              <FormField label="Site name" hint="Used as fallback when the logo can't be loaded.">
                <Input {...register('siteName')} maxLength={200} placeholder="Naftoon" />
              </FormField>
              <FormField label="Logo alt text" error={errors.headerLogoAltText?.message} hint="Read by screen readers.">
                <Input {...register('headerLogoAltText')} maxLength={200} placeholder="Naftoon" />
              </FormField>
            </div>
          </CardContent>
        </Card>

        {/* ===== Favicon ===== */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-muted-foreground" />
              <CardTitle>Favicon</CardTitle>
            </div>
            <CardDescription>
              The browser-tab icon used by the public site and admin panel. PNG, SVG, or ICO. Square 32–256px works best.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 lg:grid-cols-[1fr_280px]">
            <FormField label="Favicon image">
              <Controller
                control={control}
                name="faviconMediaId"
                render={({ field }) => (
                  <FeaturedImageInput
                    value={field.value ?? undefined}
                    initialUrl={data?.faviconUrl || undefined}
                    onChange={(mediaId, url) => {
                      field.onChange(mediaId);
                      setValue('faviconUrl', url ?? '', {
                        shouldDirty: true,
                        shouldValidate: true,
                        shouldTouch: true,
                      });
                    }}
                  />
                )}
              />
            </FormField>
            <div className="space-y-3 text-sm text-muted-foreground">
              <p>
                <strong className="text-foreground">Tip:</strong> for best results, upload a square image
                (the same image at 32×32 and 192×192 sizes is ideal). Browsers automatically scale
                to the size they need.
              </p>
              <p>
                Once saved, the new icon appears in browser tabs on the public site and the admin panel.
                Some browsers cache favicons aggressively — hard-refresh (Cmd+Shift+R) to see the update.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* ===== Contact ===== */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <CardTitle>Contact</CardTitle>
            </div>
            <CardDescription>
              Phone numbers shown in the header pill and tap-to-call links.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <FormField label="Primary phone" error={errors.headerPhone?.message} hint="Displayed in the header.">
              <Input {...register('headerPhone')} placeholder="+98 21 1234 5678" />
            </FormField>
            <FormField label="Secondary phone" error={errors.headerPhoneSecondary?.message} hint="Optional.">
              <Input {...register('headerPhoneSecondary')} placeholder="+98 21 8765 4321" />
            </FormField>
            <FormField label="Contact email" error={errors.contactEmail?.message} hint="Optional. Used by the contact section." className="sm:col-span-2">
              <Input type="email" {...register('contactEmail')} placeholder="info@naftoon.com" />
            </FormField>
          </CardContent>
        </Card>

        {/* ===== Social ===== */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Share2 className="h-4 w-4 text-muted-foreground" />
              <CardTitle>Social media</CardTitle>
            </div>
            <CardDescription>
              Public links shown in the footer and mobile drawer. Leave a field empty to hide that icon.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <FormField label="Telegram URL" error={errors.socialTelegram?.message}>
              <Input {...register('socialTelegram')} placeholder="https://t.me/naftoon" />
            </FormField>
            <FormField label="Instagram URL" error={errors.socialInstagram?.message}>
              <Input {...register('socialInstagram')} placeholder="https://instagram.com/naftoon" />
            </FormField>
            <FormField label="Twitter / X URL" error={errors.socialTwitter?.message}>
              <Input {...register('socialTwitter')} placeholder="https://x.com/naftoon" />
            </FormField>
            <FormField label="WhatsApp URL" error={errors.socialWhatsapp?.message}>
              <Input {...register('socialWhatsapp')} placeholder="https://wa.me/9821123" />
            </FormField>
            <FormField label="LinkedIn URL" error={errors.socialLinkedin?.message}>
              <Input {...register('socialLinkedin')} placeholder="https://linkedin.com/company/naftoon" />
            </FormField>
            <FormField label="YouTube URL" error={errors.socialYoutube?.message}>
              <Input {...register('socialYoutube')} placeholder="https://youtube.com/@naftoon" />
            </FormField>
          </CardContent>
        </Card>
      </form>

      <SaveBar
        saveLabel="Save settings"
        saving={mutation.isPending}
        disabled={!isDirty}
        onSave={handleSubmit(onSubmit)}
        status={
          isDirty ? (
            <span className="text-amber-500">You have unsaved changes</span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Save className="h-3.5 w-3.5" /> All changes saved
            </span>
          )
        }
      />
    </div>
  );
}
