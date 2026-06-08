import { prisma } from '../../config/database.js';
import {
  DEFAULT_SETTINGS,
  KEY_GROUPS,
  PUBLIC_KEYS,
  SETTING_KEYS,
  type SettingKey,
  type UpdateSettingsInput,
} from './settings.schema.js';

type SettingsMap = Partial<Record<SettingKey, string | number | null>>;

// ============================================================
// Load all settings as a flat key→value object.
// Missing keys are returned with their default value, so the
// client always has a complete view.
// ============================================================
export async function getAllSettings(): Promise<SettingsMap> {
  const rows = await prisma.siteSetting.findMany();
  const out: SettingsMap = { ...DEFAULT_SETTINGS };
  for (const row of rows) {
    if ((SETTING_KEYS as readonly string[]).includes(row.key)) {
      out[row.key as SettingKey] = row.value as string | number | null;
    }
  }
  return out;
}

// ============================================================
// Public projection — only keys safe to expose without auth.
// ============================================================
export async function getPublicSettings(): Promise<SettingsMap> {
  const all = await getAllSettings();
  const out: SettingsMap = {};
  for (const k of PUBLIC_KEYS) {
    out[k] = all[k] ?? null;
  }
  return out;
}

// ============================================================
// Update many settings in one transaction.
// Only keys present in the payload are touched.
// ============================================================
export async function updateSettings(input: UpdateSettingsInput): Promise<SettingsMap> {
  const entries = Object.entries(input).filter(([, v]) => v !== undefined) as [SettingKey, string | number | null][];

  await prisma.$transaction(
    entries.map(([key, value]) =>
      prisma.siteSetting.upsert({
        where: { key },
        create: { key, value: value as never, group: KEY_GROUPS[key] },
        update: { value: value as never, group: KEY_GROUPS[key] },
      }),
    ),
  );

  return getAllSettings();
}
