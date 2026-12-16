export {
  OFFLINE_SCENIC_BACKDROPS,
  getOfflineBackdropById,
  getRecommendedBackdropsForTemplate,
} from './offlineBackdrops';

export {
  FREE_BACKGROUND_COMPRESSION_OPTIONS,
  FREE_BG_QUERY_PRESETS,
  clearFreeBackgroundCache,
  fetchPicsumScenicList,
  getFreeBackgroundCacheSize,
  importFreeBackgroundAsDataUrl,
  inferBackgroundCategory,
  searchFreeBackgrounds,
  searchWikimediaBackgrounds,
  stripHtmlTags,
  type FreeBackgroundSearchResult,
  type FreeBgQueryPreset,
  type ImportedBackgroundResult,
  type PicsumListOptions,
  type SearchFreeBackgroundsOptions,
  type WikimediaSearchOptions,
} from './backgroundApi';
