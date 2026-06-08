import { z } from 'zod';

// ----- Allowed keys (single source of truth) -----
export const SETTING_KEYS = [
  // Branding
  'headerLogoUrl',
  'headerLogoMediaId',
  'headerLogoAltText',
  'siteName',
  'faviconUrl',
  'faviconMediaId',
  // Contact
  'headerPhone',
  'headerPhoneSecondary',
  'contactEmail',
  // Social
  'socialTelegram',
  'socialInstagram',
  'socialTwitter',
  'socialWhatsapp',
  'socialLinkedin',
  'socialYoutube',
] as const;

export type SettingKey = (typeof SETTING_KEYS)[number];

export const KEY_GROUPS: Record<SettingKey, 'branding' | 'contact' | 'social'> = {
  headerLogoUrl: 'branding',
  headerLogoMediaId: 'branding',
  headerLogoAltText: 'branding',
  siteName: 'branding',
  faviconUrl: 'branding',
  faviconMediaId: 'branding',
  headerPhone: 'contact',
  headerPhoneSecondary: 'contact',
  contactEmail: 'contact',
  socialTelegram: 'social',
  socialInstagram: 'social',
  socialTwitter: 'social',
  socialWhatsapp: 'social',
  socialLinkedin: 'social',
  socialYoutube: 'social',
};

// Sensible defaults — used when DB is empty.
export const DEFAULT_SETTINGS: Record<SettingKey, string | number | null> = {
  headerLogoUrl: '',
  headerLogoMediaId: null,
  headerLogoAltText: 'Naftoon',
  siteName: 'Naftoon',
  faviconUrl: '',
  faviconMediaId: null,
  headerPhone: '+9821123',
  headerPhoneSecondary: '',
  contactEmail: '',
  socialTelegram: 'https://t.me/',
  socialInstagram: 'https://instagram.com/',
  socialTwitter: 'https://twitter.com/',
  socialWhatsapp: 'https://wa.me/',
  socialLinkedin: '',
  socialYoutube: '',
};

// ----- Validation -----
// Accept absolute (http/https) AND root-relative paths (starting with "/").
// Uploaded assets like /uploads/abc.png are root-relative — they need to pass.
const urlOrEmpty = z.string().trim().max(500).refine(
  (v) => v === '' || /^https?:\/\//i.test(v) || /^\/[^/]/.test(v),
  'Must be a URL or root-relative path',
);

const phoneOrEmpty = z.string().trim().max(40).refine(
  (v) => v === '' || /^[+0-9()\-.\s]+$/.test(v),
  'Only digits and + ( ) - . spaces are allowed',
);

const emailOrEmpty = z.string().trim().max(200).refine(
  (v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  'Invalid email',
);

export const updateSettingsSchema = z.object({
  headerLogoUrl: urlOrEmpty.or(z.literal('')).optional(),
  headerLogoMediaId: z.number().int().positive().nullable().optional(),
  headerLogoAltText: z.string().max(200).optional(),
  siteName: z.string().max(200).optional(),
  faviconUrl: urlOrEmpty.or(z.literal('')).optional(),
  faviconMediaId: z.number().int().positive().nullable().optional(),

  headerPhone: phoneOrEmpty.optional(),
  headerPhoneSecondary: phoneOrEmpty.optional(),
  contactEmail: emailOrEmpty.optional(),

  socialTelegram: urlOrEmpty.optional(),
  socialInstagram: urlOrEmpty.optional(),
  socialTwitter: urlOrEmpty.optional(),
  socialWhatsapp: urlOrEmpty.optional(),
  socialLinkedin: urlOrEmpty.optional(),
  socialYoutube: urlOrEmpty.optional(),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

// Public projection — only the keys safe to expose without auth.
export const PUBLIC_KEYS: SettingKey[] = [
  'headerLogoUrl',
  'headerLogoAltText',
  'siteName',
  'faviconUrl',
  // Exposed publicly so the chrome.js cache-buster can use a stable per-upload version.
  'faviconMediaId',
  'headerPhone',
  'headerPhoneSecondary',
  'contactEmail',
  'socialTelegram',
  'socialInstagram',
  'socialTwitter',
  'socialWhatsapp',
  'socialLinkedin',
  'socialYoutube',
];
