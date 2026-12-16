import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { getPosterTemplate } from '../poster/templates';
import type {
  ChurchBrandProfile,
  PosterConfig,
  SavedFlyerDraft,
  TemplateId,
} from '../../types/poster';

export const VAULT_DB_NAME = 'telugu-church-poster-db';
export const VAULT_DB_VERSION = 1;
export const BRAND_STORE_NAME = 'brand';
export const DRAFTS_STORE_NAME = 'drafts';
export const DEFAULT_BRAND_ID = 'default';
export const MAX_SAVED_DRAFTS = 40;
export const DAIVAJANULU_HONORIFIC = 'దైవజనులు';

interface PosterVaultSchema extends DBSchema {
  brand: {
    key: string;
    value: ChurchBrandProfile;
  };
  drafts: {
    key: string;
    value: SavedFlyerDraft;
    indexes: {
      updatedAt: number;
    };
  };
}

export interface ApplyBrandOptions {
  /** Known default placeholder venue strings that should be replaced by brand.defaultAddress */
  defaultVenueValues?: string[];
}

const HONOREE_PORTRAIT_TEMPLATES: ReadonlySet<TemplateId> = new Set<TemplateId>([
  'birthday-blessing',
  'condolence-memorial',
]);

const DEFAULT_VENUE_PLACEHOLDERS: ReadonlySet<string> = new Set<string>([
  'church premises',
  'church sanctuary',
  'main sanctuary',
  'church address',
  'venue / church address',
  'చర్చి ప్రాంగణం',
  'మీ చర్చి చిరునామా',
  'మెయిన్ రోడ్, విజయవాడ - 520002',
]);

let dbPromise: Promise<IDBPDatabase<PosterVaultSchema>> | null = null;

function ensureIndexedDb(): void {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB is not available in this environment.');
  }
}

function compareDraftsDesc(a: SavedFlyerDraft, b: SavedFlyerDraft): number {
  if (b.updatedAt !== a.updatedAt) {
    return b.updatedAt - a.updatedAt;
  }
  if (b.createdAt !== a.createdAt) {
    return b.createdAt - a.createdAt;
  }
  return a.id.localeCompare(b.id);
}

/**
 * Opens (or returns the cached handle to) the local IndexedDB vault.
 */
export async function getVaultDb(): Promise<IDBPDatabase<PosterVaultSchema>> {
  ensureIndexedDb();
  if (!dbPromise) {
    dbPromise = openDB<PosterVaultSchema>(VAULT_DB_NAME, VAULT_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(BRAND_STORE_NAME)) {
          db.createObjectStore(BRAND_STORE_NAME, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(DRAFTS_STORE_NAME)) {
          const draftsStore = db.createObjectStore(DRAFTS_STORE_NAME, {
            keyPath: 'id',
          });
          draftsStore.createIndex('updatedAt', 'updatedAt');
        }
      },
      blocked() {
        dbPromise = null;
      },
      blocking() {
        const current = dbPromise;
        dbPromise = null;
        if (current) {
          void current.then((db) => db.close()).catch(() => undefined);
        }
      },
      terminated() {
        dbPromise = null;
      },
    }).catch((error: unknown) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

/**
 * Closes any cached IndexedDB connection cleanly (useful in tests or database resets).
 */
export async function closeVaultDb(): Promise<void> {
  if (!dbPromise) return;
  const current = dbPromise;
  dbPromise = null;
  try {
    const db = await current;
    db.close();
  } catch {
    // Ignore close errors if connection failed to open.
  }
}

/**
 * Creates a fresh default "My Church Brand" profile.
 */
export function createDefaultBrandProfile(): ChurchBrandProfile {
  return {
    id: DEFAULT_BRAND_ID,
    churchNameTe: '',
    churchNameEn: '',
    taglineTe: '',
    taglineEn: '',
    logoDataUrl: undefined,
    pastorNameTe: '',
    pastorNameEn: '',
    useDaivajanuluHonorific: true,
    pastorPhotoDataUrl: undefined,
    pastorFrameStyle: 'circle',
    defaultTimings: 'ప్రతి ఆదివారం ఉదయం 9:30 గంటలకు',
    defaultAddress: '',
    defaultPhone: '',
    preferredTheme: 'royal-gold',
    preferredFontPair: 'ramabhadra-anek',
    updatedAt: Date.now(),
  };
}

/**
 * Reads the saved "My Church Brand" profile from IndexedDB, or null if none exists.
 */
export async function getBrandProfile(): Promise<ChurchBrandProfile | null> {
  const db = await getVaultDb();
  const record = await db.get(BRAND_STORE_NAME, DEFAULT_BRAND_ID);
  return record ?? null;
}

/**
 * Persists the "My Church Brand" profile under id `'default'`.
 */
export async function saveBrandProfile(
  profile: ChurchBrandProfile,
): Promise<ChurchBrandProfile> {
  const db = await getVaultDb();
  const normalized: ChurchBrandProfile = {
    ...profile,
    id: DEFAULT_BRAND_ID,
    updatedAt:
      Number.isFinite(profile.updatedAt) && profile.updatedAt > 0
        ? profile.updatedAt
        : Date.now(),
  };
  await db.put(BRAND_STORE_NAME, normalized);
  return normalized;
}

/**
 * Deletes the saved "My Church Brand" profile from IndexedDB.
 */
export async function clearBrandProfile(): Promise<void> {
  const db = await getVaultDb();
  await db.delete(BRAND_STORE_NAME, DEFAULT_BRAND_ID);
}

/**
 * Lists all saved flyer drafts sorted newest-first by `updatedAt`.
 */
export async function listSavedDrafts(): Promise<SavedFlyerDraft[]> {
  const db = await getVaultDb();
  const drafts = await db.getAll(DRAFTS_STORE_NAME);
  return drafts.sort(compareDraftsDesc);
}

/**
 * Retrieves a single saved flyer draft by id, or null if not found.
 */
export async function getSavedDraft(id: string): Promise<SavedFlyerDraft | null> {
  if (!id.trim()) return null;
  const db = await getVaultDb();
  const draft = await db.get(DRAFTS_STORE_NAME, id);
  return draft ?? null;
}

/**
 * Saves or updates a flyer draft and prunes oldest drafts beyond MAX_SAVED_DRAFTS (40).
 */
export async function saveFlyerDraft(
  draft: SavedFlyerDraft,
): Promise<SavedFlyerDraft> {
  const trimmedId = draft.id.trim();
  if (!trimmedId) {
    throw new Error('Flyer draft id cannot be empty.');
  }

  const db = await getVaultDb();
  const now = Date.now();
  const normalized: SavedFlyerDraft = {
    ...draft,
    id: trimmedId,
    createdAt:
      Number.isFinite(draft.createdAt) && draft.createdAt > 0
        ? draft.createdAt
        : now,
    updatedAt:
      Number.isFinite(draft.updatedAt) && draft.updatedAt > 0
        ? draft.updatedAt
        : now,
  };

  const tx = db.transaction(DRAFTS_STORE_NAME, 'readwrite');
  const store = tx.objectStore(DRAFTS_STORE_NAME);
  await store.put(normalized);

  const allDrafts = await store.getAll();
  if (allDrafts.length > MAX_SAVED_DRAFTS) {
    allDrafts.sort(compareDraftsDesc);
    const staleDrafts = allDrafts.slice(MAX_SAVED_DRAFTS);
    for (const stale of staleDrafts) {
      await store.delete(stale.id);
    }
  }

  await tx.done;
  return normalized;
}

/**
 * Deletes a saved flyer draft by id.
 */
export async function deleteFlyerDraft(id: string): Promise<void> {
  if (!id.trim()) return;
  const db = await getVaultDb();
  await db.delete(DRAFTS_STORE_NAME, id);
}

/**
 * Clears all saved flyer drafts from IndexedDB.
 */
export async function clearAllDrafts(): Promise<void> {
  const db = await getVaultDb();
  await db.clear(DRAFTS_STORE_NAME);
}

/**
 * Atomically replaces brand and drafts stores (used during backup restore).
 */
export async function replaceVaultContents(
  brand: ChurchBrandProfile | null,
  drafts: SavedFlyerDraft[],
): Promise<{ brandRestored: boolean; draftsRestored: number }> {
  const db = await getVaultDb();
  const tx = db.transaction([BRAND_STORE_NAME, DRAFTS_STORE_NAME], 'readwrite');
  const brandStore = tx.objectStore(BRAND_STORE_NAME);
  const draftsStore = tx.objectStore(DRAFTS_STORE_NAME);

  await brandStore.clear();
  await draftsStore.clear();

  let brandRestored = false;
  if (brand) {
    const normalizedBrand: ChurchBrandProfile = {
      ...brand,
      id: DEFAULT_BRAND_ID,
      updatedAt:
        Number.isFinite(brand.updatedAt) && brand.updatedAt > 0
          ? brand.updatedAt
          : Date.now(),
    };
    await brandStore.put(normalizedBrand);
    brandRestored = true;
  }

  const cappedDrafts = [...drafts]
    .sort(compareDraftsDesc)
    .slice(0, MAX_SAVED_DRAFTS);
  for (const draft of cappedDrafts) {
    await draftsStore.put(draft);
  }

  await tx.done;
  return {
    brandRestored,
    draftsRestored: cappedDrafts.length,
  };
}

function isVenueEmptyOrDefault(
  venueOrAddress: string,
  extraDefaults?: string[],
): boolean {
  const trimmed = venueOrAddress.trim();
  if (!trimmed) return true;
  const normalized = trimmed.toLowerCase();
  if (DEFAULT_VENUE_PLACEHOLDERS.has(normalized)) return true;
  if (extraDefaults) {
    return extraDefaults.some((item) => item.trim().toLowerCase() === normalized);
  }
  return false;
}

/**
 * Merges a saved ChurchBrandProfile into a PosterConfig immutably without clobbering
 * celebrant/departed portraits or condolence-specific theme overrides.
 */
export function applyBrandToPosterConfig(
  brand: ChurchBrandProfile,
  config: PosterConfig,
  options?: ApplyBrandOptions,
): PosterConfig {
  const templateSpec = getPosterTemplate(config.templateId);
  const fields = config.fields;
  const isHonoreeTemplate = HONOREE_PORTRAIT_TEMPLATES.has(config.templateId);
  const isCondolenceTemplate = config.templateId === 'condolence-memorial';

  const brandChurchTe = brand.churchNameTe.trim();
  const brandChurchEn = brand.churchNameEn.trim();
  const brandPhone = brand.defaultPhone.trim();
  const brandAddress = brand.defaultAddress.trim();
  const brandTimings = brand.defaultTimings.trim();
  const brandPastorName = brand.pastorNameTe.trim() || brand.pastorNameEn.trim();

  let nextVenue = fields.venueOrAddress;
  if (
    brandAddress &&
    isVenueEmptyOrDefault(fields.venueOrAddress, options?.defaultVenueValues)
  ) {
    nextVenue = brandAddress;
  }

  let nextDateTimeLabel = fields.dateTimeLabel;
  if (config.templateId === 'sunday-worship' && brandTimings) {
    nextDateTimeLabel = brandTimings;
  }

  let nextSpeakerName = fields.speakerOrHonoreeName;
  let nextSpeakerHonorific = fields.speakerHonorific;
  let nextPortraitDataUrl = templateSpec.supportsPortrait ? fields.portraitDataUrl : undefined;
  let nextPortraitFrameStyle = fields.portraitFrameStyle;
  let nextShowPortrait = templateSpec.supportsPortrait ? fields.showPortrait : false;

  if (!isHonoreeTemplate && templateSpec.usesPastorSpeakerDefault) {
    if (brandPastorName) {
      nextSpeakerName = brandPastorName;
      nextSpeakerHonorific = brand.useDaivajanuluHonorific
        ? DAIVAJANULU_HONORIFIC
        : '';
    }
    if (templateSpec.supportsPortrait) {
      nextPortraitFrameStyle = brand.pastorFrameStyle;
      if (brand.pastorPhotoDataUrl) {
        nextPortraitDataUrl = brand.pastorPhotoDataUrl;
        nextShowPortrait = true;
      }
    }
  }

  return {
    ...config,
    ...(config.visualEffects
      ? { visualEffects: { ...config.visualEffects } }
      : {}),
    themeId: isCondolenceTemplate ? config.themeId : brand.preferredTheme,
    fontPairId: brand.preferredFontPair,
    updatedAt: Date.now(),
    fields: {
      ...fields,
      verse: { ...fields.verse },
      sermonPoints: [...fields.sermonPoints] as [string, string, string],
      churchNameTe: brandChurchTe || fields.churchNameTe,
      churchNameEn: brandChurchEn || fields.churchNameEn,
      churchLogoDataUrl: brand.logoDataUrl || fields.churchLogoDataUrl,
      contactPhone: brandPhone || fields.contactPhone,
      venueOrAddress: nextVenue,
      dateTimeLabel: nextDateTimeLabel,
      speakerOrHonoreeName: nextSpeakerName,
      speakerHonorific: nextSpeakerHonorific,
      portraitDataUrl: nextPortraitDataUrl,
      portraitFrameStyle: nextPortraitFrameStyle,
      showPortrait: nextShowPortrait,
    },
  };
}
