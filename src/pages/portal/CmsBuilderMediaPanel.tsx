import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  FilePlus2,
  History,
  Image as ImageIcon,
  Layers,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { SectionRenderer } from '../../components/SectionRenderer';
import { useAppContext } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { MediaPickerModal } from './CmsIdentityThemeNavPanel';
import type {
  AdminWorkspaceData,
  BlockType,
  CmsPage,
  MediaAsset,
  PublishStatus,
  SectionData,
} from './PortalTypes';
import { hasPerm } from './PortalTypes';

const BLOCK_TEMPLATES: {
  type: BlockType;
  label: string;
  defaultContentBn: Record<string, unknown>;
  defaultContentEn: Record<string, unknown>;
}[] = [
  {
    type: 'hero',
    label: 'Hero Banner',
    defaultContentBn: { headline: 'মাদ্রাসার শিরোনাম', subheadline: 'বিস্তারিত বিবরণ এখানে লিখুন।' },
    defaultContentEn: { headline: 'Institutional Hero Title', subheadline: 'Detailed summary here.' },
  },
  {
    type: 'rich_text',
    label: 'Editorial Rich Text',
    defaultContentBn: { paragraphs: ['প্রথম অনুচ্ছেদ এখানে লিখুন।', 'দ্বিতীয় অনুচ্ছেদ এখানে লিখুন।'] },
    defaultContentEn: { paragraphs: ['Write the first editorial paragraph here.', 'Write the second paragraph here.'] },
  },
  {
    type: 'statistics',
    label: 'Pillars / Statistics Grid',
    defaultContentBn: { stats: [{ number: '১৭', label: 'শিক্ষকমণ্ডলী', detail: 'পূর্ণাঙ্গ অনুষদ' }] },
    defaultContentEn: { stats: [{ number: '17', label: 'Faculty Members', detail: 'Full academic roster' }] },
  },
  {
    type: 'profile_statement',
    label: 'Leadership Statement',
    defaultContentBn: { profileKey: 'head_statement' },
    defaultContentEn: { profileKey: 'head_statement' },
  },
  {
    type: 'management_directory',
    label: 'Management Boards Directory',
    defaultContentBn: { boardType: 'both' },
    defaultContentEn: { boardType: 'both' },
  },
  {
    type: 'teachers_directory',
    label: 'Teachers Directory (17 Faculty)',
    defaultContentBn: {},
    defaultContentEn: {},
  },
  {
    type: 'announcements_notices',
    label: 'Notice Board & News Split',
    defaultContentBn: {},
    defaultContentEn: {},
  },
  {
    type: 'events_list',
    label: 'Events Showcase',
    defaultContentBn: {},
    defaultContentEn: {},
  },
  {
    type: 'downloadable_documents',
    label: 'Downloadable Documents',
    defaultContentBn: {},
    defaultContentEn: {},
  },
  {
    type: 'image_gallery',
    label: 'Campus Photo Gallery',
    defaultContentBn: {},
    defaultContentEn: {},
  },
  {
    type: 'data_table',
    label: 'Marks Distribution / Data Table',
    defaultContentBn: { profileKey: 'marks_distribution' },
    defaultContentEn: { profileKey: 'marks_distribution' },
  },
  {
    type: 'sacred_quotes_testimonials',
    label: 'Sacred Quotes & Epigraphs',
    defaultContentBn: { quotes: [{ text: 'উক্তি এখানে লিখুন', source: 'সূত্র' }] },
    defaultContentEn: { quotes: [{ text: 'Enter quotation here', source: 'Source' }] },
  },
  {
    type: 'faq_accordion',
    label: 'FAQ Accordion',
    defaultContentBn: { items: [{ question: 'ভর্তি সংক্রান্ত প্রশ্ন?', answer: 'উত্তর এখানে লিখুন।' }] },
    defaultContentEn: { items: [{ question: 'Admission question?', answer: 'Answer here.' }] },
  },
  {
    type: 'video_embed',
    label: 'Video Embed (YouTube/Vimeo)',
    defaultContentBn: { embedUrl: '' },
    defaultContentEn: { embedUrl: '' },
  },
  {
    type: 'cta',
    label: 'Call-To-Action Banner',
    defaultContentBn: { description: 'ভর্তি ও যোগাযোগ সংক্রান্ত আহ্বান বার্তা।' },
    defaultContentEn: { description: 'Call to action summary for visitors and guardians.' },
  },
  {
    type: 'custom_section',
    label: 'Custom Section',
    defaultContentBn: { paragraphs: ['কাস্টম সেকশন কনটেন্ট।'] },
    defaultContentEn: { paragraphs: ['Custom section content.'] },
  },
];

export function CmsBuilderMediaPanel({
  data,
  onRefresh,
}: {
  data: AdminWorkspaceData;
  onRefresh: () => void;
}) {
  const { user, refreshPublicData } = useAppContext();
  const canPages = hasPerm(user, 'cms:pages');
  const canPublish = hasPerm(user, 'cms:publish');
  const canMedia = hasPerm(user, 'cms:media');

  const [subTab, setSubTab] = useState<'pages' | 'media' | 'revisions'>(
    canPages ? 'pages' : 'media'
  );

  const [selectedPageId, setSelectedPageId] = useState<string>(data.pages[0]?.id || 'page-home');
  const [draftPage, setDraftPage] = useState<CmsPage | null>(() => data.pages[0] || null);
  const [expandedSectionId, setExpandedSectionId] = useState<string | null>(null);
  const [contentJsonBn, setContentJsonBn] = useState('');
  const [contentJsonEn, setContentJsonEn] = useState('');
  const [newBlockType, setNewBlockType] = useState<BlockType>('rich_text');

  // New Custom Page Modal
  const [createPageOpen, setCreatePageOpen] = useState(false);
  const [newPageSlug, setNewPageSlug] = useState('');
  const [newPageTitleBn, setNewPageTitleBn] = useState('');
  const [newPageTitleEn, setNewPageTitleEn] = useState('');

  // Preview Modal
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewLocale, setPreviewLocale] = useState<'bn' | 'en'>('bn');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  // Media Picker Target
  const [mediaPickerTarget, setMediaPickerTarget] = useState<null | { type: 'pageBanner' } | { type: 'sectionImage'; sectionId: string }>(null);

  // Media Library Upload State
  const [mediaFolderFilter, setMediaFolderFilter] = useState<string>('all');
  const [uploadFolder, setUploadFolder] = useState<MediaAsset['folder']>('campus');
  const [uploadTitleBn, setUploadTitleBn] = useState('');
  const [uploadTitleEn, setUploadTitleEn] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const [draggedSecIdx, setDraggedSecIdx] = useState<number | null>(null);

  useEffect(() => {
    const found = data.pages.find((p) => p.id === selectedPageId) || data.pages[0];
    if (found) {
      setSelectedPageId(found.id);
      setDraftPage(JSON.parse(JSON.stringify(found)) as CmsPage);
    }
  }, [data.pages, selectedPageId]);

  const openSectionEditor = (sec: SectionData) => {
    if (expandedSectionId === sec.id) {
      setExpandedSectionId(null);
      return;
    }
    setExpandedSectionId(sec.id);
    setContentJsonBn(JSON.stringify(sec.content?.bn || {}, null, 2));
    setContentJsonEn(JSON.stringify(sec.content?.en || {}, null, 2));
  };

  const commitSectionJson = (secId: string): SectionData[] | null => {
    if (!draftPage) return null;
    if (expandedSectionId !== secId) return draftPage.sections;
    try {
      const parsedBn = JSON.parse(contentJsonBn || '{}') as Record<string, unknown>;
      const parsedEn = JSON.parse(contentJsonEn || '{}') as Record<string, unknown>;
      return draftPage.sections.map((s) =>
        s.id === secId ? { ...s, content: { bn: parsedBn, en: parsedEn } } : s
      );
    } catch {
      void Swal.fire({
        icon: 'error',
        title: 'Invalid JSON in Section Content',
        text: 'Please check Bangla/English JSON syntax before saving.',
        confirmButtonColor: '#174C3C',
      });
      return null;
    }
  };

  const handleSavePage = async () => {
    if (!draftPage) return;
    let sectionsToSave = draftPage.sections;
    if (expandedSectionId) {
      const updatedSecs = commitSectionJson(expandedSectionId);
      if (!updatedSecs) return;
      sectionsToSave = updatedSecs;
    }

    try {
      await apiRequest(`/api/admin/pages/${draftPage.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          slug: draftPage.slug,
          title: draftPage.title,
          subtitle: draftPage.subtitle,
          bannerImageUrl: draftPage.bannerImageUrl,
          status: draftPage.status,
          scheduledAt: draftPage.scheduledAt || undefined,
          showInNav: draftPage.showInNav,
          seo: draftPage.seo,
          sections: sectionsToSave,
        }),
      });
      await refreshPublicData();
      onRefresh();
      await Swal.fire({ icon: 'success', title: 'Page & Sections Saved', confirmButtonColor: '#174C3C' });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Save Failed',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    }
  };

  const handleCreateCustomPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageSlug.trim() || !newPageTitleEn.trim()) return;
    try {
      const res = await apiRequest<{ page: CmsPage }>('/api/admin/pages', {
        method: 'POST',
        body: JSON.stringify({
          slug: newPageSlug.trim(),
          title: { bn: newPageTitleBn.trim() || newPageTitleEn.trim(), en: newPageTitleEn.trim() },
          subtitle: { bn: '', en: '' },
          status: 'draft',
          showInNav: false,
          sections: [
            {
              id: `sec-${Date.now()}`,
              order: 1,
              blockType: 'rich_text',
              layoutVariant: 'default',
              visible: true,
              backgroundStyle: 'canvas',
              title: { bn: newPageTitleBn.trim() || newPageTitleEn.trim(), en: newPageTitleEn.trim() },
              subtitle: { bn: '', en: '' },
              content: {
                bn: { paragraphs: ['নতুন কাস্টম পেজের প্রথম অনুচ্ছেদ।'] },
                en: { paragraphs: ['First paragraph of the new custom page.'] },
              },
            },
          ],
        }),
      });
      setCreatePageOpen(false);
      setNewPageSlug('');
      setNewPageTitleBn('');
      setNewPageTitleEn('');
      setSelectedPageId(res.page.id);
      await refreshPublicData();
      onRefresh();
      await Swal.fire({ icon: 'success', title: 'Custom Page Created', confirmButtonColor: '#174C3C' });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Creation Error',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    }
  };

  const moveSection = (index: number, toIndex: number) => {
    if (!draftPage || toIndex < 0 || toIndex >= draftPage.sections.length) return;
    const copy = [...draftPage.sections];
    const [item] = copy.splice(index, 1);
    copy.splice(toIndex, 0, item);
    setDraftPage({
      ...draftPage,
      sections: copy.map((s, idx) => ({ ...s, order: idx + 1 })),
    });
  };

  const addBlock = () => {
    if (!draftPage) return;
    const tpl = BLOCK_TEMPLATES.find((t) => t.type === newBlockType) || BLOCK_TEMPLATES[1];
    const newSec: SectionData = {
      id: `sec-${Date.now()}`,
      pageId: draftPage.id,
      order: draftPage.sections.length + 1,
      blockType: tpl.type,
      layoutVariant: 'default',
      visible: true,
      backgroundStyle: 'canvas',
      title: { bn: tpl.label, en: tpl.label },
      subtitle: { bn: '', en: '' },
      content: {
        bn: JSON.parse(JSON.stringify(tpl.defaultContentBn)),
        en: JSON.parse(JSON.stringify(tpl.defaultContentEn)),
      },
      updatedAt: new Date().toISOString(),
    };
    setDraftPage({
      ...draftPage,
      sections: [...draftPage.sections, newSec],
    });
    openSectionEditor(newSec);
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        setUploading(true);
        await apiRequest('/api/admin/media/upload', {
          method: 'POST',
          body: JSON.stringify({
            base64Data: reader.result as string,
            mimeType: file.type || 'image/jpeg',
            fileName: file.name,
            titleBn: uploadTitleBn || file.name,
            titleEn: uploadTitleEn || file.name,
            folder: uploadFolder,
          }),
        });
        setUploadTitleBn('');
        setUploadTitleEn('');
        onRefresh();
        await Swal.fire({ icon: 'success', title: 'Asset Uploaded', confirmButtonColor: '#174C3C' });
      } catch (err) {
        await Swal.fire({
          icon: 'error',
          title: 'Upload Failed',
          text: err instanceof Error ? err.message : 'Unable to upload file.',
          confirmButtonColor: '#174C3C',
        });
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 bg-[var(--theme-canvas)] p-1.5 border border-[var(--theme-border)] w-fit card-radius">
        {canPages && (
          <button
            type="button"
            onClick={() => setSubTab('pages')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius ${
              subTab === 'pages' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
            }`}
          >
            Homepage & Custom Page Builder
          </button>
        )}
        {canMedia && (
          <button
            type="button"
            onClick={() => setSubTab('media')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius ${
              subTab === 'media' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
            }`}
          >
            Media Library ({data.media.length})
          </button>
        )}
        {canPages && (
          <button
            type="button"
            onClick={() => setSubTab('revisions')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius ${
              subTab === 'revisions' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
            }`}
          >
            Revisions & Restore ({data.revisions.length})
          </button>
        )}
      </div>

      {/* TAB 1: HOMEPAGE & CUSTOM PAGE BUILDER */}
      {subTab === 'pages' && canPages && draftPage && (
        <div className="space-y-5">
          {/* Top Page Selector & Actions */}
          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-4 flex flex-wrap items-center justify-between gap-3 card-radius">
            <div className="flex flex-wrap items-center gap-2">
              <Layers className="w-4 h-4 text-[var(--theme-primary)]" />
              <select
                value={draftPage.id}
                onChange={(e) => {
                  setExpandedSectionId(null);
                  setSelectedPageId(e.target.value);
                }}
                className="px-3 py-2 text-sm font-semibold border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                {data.pages.map((p) => (
                  <option key={p.id} value={p.id}>
                    /{p.slug} — {p.title.en} ({p.status})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setCreatePageOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[var(--theme-border)] hover:border-[var(--theme-primary)] cursor-pointer btn-radius"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                New Custom Page
              </button>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/pages/${draftPage.id}/duplicate`, { method: 'POST' });
                  onRefresh();
                  await Swal.fire({ icon: 'success', title: 'Page Duplicated', confirmButtonColor: '#174C3C' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
              >
                <Copy className="w-3.5 h-3.5" />
                Duplicate
              </button>
              {!draftPage.isSystemPage && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await Swal.fire({
                      icon: 'warning',
                      title: `Delete /${draftPage.slug}?`,
                      showCancelButton: true,
                      confirmButtonColor: '#174C3C',
                    });
                    if (ok.isConfirmed) {
                      await apiRequest(`/api/admin/pages/${draftPage.id}`, { method: 'DELETE' });
                      setSelectedPageId(data.pages[0]?.id || 'page-home');
                      await refreshPublicData();
                      onRefresh();
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-red-300 text-red-700 cursor-pointer btn-radius"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[var(--theme-border)] hover:border-[var(--theme-primary)] cursor-pointer btn-radius"
              >
                <Eye className="w-3.5 h-3.5" />
                Responsive Preview
              </button>
              <button
                type="button"
                onClick={() => void handleSavePage()}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
              >
                <Save className="w-3.5 h-3.5" />
                Save Page
              </button>
            </div>
          </div>

          {/* Page Metadata & Publishing Settings */}
          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 grid grid-cols-1 md:grid-cols-3 gap-4 card-radius">
            <div>
              <label className="block text-xs font-medium mb-1">Page Title (Bangla)</label>
              <input
                value={draftPage.title.bn}
                onChange={(e) => setDraftPage({ ...draftPage, title: { ...draftPage.title, bn: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Page Title (English)</label>
              <input
                value={draftPage.title.en}
                onChange={(e) => setDraftPage({ ...draftPage, title: { ...draftPage.title, en: e.target.value } })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">URL Slug {!draftPage.isSystemPage && '(Editable)'}</label>
              <input
                disabled={draftPage.isSystemPage}
                value={draftPage.slug}
                onChange={(e) => setDraftPage({ ...draftPage, slug: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-surface)] tabular-nums-mono btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Publish Status {!canPublish && '(Requires cms:publish)'}</label>
              <select
                disabled={!canPublish}
                value={draftPage.status}
                onChange={(e) => setDraftPage({ ...draftPage, status: e.target.value as PublishStatus })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="published">Published (Live)</option>
                <option value="draft">Draft (Preview Only)</option>
                <option value="unpublished">Unpublished (Hidden)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Scheduled Publish At (Optional)</label>
              <input
                type="datetime-local"
                value={draftPage.scheduledAt ? draftPage.scheduledAt.slice(0, 16) : ''}
                onChange={(e) => setDraftPage({ ...draftPage, scheduledAt: e.target.value ? new Date(e.target.value).toISOString() : undefined })}
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Banner Image URL</label>
              <div className="flex gap-2">
                <input
                  value={draftPage.bannerImageUrl || ''}
                  onChange={(e) => setDraftPage({ ...draftPage, bannerImageUrl: e.target.value })}
                  className="flex-1 px-2.5 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                />
                <button
                  type="button"
                  onClick={() => setMediaPickerTarget({ type: 'pageBanner' })}
                  className="px-3 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
                >
                  Pick
                </button>
              </div>
            </div>
          </div>

          {/* Section List with Drag & Drop + Inline Bilingual Editor */}
          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-4 card-radius">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--theme-border)] pb-3">
              <div>
                <h3 className="font-semibold text-sm">
                  Modular Page Sections ({draftPage.sections.length}) — Drag or Use Arrows to Reorder
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={newBlockType}
                  onChange={(e) => setNewBlockType(e.target.value as BlockType)}
                  className="px-3 py-1.5 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                >
                  {BLOCK_TEMPLATES.map((t) => (
                    <option key={t.type} value={t.type}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={addBlock}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[var(--theme-primary)] text-white cursor-pointer btn-radius"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Block
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {draftPage.sections.map((sec, idx) => {
                const isExpanded = expandedSectionId === sec.id;
                return (
                  <div
                    key={sec.id}
                    draggable
                    onDragStart={() => setDraggedSecIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (draggedSecIdx !== null && draggedSecIdx !== idx) {
                        moveSection(draggedSecIdx, idx);
                      }
                      setDraggedSecIdx(null);
                    }}
                    className={`border card-radius ${
                      sec.visible ? 'border-[var(--theme-border)] bg-[var(--theme-surface)]' : 'border-amber-300/60 bg-amber-50/40'
                    }`}
                  >
                    <div className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="tabular-nums-mono text-xs font-bold text-[var(--theme-primary)] px-2 py-0.5 bg-[var(--theme-canvas)] border border-[var(--theme-border)] btn-radius">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-primary)]">
                            {sec.blockType.replace(/_/g, ' ')} · {sec.backgroundStyle}
                          </div>
                          <div className="text-sm font-medium truncate">
                            {sec.title.en || sec.title.bn || sec.id}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setDraftPage({
                              ...draftPage,
                              sections: draftPage.sections.map((s) =>
                                s.id === sec.id ? { ...s, visible: !s.visible } : s
                              ),
                            });
                          }}
                          title="Toggle Section Visibility"
                          className="p-1.5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] cursor-pointer btn-radius"
                        >
                          {sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-amber-700" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, idx - 1)}
                          className="p-1.5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] cursor-pointer btn-radius"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, idx + 1)}
                          className="p-1.5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] cursor-pointer btn-radius"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openSectionEditor(sec)}
                          className="px-3 py-1.5 text-xs font-semibold border border-[var(--theme-border)] bg-[var(--theme-canvas)] hover:border-[var(--theme-primary)] cursor-pointer btn-radius"
                        >
                          {isExpanded ? 'Close' : 'Edit Block'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (expandedSectionId === sec.id) setExpandedSectionId(null);
                            setDraftPage({
                              ...draftPage,
                              sections: draftPage.sections
                                .filter((s) => s.id !== sec.id)
                                .map((s, i) => ({ ...s, order: i + 1 })),
                            });
                          }}
                          className="p-1.5 text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="p-4 border-t border-[var(--theme-border)] bg-[var(--theme-canvas)] space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium mb-1">Section Title (Bangla)</label>
                            <input
                              value={sec.title.bn}
                              onChange={(e) =>
                                setDraftPage({
                                  ...draftPage,
                                  sections: draftPage.sections.map((s) =>
                                    s.id === sec.id ? { ...s, title: { ...s.title, bn: e.target.value } } : s
                                  ),
                                })
                              }
                              className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">Section Title (English)</label>
                            <input
                              value={sec.title.en}
                              onChange={(e) =>
                                setDraftPage({
                                  ...draftPage,
                                  sections: draftPage.sections.map((s) =>
                                    s.id === sec.id ? { ...s, title: { ...s.title, en: e.target.value } } : s
                                  ),
                                })
                              }
                              className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">Subtitle (Bangla)</label>
                            <input
                              value={sec.subtitle.bn}
                              onChange={(e) =>
                                setDraftPage({
                                  ...draftPage,
                                  sections: draftPage.sections.map((s) =>
                                    s.id === sec.id ? { ...s, subtitle: { ...s.subtitle, bn: e.target.value } } : s
                                  ),
                                })
                              }
                              className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">Subtitle (English)</label>
                            <input
                              value={sec.subtitle.en}
                              onChange={(e) =>
                                setDraftPage({
                                  ...draftPage,
                                  sections: draftPage.sections.map((s) =>
                                    s.id === sec.id ? { ...s, subtitle: { ...s.subtitle, en: e.target.value } } : s
                                  ),
                                })
                              }
                              className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">Background Style</label>
                            <select
                              value={sec.backgroundStyle}
                              onChange={(e) =>
                                setDraftPage({
                                  ...draftPage,
                                  sections: draftPage.sections.map((s) =>
                                    s.id === sec.id
                                      ? { ...s, backgroundStyle: e.target.value as SectionData['backgroundStyle'] }
                                      : s
                                  ),
                                })
                              }
                              className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                            >
                              <option value="canvas">Canvas</option>
                              <option value="surface">Surface</option>
                              <option value="primary">Primary Institutional</option>
                              <option value="accent">Accent Tint</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">Image URL</label>
                            <div className="flex gap-2">
                              <input
                                value={sec.imageUrl || ''}
                                onChange={(e) =>
                                  setDraftPage({
                                    ...draftPage,
                                    sections: draftPage.sections.map((s) =>
                                      s.id === sec.id ? { ...s, imageUrl: e.target.value } : s
                                    ),
                                  })
                                }
                                className="flex-1 px-2.5 py-2 text-xs border border-[var(--theme-border)] btn-radius"
                              />
                              <button
                                type="button"
                                onClick={() => setMediaPickerTarget({ type: 'sectionImage', sectionId: sec.id })}
                                className="px-3 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius inline-flex items-center gap-1"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                Pick
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-medium mb-1">Block Content — Bangla (JSON)</label>
                            <textarea
                              rows={8}
                              value={contentJsonBn}
                              onChange={(e) => setContentJsonBn(e.target.value)}
                              className="w-full p-2.5 text-xs font-mono border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium mb-1">Block Content — English (JSON)</label>
                            <textarea
                              rows={8}
                              value={contentJsonEn}
                              onChange={(e) => setContentJsonEn(e.target.value)}
                              className="w-full p-2.5 text-xs font-mono border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MEDIA LIBRARY */}
      {subTab === 'media' && canMedia && (
        <div className="space-y-6">
          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-4 card-radius">
            <h3 className="font-semibold text-base">
              Upload Media or Documents {data.imgbbConfigured ? '(ImgBB + MongoDB Binary)' : '(MongoDB Binary Store)'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <input
                placeholder="Title (Bangla)"
                value={uploadTitleBn}
                onChange={(e) => setUploadTitleBn(e.target.value)}
                className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
              <input
                placeholder="Title (English)"
                value={uploadTitleEn}
                onChange={(e) => setUploadTitleEn(e.target.value)}
                className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
              <select
                value={uploadFolder}
                onChange={(e) => setUploadFolder(e.target.value as MediaAsset['folder'])}
                className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="campus">Campus</option>
                <option value="leadership">Leadership Portraits</option>
                <option value="branding">Logos & Favicon</option>
                <option value="documents">PDF Documents</option>
                <option value="events">Events</option>
                <option value="general">General</option>
              </select>
              <label className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Select File (JPG/PNG/WebP/PDF)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf,text/plain"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFileUpload(f);
                  }}
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--theme-border)]">
              <input
                placeholder="Or register an external HTTPS image/PDF URL..."
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                className="flex-1 min-w-[240px] px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!externalUrl.trim()) return;
                  await apiRequest('/api/admin/media', {
                    method: 'POST',
                    body: JSON.stringify({
                      title: { bn: uploadTitleBn || 'বহিরাগত ফাইল', en: uploadTitleEn || 'External Asset' },
                      folder: uploadFolder,
                      category: externalUrl.endsWith('.pdf') ? 'document' : 'image',
                      url: externalUrl.trim(),
                    }),
                  });
                  setExternalUrl('');
                  onRefresh();
                }}
                className="px-4 py-2 text-xs font-semibold border border-[var(--theme-border)] hover:border-[var(--theme-primary)] cursor-pointer btn-radius"
              >
                Add External URL
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {['all', 'campus', 'leadership', 'branding', 'documents', 'events', 'general'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setMediaFolderFilter(f)}
                className={`px-3 py-1.5 text-xs capitalize border cursor-pointer btn-radius ${
                  mediaFolderFilter === f
                    ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                    : 'bg-[var(--theme-canvas)] border-[var(--theme-border)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.media
              .filter((m) => mediaFolderFilter === 'all' || m.folder === mediaFolderFilter)
              .map((m) => (
                <div key={m.id} className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-3 card-radius space-y-2">
                  {m.category === 'image' ? (
                    <img src={m.url} alt={m.alt.en} className="w-full h-36 object-cover bg-black/5" />
                  ) : (
                    <div className="w-full h-36 bg-[var(--theme-surface)] flex flex-col items-center justify-center text-xs font-semibold text-[var(--theme-primary)]">
                      <span>DOCUMENT</span>
                      <span className="text-[10px] text-[var(--theme-muted)] mt-1">{m.mimeType}</span>
                    </div>
                  )}
                  <div className="text-xs font-semibold truncate">{m.title.en}</div>
                  <div className="text-[11px] text-[var(--theme-muted)] truncate">{m.title.bn}</div>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--theme-border)]">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(m.url);
                        void Swal.fire({ icon: 'success', title: 'URL Copied', timer: 1200, showConfirmButton: false });
                      }}
                      className="text-[11px] font-medium text-[var(--theme-primary)] hover:underline cursor-pointer"
                    >
                      Copy URL
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiRequest(`/api/admin/media/${m.id}`, { method: 'DELETE' });
                        onRefresh();
                      }}
                      className="text-red-700 p-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 3: REVISIONS & RESTORE */}
      {subTab === 'revisions' && canPages && (
        <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
          {data.revisions.length === 0 ? (
            <div className="p-8 text-sm text-[var(--theme-muted)] text-center">
              Revision snapshots are created automatically whenever you update a page, theme, site identity, or institutional profile.
            </div>
          ) : (
            data.revisions.map((rev) => (
              <div key={rev.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--theme-primary)] uppercase">
                    <History className="w-3.5 h-3.5" />
                    <span>{rev.entityType}</span>
                    <span>·</span>
                    <span>{rev.createdByName}</span>
                  </div>
                  <div className="text-sm font-medium">{rev.summary}</div>
                  <div className="text-[11px] text-[var(--theme-muted)] tabular-nums-mono">
                    {new Date(rev.createdAt).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await Swal.fire({
                      icon: 'question',
                      title: 'Restore this snapshot?',
                      text: rev.summary,
                      showCancelButton: true,
                      confirmButtonColor: '#174C3C',
                    });
                    if (ok.isConfirmed) {
                      await apiRequest(`/api/admin/revisions/${rev.id}/restore`, { method: 'POST' });
                      await refreshPublicData();
                      onRefresh();
                      await Swal.fire({ icon: 'success', title: 'Revision Restored', confirmButtonColor: '#174C3C' });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold border border-[var(--theme-border)] hover:border-[var(--theme-primary)] cursor-pointer btn-radius"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restore
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Create New Custom Page Modal */}
      {createPageOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCustomPage}
            className="w-full max-w-md bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-6 space-y-4 card-radius shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--theme-border)] pb-3">
              <h3 className="font-semibold text-base">Create New Custom Page</h3>
              <button type="button" onClick={() => setCreatePageOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">URL Slug (e.g. annual-report)</label>
              <input
                required
                value={newPageSlug}
                onChange={(e) => setNewPageSlug(e.target.value)}
                placeholder="annual-report"
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Page Title (Bangla)</label>
              <input
                required
                value={newPageTitleBn}
                onChange={(e) => setNewPageTitleBn(e.target.value)}
                placeholder="বার্ষিক প্রতিবেদন"
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Page Title (English)</label>
              <input
                required
                value={newPageTitleEn}
                onChange={(e) => setNewPageTitleEn(e.target.value)}
                placeholder="Annual Report"
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreatePageOpen(false)} className="px-4 py-2 text-xs border border-[var(--theme-border)] btn-radius">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 text-xs font-semibold bg-[var(--theme-primary)] text-white cursor-pointer btn-radius">
                Create Draft Page
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Responsive Preview Modal */}
      {previewOpen && draftPage && (
        <div className="fixed inset-0 z-50 bg-black/75 flex flex-col">
          <div className="h-14 bg-[var(--theme-canvas)] border-b border-[var(--theme-border)] px-4 flex items-center justify-between gap-4">
            <div className="text-sm font-semibold">
              Live Preview: /{previewLocale}/{draftPage.slug === 'home' ? '' : draftPage.slug}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreviewLocale(previewLocale === 'bn' ? 'en' : 'bn')}
                className="px-3 py-1 text-xs font-semibold border border-[var(--theme-border)] cursor-pointer btn-radius"
              >
                Language: {previewLocale === 'bn' ? 'বাংলা (BN)' : 'English (EN)'}
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 border cursor-pointer btn-radius ${previewDevice === 'desktop' ? 'bg-[var(--theme-primary)] text-white' : 'border-[var(--theme-border)]'}`}
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('tablet')}
                className={`p-1.5 border cursor-pointer btn-radius ${previewDevice === 'tablet' ? 'bg-[var(--theme-primary)] text-white' : 'border-[var(--theme-border)]'}`}
              >
                <Tablet className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 border cursor-pointer btn-radius ${previewDevice === 'mobile' ? 'bg-[var(--theme-primary)] text-white' : 'border-[var(--theme-border)]'}`}
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold bg-[var(--theme-highlight)] text-white cursor-pointer btn-radius"
              >
                Close Preview
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-4 flex justify-center">
            <div
              className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] shadow-2xl overflow-y-auto transition-all"
              style={{
                width: previewDevice === 'desktop' ? '100%' : previewDevice === 'tablet' ? '768px' : '390px',
              }}
            >
              {draftPage.sections
                .filter((s) => s.visible)
                .map((sec, idx) => (
                  <SectionRenderer key={sec.id} section={sec} locale={previewLocale} index={idx} />
                ))}
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={Boolean(mediaPickerTarget)}
        media={data.media}
        onClose={() => setMediaPickerTarget(null)}
        onSelect={(url) => {
          if (!draftPage || !mediaPickerTarget) return;
          if (mediaPickerTarget.type === 'pageBanner') {
            setDraftPage({ ...draftPage, bannerImageUrl: url });
          } else {
            setDraftPage({
              ...draftPage,
              sections: draftPage.sections.map((s) =>
                s.id === mediaPickerTarget.sectionId ? { ...s, imageUrl: url } : s
              ),
            });
          }
        }}
      />
    </div>
  );
}
