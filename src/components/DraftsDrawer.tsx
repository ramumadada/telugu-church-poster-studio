import { BookmarkPlus, Copy, FolderOpen, Trash2, X } from 'lucide-react';
import { getPosterTemplate } from '../lib/poster';
import type { PosterConfig, SavedFlyerDraft } from '../types/poster';

interface DraftsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  drafts: SavedFlyerDraft[];
  onLoadDraft: (config: PosterConfig) => void;
  onDuplicateDraft: (draft: SavedFlyerDraft) => Promise<void>;
  onDeleteDraft: (id: string) => Promise<void>;
  onSaveCurrentAsDraft: () => Promise<void>;
  t: (te: string, en: string) => string;
}

export function DraftsDrawer({
  isOpen,
  onClose,
  drafts,
  onLoadDraft,
  onDuplicateDraft,
  onDeleteDraft,
  onSaveCurrentAsDraft,
  t,
}: DraftsDrawerProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drafts-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl dark:border-l dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#102447] px-4 py-3 text-white dark:border-slate-700 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <FolderOpen className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 id="drafts-drawer-title" className="font-telugu-ui text-base font-bold">
              {t('సేవ్ చేసిన పోస్టర్ డ్రాఫ్ట్‌లు', 'Recent Flyers & Drafts')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('మూసివేయి', 'Close Drafts Drawer')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white/90 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="border-b border-stone-200 bg-stone-50 p-3 dark:border-slate-700 dark:bg-slate-950/90">
          <button
            type="button"
            onClick={() => void onSaveCurrentAsDraft()}
            className="font-telugu-ui flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-[#102447] hover:bg-amber-400 sm:text-sm dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
          >
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            <span>{t('ప్రస్తుత పోస్టర్‌ను డ్రాఫ్ట్‌గా సేవ్ చేయండి', 'Save Current Poster as Draft')}</span>
          </button>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {drafts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center dark:border-slate-700 dark:bg-slate-800/50">
              <p className="font-telugu-ui text-sm font-semibold text-stone-700 dark:text-slate-200">
                {t('ఇంకా ఏ డ్రాఫ్ట్ సేవ్ చేయలేదు.', 'No saved drafts yet.')}
              </p>
              <p className="font-telugu-ui mt-1 text-xs text-stone-500 dark:text-slate-400">
                {t(
                  'పైన బటన్ నొక్కి మీ పోస్టర్‌ను ఎప్పుడైనా మళ్లీ వాడుకోవడానికి సేవ్ చేయండి.',
                  'Tap the button above to save your current poster locally.',
                )}
              </p>
            </div>
          ) : (
            drafts.map((draft) => {
              const tpl = getPosterTemplate(draft.config.templateId);
              const dateLabel = new Date(draft.updatedAt).toLocaleDateString();
              return (
                <div
                  key={draft.id}
                  className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-950 dark:bg-amber-950/70 dark:text-amber-200 dark:ring-1 dark:ring-amber-500/40">
                        {t(tpl.nameTe, tpl.nameEn)}
                      </span>
                      <h3 className="font-telugu-ui mt-1 truncate text-sm font-bold text-stone-900 dark:text-slate-100">
                        {draft.label}
                      </h3>
                      <p className="font-telugu-ui truncate text-xs text-stone-600 dark:text-slate-400">
                        {draft.config.fields.churchNameTe || draft.config.fields.churchNameEn} • {dateLabel}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadDraft(draft.config);
                        onClose();
                      }}
                      className="font-telugu-ui min-h-[44px] flex-1 rounded-xl bg-[#102447] px-3 py-2 text-xs font-bold text-white hover:bg-[#19376d] dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
                    >
                      {t('తెరువు', 'Open')}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDuplicateDraft(draft)}
                      aria-label={t('నకలు చేయి', 'Duplicate Draft')}
                      className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('నకలు', 'Duplicate')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteDraft(draft.id)}
                      aria-label={t('తొలగించు', 'Delete Draft')}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
