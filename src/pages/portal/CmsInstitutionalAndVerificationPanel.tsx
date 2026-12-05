import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { MediaPickerModal } from './CmsIdentityThemeNavPanel';
import type {
  AdminWorkspaceData,
  DocumentRecord,
  InstitutionalProfileModule,
  ManagementMember,
  PublishStatus,
  TeacherRecord,
} from './PortalTypes';
import { hasPerm } from './PortalTypes';

export function CmsInstitutionalAndVerificationPanel({
  data,
  onRefresh,
  initialSubTab,
}: {
  data: AdminWorkspaceData;
  onRefresh: () => void;
  initialSubTab?: 'profiles' | 'boards' | 'publications' | 'verification';
}) {
  const { user, refreshPublicData } = useAppContext();
  const canInst = hasPerm(user, 'cms:institutional');
  const canVerify = hasPerm(user, 'cms:verification');
  const canPublish = hasPerm(user, 'cms:publish');

  const [subTab, setSubTab] = useState<'profiles' | 'boards' | 'publications' | 'verification'>(
    initialSubTab || (canInst ? 'profiles' : 'verification')
  );

  // Institutional Profile Module Editor
  const [selectedKey, setSelectedKey] = useState<string>(
    data.institutionalProfiles[0]?.key || 'founder_message'
  );
  const [editingProfile, setEditingProfile] = useState<InstitutionalProfileModule | null>(
    () => data.institutionalProfiles[0] || null
  );
  const [dataBnJson, setDataBnJson] = useState('');
  const [dataEnJson, setDataEnJson] = useState('');
  const [rawMode, setRawMode] = useState(false);

  // Management Boards & Teachers
  const [boardSub, setBoardSub] = useState<'central_board' | 'managing_committee' | 'teachers'>('central_board');
  const [newMember, setNewMember] = useState({
    boardType: 'central_board' as 'central_board' | 'managing_committee',
    serialBn: '',
    serialEn: '',
    nameBn: '',
    nameEn: '',
    designationBn: '',
    designationEn: '',
    phoneBn: '—',
    phoneEn: '—',
  });
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [memberDraft, setMemberDraft] = useState<ManagementMember | null>(null);

  const [newTeacher, setNewTeacher] = useState({
    serialBn: '',
    serialEn: '',
    nameBn: '',
    nameEn: '',
    designationBn: '',
    designationEn: '',
    qualificationsBn: '',
    qualificationsEn: '',
    phoneBn: '',
    phoneEn: '',
    email: '',
  });
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [teacherDraft, setTeacherDraft] = useState<TeacherRecord | null>(null);

  // Publications: Notices, News, Events, Gallery, Documents
  const [pubType, setPubType] = useState<'notices' | 'news' | 'events' | 'documents' | 'gallery'>('notices');
  const [noticeForm, setNoticeForm] = useState({
    titleBn: '',
    titleEn: '',
    bodyBn: '',
    bodyEn: '',
    category: 'general' as 'general' | 'academic' | 'exam' | 'admission' | 'urgent',
    isPinned: true,
    isImportantHighlight: false,
  });
  const [newsForm, setNewsForm] = useState({
    titleBn: '',
    titleEn: '',
    summaryBn: '',
    summaryEn: '',
    imageUrl: '',
  });
  const [eventForm, setEventForm] = useState({
    titleBn: '',
    titleEn: '',
    summaryBn: '',
    summaryEn: '',
    eventDate: new Date().toISOString().slice(0, 10),
    eventTime: '10:00 AM',
    imageUrl: '',
  });
  const [docForm, setDocForm] = useState({
    titleBn: '',
    titleEn: '',
    descBn: '',
    descEn: '',
    category: 'academic' as DocumentRecord['category'],
    fileUrl: '',
    fileName: 'madrasah-document.pdf',
  });
  const [galForm, setGalForm] = useState({
    titleBn: '',
    titleEn: '',
    category: 'campus' as 'campus' | 'academics' | 'prayer' | 'events',
    imageUrl: '',
  });

  // Verification Notes
  const [resNotes, setResNotes] = useState<Record<string, string>>({});

  // Media Picker
  const [pickerTarget, setPickerTarget] = useState<
    null | 'profilePortrait' | 'newsImage' | 'eventImage' | 'docFile' | 'galleryImage'
  >(null);

  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    const found =
      data.institutionalProfiles.find((p) => p.key === selectedKey) ||
      data.institutionalProfiles[0];
    if (found) {
      setSelectedKey(found.key);
      const clone = JSON.parse(JSON.stringify(found)) as InstitutionalProfileModule;
      setEditingProfile(clone);
      setDataBnJson(JSON.stringify(clone.dataBn || {}, null, 2));
      setDataEnJson(JSON.stringify(clone.dataEn || {}, null, 2));
    }
  }, [data.institutionalProfiles, selectedKey]);

  const saveInstitutionalModule = async () => {
    if (!editingProfile) return;
    let dataBn = editingProfile.dataBn;
    let dataEn = editingProfile.dataEn;
    if (rawMode) {
      try {
        dataBn = JSON.parse(dataBnJson || '{}') as Record<string, unknown>;
        dataEn = JSON.parse(dataEnJson || '{}') as Record<string, unknown>;
      } catch {
        await Swal.fire({
          icon: 'error',
          title: 'Invalid JSON',
          text: 'Please check Bangla or English JSON syntax.',
          confirmButtonColor: '#174C3C',
        });
        return;
      }
    }
    try {
      await apiRequest(`/api/admin/institutional/${editingProfile.key}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editingProfile.title,
          subtitle: editingProfile.subtitle,
          portraitUrl: editingProfile.portraitUrl,
          status: editingProfile.status,
          verificationStatus: editingProfile.verificationStatus,
          dataBn,
          dataEn,
        }),
      });
      await refreshPublicData();
      onRefresh();
      await Swal.fire({ icon: 'success', title: 'Institutional Content Updated', confirmButtonColor: '#174C3C' });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'Save Failed',
        text: err instanceof Error ? err.message : 'Failed',
        confirmButtonColor: '#174C3C',
      });
    }
  };

  const renderFieldMap = (lang: 'bn' | 'en') => {
    if (!editingProfile) return null;
    const obj = lang === 'bn' ? editingProfile.dataBn : editingProfile.dataEn;
    const setObj = (nextObj: Record<string, unknown>) => {
      if (lang === 'bn') {
        setEditingProfile({ ...editingProfile, dataBn: nextObj });
        setDataBnJson(JSON.stringify(nextObj, null, 2));
      } else {
        setEditingProfile({ ...editingProfile, dataEn: nextObj });
        setDataEnJson(JSON.stringify(nextObj, null, 2));
      }
    };

    const entries = Object.entries(obj || {});
    return (
      <div className="space-y-3">
        {entries.map(([key, val]) => {
          if (typeof val === 'string') {
            return (
              <div key={key}>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-muted)] mb-1">
                  {key}
                </label>
                {val.length > 90 ? (
                  <textarea
                    rows={3}
                    value={val}
                    onChange={(e) => setObj({ ...obj, [key]: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  />
                ) : (
                  <input
                    value={val}
                    onChange={(e) => setObj({ ...obj, [key]: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  />
                )}
              </div>
            );
          }
          if (Array.isArray(val) && val.every((item) => typeof item === 'string')) {
            return (
              <div key={key}>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-muted)] mb-1">
                  {key} (One item per line)
                </label>
                <textarea
                  rows={Math.min(10, Math.max(4, val.length + 1))}
                  value={(val as string[]).join('\n')}
                  onChange={(e) =>
                    setObj({
                      ...obj,
                      [key]: e.target.value.split('\n'),
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                />
              </div>
            );
          }
          return (
            <div key={key}>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--theme-muted)] mb-1">
                {key} (Structured JSON)
              </label>
              <textarea
                rows={5}
                defaultValue={JSON.stringify(val, null, 2)}
                onBlur={(e) => {
                  try {
                    const parsed = JSON.parse(e.target.value);
                    setObj({ ...obj, [key]: parsed });
                  } catch {
                    // keep valid state until valid JSON
                  }
                }}
                className="w-full px-3 py-2 text-xs font-mono border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius"
              />
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5 bg-[var(--theme-canvas)] p-1.5 border border-[var(--theme-border)] w-fit card-radius">
        {canInst && (
          <>
            <button
              type="button"
              onClick={() => setSubTab('profiles')}
              className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius ${
                subTab === 'profiles' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
              }`}
            >
              11-Page Institutional Profiles (BN/EN)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('boards')}
              className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius ${
                subTab === 'boards' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
              }`}
            >
              Management Boards & 17 Teachers
            </button>
            <button
              type="button"
              onClick={() => setSubTab('publications')}
              className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius ${
                subTab === 'publications' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
              }`}
            >
              Notices, News, Events, Gallery & Docs
            </button>
          </>
        )}
        {canVerify && (
          <button
            type="button"
            onClick={() => setSubTab('verification')}
            className={`px-3.5 py-2 text-xs font-semibold cursor-pointer btn-radius inline-flex items-center gap-1.5 ${
              subTab === 'verification' ? 'bg-[var(--theme-primary)] text-white' : 'hover:bg-[var(--theme-surface)]'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Verification Queue (
            {data.verificationItems.filter((v) => v.status === 'pending_verification').length} Pending)
          </button>
        )}
      </div>

      {/* SUB-TAB 1: INSTITUTIONAL PROFILES */}
      {subTab === 'profiles' && canInst && editingProfile && (
        <div className="space-y-5">
          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-4 flex flex-wrap items-center justify-between gap-3 card-radius">
            <div className="flex flex-wrap items-center gap-3">
              <FileText className="w-4 h-4 text-[var(--theme-primary)]" />
              <select
                value={editingProfile.key}
                onChange={(e) => setSelectedKey(e.target.value)}
                className="px-3 py-2 text-sm font-semibold border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                {data.institutionalProfiles.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.title.en} ({p.title.bn})
                  </option>
                ))}
              </select>
              <span
                className={`px-2.5 py-1 text-[11px] font-semibold btn-radius ${
                  editingProfile.verificationStatus === 'verified'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-amber-50 text-amber-900 border border-amber-300'
                }`}
              >
                {editingProfile.verificationStatus === 'verified' ? 'Verified' : 'Contains Pending Verification Item'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 border border-[var(--theme-border)] cursor-pointer btn-radius">
                <input
                  type="checkbox"
                  checked={rawMode}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setDataBnJson(JSON.stringify(editingProfile.dataBn, null, 2));
                      setDataEnJson(JSON.stringify(editingProfile.dataEn, null, 2));
                    }
                    setRawMode(e.target.checked);
                  }}
                />
                <span>Raw JSON Mode</span>
              </label>
              <button
                type="button"
                onClick={() => void saveInstitutionalModule()}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
              >
                <Save className="w-3.5 h-3.5" />
                Save Module
              </button>
            </div>
          </div>

          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 grid grid-cols-1 md:grid-cols-3 gap-4 card-radius">
            <div>
              <label className="block text-xs font-medium mb-1">Module Title (Bangla)</label>
              <input
                value={editingProfile.title.bn}
                onChange={(e) =>
                  setEditingProfile({ ...editingProfile, title: { ...editingProfile.title, bn: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Module Title (English)</label>
              <input
                value={editingProfile.title.en}
                onChange={(e) =>
                  setEditingProfile({ ...editingProfile, title: { ...editingProfile.title, en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Portrait / Illustration URL</label>
              <div className="flex gap-2">
                <input
                  value={editingProfile.portraitUrl || ''}
                  onChange={(e) => setEditingProfile({ ...editingProfile, portraitUrl: e.target.value })}
                  className="flex-1 px-2.5 py-2 text-xs border border-[var(--theme-border)] btn-radius"
                />
                <button
                  type="button"
                  onClick={() => setPickerTarget('profilePortrait')}
                  className="px-3 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Subtitle / Attribution (Bangla)</label>
              <input
                value={editingProfile.subtitle.bn}
                onChange={(e) =>
                  setEditingProfile({ ...editingProfile, subtitle: { ...editingProfile.subtitle, bn: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Subtitle / Attribution (English)</label>
              <input
                value={editingProfile.subtitle.en}
                onChange={(e) =>
                  setEditingProfile({ ...editingProfile, subtitle: { ...editingProfile.subtitle, en: e.target.value } })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Publish Status</label>
              <select
                disabled={!canPublish}
                value={editingProfile.status}
                onChange={(e) =>
                  setEditingProfile({ ...editingProfile, status: e.target.value as PublishStatus })
                }
                className="w-full px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="unpublished">Unpublished</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-4 card-radius">
              <h3 className="font-semibold text-sm text-[var(--theme-primary)] border-b border-[var(--theme-border)] pb-2">
                Bangla Content (বাংলা — Independent Editor)
              </h3>
              {rawMode ? (
                <textarea
                  rows={18}
                  value={dataBnJson}
                  onChange={(e) => setDataBnJson(e.target.value)}
                  className="w-full p-3 text-xs font-mono border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius"
                />
              ) : (
                renderFieldMap('bn')
              )}
            </div>
            <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-4 card-radius">
              <h3 className="font-semibold text-sm text-[var(--theme-primary)] border-b border-[var(--theme-border)] pb-2">
                English Content (Independent Editor)
              </h3>
              {rawMode ? (
                <textarea
                  rows={18}
                  value={dataEnJson}
                  onChange={(e) => setDataEnJson(e.target.value)}
                  className="w-full p-3 text-xs font-mono border border-[var(--theme-border)] bg-[var(--theme-surface)] btn-radius"
                />
              ) : (
                renderFieldMap('en')
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: MANAGEMENT BOARDS & TEACHERS DIRECTORY */}
      {subTab === 'boards' && canInst && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['central_board', `Central Management Board (${data.managementMembers.filter((m) => m.boardType === 'central_board').length})`],
                ['managing_committee', `Managing Committee (${data.managementMembers.filter((m) => m.boardType === 'managing_committee').length})`],
                ['teachers', `Faculty Directory (${data.teachers.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setBoardSub(k)}
                className={`px-3.5 py-2 text-xs font-semibold border cursor-pointer btn-radius ${
                  boardSub === k
                    ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                    : 'bg-[var(--theme-canvas)] border-[var(--theme-border)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {boardSub !== 'teachers' ? (
            <div className="space-y-5">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                <h3 className="font-semibold text-sm">
                  Add Member to {boardSub === 'central_board' ? 'Central Management Board' : 'Managing Committee'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input placeholder="Serial (BN)" value={newMember.serialBn} onChange={(e) => setNewMember({ ...newMember, serialBn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Serial (EN)" value={newMember.serialEn} onChange={(e) => setNewMember({ ...newMember, serialEn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Name (Bangla)" value={newMember.nameBn} onChange={(e) => setNewMember({ ...newMember, nameBn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Name (English)" value={newMember.nameEn} onChange={(e) => setNewMember({ ...newMember, nameEn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Designation (Bangla)" value={newMember.designationBn} onChange={(e) => setNewMember({ ...newMember, designationBn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Designation (English)" value={newMember.designationEn} onChange={(e) => setNewMember({ ...newMember, designationEn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Phone (Bangla)" value={newMember.phoneBn} onChange={(e) => setNewMember({ ...newMember, phoneBn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Phone (English)" value={newMember.phoneEn} onChange={(e) => setNewMember({ ...newMember, phoneEn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!newMember.nameEn && !newMember.nameBn) return;
                    await apiRequest('/api/admin/management-members', {
                      method: 'POST',
                      body: JSON.stringify({
                        boardType: boardSub,
                        serial: { bn: newMember.serialBn || '১', en: newMember.serialEn || '01' },
                        name: { bn: newMember.nameBn || newMember.nameEn, en: newMember.nameEn || newMember.nameBn },
                        designation: { bn: newMember.designationBn, en: newMember.designationEn },
                        phone: { bn: newMember.phoneBn, en: newMember.phoneEn },
                      }),
                    });
                    setNewMember({
                      boardType: boardSub,
                      serialBn: '',
                      serialEn: '',
                      nameBn: '',
                      nameEn: '',
                      designationBn: '',
                      designationEn: '',
                      phoneBn: '—',
                      phoneEn: '—',
                    });
                    await refreshPublicData();
                    onRefresh();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Board Member
                </button>
              </div>

              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                {data.managementMembers
                  .filter((m) => m.boardType === boardSub)
                  .map((m) => (
                    <div key={m.id} className="p-4 space-y-2">
                      {editingMemberId === m.id && memberDraft ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input value={memberDraft.name.bn} onChange={(e) => setMemberDraft({ ...memberDraft, name: { ...memberDraft.name, bn: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                          <input value={memberDraft.name.en} onChange={(e) => setMemberDraft({ ...memberDraft, name: { ...memberDraft.name, en: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                          <input value={memberDraft.phone.en} onChange={(e) => setMemberDraft({ ...memberDraft, phone: { ...memberDraft.phone, en: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                          <input value={memberDraft.designation.bn} onChange={(e) => setMemberDraft({ ...memberDraft, designation: { ...memberDraft.designation, bn: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                          <input value={memberDraft.designation.en} onChange={(e) => setMemberDraft({ ...memberDraft, designation: { ...memberDraft.designation, en: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                await apiRequest(`/api/admin/management-members/${m.id}`, {
                                  method: 'PUT',
                                  body: JSON.stringify(memberDraft),
                                });
                                setEditingMemberId(null);
                                await refreshPublicData();
                                onRefresh();
                              }}
                              className="px-3 py-1 bg-[var(--theme-primary)] text-white text-xs cursor-pointer btn-radius"
                            >
                              Save
                            </button>
                            <button type="button" onClick={() => setEditingMemberId(null)} className="px-3 py-1 border border-[var(--theme-border)] text-xs cursor-pointer btn-radius">
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-semibold">
                              <span className="tabular-nums-mono text-[var(--theme-primary)] mr-2">{m.serial.en}</span>
                              {m.name.bn} / {m.name.en}
                              {m.hasDiscrepancy && (
                                <span className="ml-2 px-1.5 py-0.5 text-[10px] bg-amber-100 text-amber-900 border border-amber-300 btn-radius">
                                  Verification Flagged
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[var(--theme-muted)]">
                              {m.designation.bn} · {m.designation.en} · {m.phone.en}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMemberId(m.id);
                                setMemberDraft(JSON.parse(JSON.stringify(m)) as ManagementMember);
                              }}
                              className="px-3 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await apiRequest(`/api/admin/management-members/${m.id}`, { method: 'DELETE' });
                                await refreshPublicData();
                                onRefresh();
                              }}
                              className="text-red-700 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                <h3 className="font-semibold text-sm">Add Faculty / Teacher (Bilingual)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input placeholder="Name (Bangla)" value={newTeacher.nameBn} onChange={(e) => setNewTeacher({ ...newTeacher, nameBn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Name (English)" value={newTeacher.nameEn} onChange={(e) => setNewTeacher({ ...newTeacher, nameEn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Email" value={newTeacher.email} onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Designation (Bangla)" value={newTeacher.designationBn} onChange={(e) => setNewTeacher({ ...newTeacher, designationBn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Designation (English)" value={newTeacher.designationEn} onChange={(e) => setNewTeacher({ ...newTeacher, designationEn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Phone (EN)" value={newTeacher.phoneEn} onChange={(e) => setNewTeacher({ ...newTeacher, phoneEn: e.target.value, phoneBn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Qualifications (BN)" value={newTeacher.qualificationsBn} onChange={(e) => setNewTeacher({ ...newTeacher, qualificationsBn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Qualifications (EN)" value={newTeacher.qualificationsEn} onChange={(e) => setNewTeacher({ ...newTeacher, qualificationsEn: e.target.value })} className="px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!newTeacher.nameEn && !newTeacher.nameBn) return;
                    await apiRequest('/api/admin/teachers', {
                      method: 'POST',
                      body: JSON.stringify({
                        name: { bn: newTeacher.nameBn || newTeacher.nameEn, en: newTeacher.nameEn || newTeacher.nameBn },
                        designation: { bn: newTeacher.designationBn, en: newTeacher.designationEn },
                        qualifications: { bn: newTeacher.qualificationsBn, en: newTeacher.qualificationsEn },
                        phone: { bn: newTeacher.phoneBn || '—', en: newTeacher.phoneEn || '—' },
                        email: newTeacher.email,
                      }),
                    });
                    setNewTeacher({ serialBn: '', serialEn: '', nameBn: '', nameEn: '', designationBn: '', designationEn: '', qualificationsBn: '', qualificationsEn: '', phoneBn: '', phoneEn: '', email: '' });
                    await refreshPublicData();
                    onRefresh();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Teacher
                </button>
              </div>

              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                {data.teachers.map((t) => (
                  <div key={t.id} className="p-4 space-y-2">
                    {editingTeacherId === t.id && teacherDraft ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input value={teacherDraft.name.bn} onChange={(e) => setTeacherDraft({ ...teacherDraft, name: { ...teacherDraft.name, bn: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                        <input value={teacherDraft.name.en} onChange={(e) => setTeacherDraft({ ...teacherDraft, name: { ...teacherDraft.name, en: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                        <input value={teacherDraft.phone.en} onChange={(e) => setTeacherDraft({ ...teacherDraft, phone: { ...teacherDraft.phone, en: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                        <input value={teacherDraft.designation.bn} onChange={(e) => setTeacherDraft({ ...teacherDraft, designation: { ...teacherDraft.designation, bn: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                        <input value={teacherDraft.designation.en} onChange={(e) => setTeacherDraft({ ...teacherDraft, designation: { ...teacherDraft.designation, en: e.target.value } })} className="px-2.5 py-1.5 text-xs border border-[var(--theme-border)]" />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/admin/teachers/${t.id}`, {
                                method: 'PUT',
                                body: JSON.stringify(teacherDraft),
                              });
                              setEditingTeacherId(null);
                              await refreshPublicData();
                              onRefresh();
                            }}
                            className="px-3 py-1 bg-[var(--theme-primary)] text-white text-xs cursor-pointer btn-radius"
                          >
                            Save
                          </button>
                          <button type="button" onClick={() => setEditingTeacherId(null)} className="px-3 py-1 border border-[var(--theme-border)] text-xs cursor-pointer btn-radius">
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold">
                            <span className="tabular-nums-mono text-[var(--theme-primary)] mr-2">{t.serial.en}</span>
                            {t.name.bn} / {t.name.en}
                            {t.hasDiscrepancy && (
                              <span className="ml-2 px-1.5 py-0.5 text-[10px] bg-amber-100 text-amber-900 border border-amber-300 btn-radius">
                                Verification Flagged
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[var(--theme-muted)]">
                            {t.designation.en} · {t.qualifications.en} · {t.phone.en}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTeacherId(t.id);
                              setTeacherDraft(JSON.parse(JSON.stringify(t)) as TeacherRecord);
                            }}
                            className="px-3 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/admin/teachers/${t.id}`, { method: 'DELETE' });
                              await refreshPublicData();
                              onRefresh();
                            }}
                            className="text-red-700 p-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 3: NOTICES, NEWS, EVENTS, DOCUMENTS, GALLERY */}
      {subTab === 'publications' && canInst && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {(['notices', 'news', 'events', 'documents', 'gallery'] as const).map((pt) => (
              <button
                key={pt}
                type="button"
                onClick={() => setPubType(pt)}
                className={`px-3.5 py-1.5 text-xs capitalize font-semibold border cursor-pointer btn-radius ${
                  pubType === pt
                    ? 'bg-[var(--theme-primary)] text-white border-[var(--theme-primary)]'
                    : 'bg-[var(--theme-canvas)] border-[var(--theme-border)]'
                }`}
              >
                {pt}
              </button>
            ))}
          </div>

          {pubType === 'notices' && (
            <div className="space-y-5">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                <h3 className="font-semibold text-sm">Publish Institutional Notice</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input placeholder="Title (Bangla)" value={noticeForm.titleBn} onChange={(e) => setNoticeForm({ ...noticeForm, titleBn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Title (English)" value={noticeForm.titleEn} onChange={(e) => setNoticeForm({ ...noticeForm, titleEn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <textarea rows={2} placeholder="Body (Bangla)" value={noticeForm.bodyBn} onChange={(e) => setNoticeForm({ ...noticeForm, bodyBn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <textarea rows={2} placeholder="Body (English)" value={noticeForm.bodyEn} onChange={(e) => setNoticeForm({ ...noticeForm, bodyEn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <select value={noticeForm.category} onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value as typeof noticeForm.category })} className="px-3 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
                    <option value="general">General</option>
                    <option value="academic">Academic</option>
                    <option value="exam">Exam</option>
                    <option value="admission">Admission</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input type="checkbox" checked={noticeForm.isPinned} onChange={(e) => setNoticeForm({ ...noticeForm, isPinned: e.target.checked })} />
                    Pin to top
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input type="checkbox" checked={noticeForm.isImportantHighlight} onChange={(e) => setNoticeForm({ ...noticeForm, isImportantHighlight: e.target.checked })} />
                    Highlight Warm Terracotta Accent
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!noticeForm.titleEn && !noticeForm.titleBn) return;
                      await apiRequest('/api/admin/notices', {
                        method: 'POST',
                        body: JSON.stringify({
                          title: { bn: noticeForm.titleBn || noticeForm.titleEn, en: noticeForm.titleEn || noticeForm.titleBn },
                          body: { bn: noticeForm.bodyBn || noticeForm.titleBn, en: noticeForm.bodyEn || noticeForm.titleEn },
                          category: noticeForm.category,
                          isPinned: noticeForm.isPinned,
                          isImportantHighlight: noticeForm.isImportantHighlight,
                          status: canPublish ? 'published' : 'draft',
                        }),
                      });
                      setNoticeForm({ titleBn: '', titleEn: '', bodyBn: '', bodyEn: '', category: 'general', isPinned: true, isImportantHighlight: false });
                      await refreshPublicData();
                      onRefresh();
                    }}
                    className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    Publish Notice
                  </button>
                </div>
              </div>
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                {data.notices.map((n) => (
                  <div key={n.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-[var(--theme-muted)]">{n.category.toUpperCase()} · {n.publishedAt} · {n.status}</div>
                      <div className="text-sm font-medium">{n.title.bn} / {n.title.en}</div>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={async () => {
                        const result = await Swal.fire({ title: 'Edit Notice Title', html: `<input id="notice-bn" class="swal2-input" value="${n.title.bn.replace(/"/g,'&quot;')}"><input id="notice-en" class="swal2-input" value="${n.title.en.replace(/"/g,'&quot;')}">`, showCancelButton: true, preConfirm: () => ({ title: { bn: (document.getElementById('notice-bn') as HTMLInputElement)?.value, en: (document.getElementById('notice-en') as HTMLInputElement)?.value } }) });
                        if (!result.isConfirmed) return;
                        await apiRequest(`/api/admin/notices/${n.id}`, { method: 'PUT', body: JSON.stringify(result.value) });
                        await refreshPublicData(); onRefresh();
                      }} className="px-2 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Edit</button>
                      <button type="button" onClick={async () => { await apiRequest(`/api/admin/notices/${n.id}`, { method: 'DELETE' }); await refreshPublicData(); onRefresh(); }} className="text-red-700 p-1.5 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pubType === 'news' && (
            <div className="space-y-5">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                <h3 className="font-semibold text-sm">Publish News Article</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input placeholder="Headline (Bangla)" value={newsForm.titleBn} onChange={(e) => setNewsForm({ ...newsForm, titleBn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Headline (English)" value={newsForm.titleEn} onChange={(e) => setNewsForm({ ...newsForm, titleEn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <textarea rows={2} placeholder="Summary (Bangla)" value={newsForm.summaryBn} onChange={(e) => setNewsForm({ ...newsForm, summaryBn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <textarea rows={2} placeholder="Summary (English)" value={newsForm.summaryEn} onChange={(e) => setNewsForm({ ...newsForm, summaryEn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <input value={newsForm.imageUrl} onChange={(e) => setNewsForm({ ...newsForm, imageUrl: e.target.value })} placeholder="Cover image URL" className="flex-1 px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <button type="button" onClick={() => setPickerTarget('newsImage')} className="px-3 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Pick Image</button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newsForm.titleEn && !newsForm.titleBn) return;
                      await apiRequest('/api/admin/news', {
                        method: 'POST',
                        body: JSON.stringify({
                          title: { bn: newsForm.titleBn || newsForm.titleEn, en: newsForm.titleEn || newsForm.titleBn },
                          summary: { bn: newsForm.summaryBn || newsForm.titleBn, en: newsForm.summaryEn || newsForm.titleEn },
                          body: { bn: newsForm.summaryBn || newsForm.titleBn, en: newsForm.summaryEn || newsForm.titleEn },
                          imageUrl: newsForm.imageUrl,
                          status: canPublish ? 'published' : 'draft',
                        }),
                      });
                      setNewsForm({ ...newsForm, titleBn: '', titleEn: '', summaryBn: '', summaryEn: '' });
                      await refreshPublicData();
                      onRefresh();
                    }}
                    className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    Publish Article
                  </button>
                </div>
              </div>
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                {data.news.map((n) => (
                  <div key={n.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-[var(--theme-muted)]">{n.publishedAt} · {n.status}</div>
                      <div className="text-sm font-medium">{n.title.bn} / {n.title.en}</div>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={async () => {
                        const result = await Swal.fire({ title: 'Edit News Title', html: `<input id="news-bn" class="swal2-input" value="${n.title.bn.replace(/"/g,'&quot;')}"><input id="news-en" class="swal2-input" value="${n.title.en.replace(/"/g,'&quot;')}">`, showCancelButton: true, preConfirm: () => ({ title: { bn: (document.getElementById('news-bn') as HTMLInputElement)?.value, en: (document.getElementById('news-en') as HTMLInputElement)?.value } }) });
                        if (!result.isConfirmed) return;
                        await apiRequest(`/api/admin/news/${n.id}`, { method: 'PUT', body: JSON.stringify(result.value) });
                        await refreshPublicData(); onRefresh();
                      }} className="px-2 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Edit</button>
                      <button type="button" onClick={async () => { await apiRequest(`/api/admin/news/${n.id}`, { method: 'DELETE' }); await refreshPublicData(); onRefresh(); }} className="text-red-700 p-1.5 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pubType === 'events' && (
            <div className="space-y-5">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                <h3 className="font-semibold text-sm">Add Campus Event</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input placeholder="Title (Bangla)" value={eventForm.titleBn} onChange={(e) => setEventForm({ ...eventForm, titleBn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Title (English)" value={eventForm.titleEn} onChange={(e) => setEventForm({ ...eventForm, titleEn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input type="date" value={eventForm.eventDate} onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <input value={eventForm.imageUrl} onChange={(e) => setEventForm({ ...eventForm, imageUrl: e.target.value })} className="flex-1 px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <button type="button" onClick={() => setPickerTarget('eventImage')} className="px-3 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Pick Image</button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!eventForm.titleEn && !eventForm.titleBn) return;
                      await apiRequest('/api/admin/events', {
                        method: 'POST',
                        body: JSON.stringify({
                          title: { bn: eventForm.titleBn || eventForm.titleEn, en: eventForm.titleEn || eventForm.titleBn },
                          summary: { bn: eventForm.summaryBn || eventForm.titleBn, en: eventForm.summaryEn || eventForm.titleEn },
                          body: { bn: eventForm.summaryBn || eventForm.titleBn, en: eventForm.summaryEn || eventForm.titleEn },
                          eventDate: eventForm.eventDate,
                          eventTime: eventForm.eventTime,
                          imageUrl: eventForm.imageUrl,
                        }),
                      });
                      setEventForm({ ...eventForm, titleBn: '', titleEn: '' });
                      await refreshPublicData();
                      onRefresh();
                    }}
                    className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    Create Event
                  </button>
                </div>
              </div>
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                {data.events.map((ev) => (
                  <div key={ev.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-[var(--theme-muted)]">{ev.eventDate} · {ev.eventStatus}</div>
                      <div className="text-sm font-medium">{ev.title.bn} / {ev.title.en}</div>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={async () => {
                        const result = await Swal.fire({ title: 'Edit Event Title', html: `<input id="event-bn" class="swal2-input" value="${ev.title.bn.replace(/"/g,'&quot;')}"><input id="event-en" class="swal2-input" value="${ev.title.en.replace(/"/g,'&quot;')}">`, showCancelButton: true, preConfirm: () => ({ title: { bn: (document.getElementById('event-bn') as HTMLInputElement)?.value, en: (document.getElementById('event-en') as HTMLInputElement)?.value } }) });
                        if (!result.isConfirmed) return;
                        await apiRequest(`/api/admin/events/${ev.id}`, { method: 'PUT', body: JSON.stringify(result.value) });
                        await refreshPublicData(); onRefresh();
                      }} className="px-2 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Edit</button>
                      <button type="button" onClick={async () => { await apiRequest(`/api/admin/events/${ev.id}`, { method: 'DELETE' }); await refreshPublicData(); onRefresh(); }} className="text-red-700 p-1.5 cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pubType === 'documents' && (
            <div className="space-y-5">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                <h3 className="font-semibold text-sm">Publish Downloadable Document / PDF</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input placeholder="Title (Bangla)" value={docForm.titleBn} onChange={(e) => setDocForm({ ...docForm, titleBn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Title (English)" value={docForm.titleEn} onChange={(e) => setDocForm({ ...docForm, titleEn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Description (Bangla)" value={docForm.descBn} onChange={(e) => setDocForm({ ...docForm, descBn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Description (English)" value={docForm.descEn} onChange={(e) => setDocForm({ ...docForm, descEn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <select value={docForm.category} onChange={(e) => setDocForm({ ...docForm, category: e.target.value as DocumentRecord['category'] })} className="px-3 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
                    <option value="admission">Admission</option>
                    <option value="academic">Academic</option>
                    <option value="exam">Exam</option>
                    <option value="policy">Policy</option>
                    <option value="notice">Notice</option>
                  </select>
                  <input placeholder="File URL (/api/files/... or blank for auto-export)" value={docForm.fileUrl} onChange={(e) => setDocForm({ ...docForm, fileUrl: e.target.value })} className="flex-1 px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <button type="button" onClick={() => setPickerTarget('docFile')} className="px-3 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Pick File</button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!docForm.titleEn && !docForm.titleBn) return;
                      await apiRequest('/api/admin/documents', {
                        method: 'POST',
                        body: JSON.stringify({
                          title: { bn: docForm.titleBn || docForm.titleEn, en: docForm.titleEn || docForm.titleBn },
                          description: { bn: docForm.descBn, en: docForm.descEn },
                          category: docForm.category,
                          fileUrl: docForm.fileUrl,
                          fileName: docForm.fileName,
                        }),
                      });
                      setDocForm({ ...docForm, titleBn: '', titleEn: '', descBn: '', descEn: '', fileUrl: '' });
                      await refreshPublicData();
                      onRefresh();
                    }}
                    className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    Add Document
                  </button>
                </div>
              </div>
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] divide-y divide-[var(--theme-border)] card-radius">
                {data.documents.map((doc) => (
                  <div key={doc.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs text-[var(--theme-muted)]">{doc.category} · Downloads: {doc.downloadCount}</div>
                      <div className="text-sm font-medium">{doc.title.bn} / {doc.title.en}</div>
                    </div>
                    <button type="button" onClick={async () => { await apiRequest(`/api/admin/documents/${doc.id}`, { method: 'DELETE' }); await refreshPublicData(); onRefresh(); }} className="text-red-700 p-1.5 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {pubType === 'gallery' && (
            <div className="space-y-5">
              <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 space-y-3 card-radius">
                <h3 className="font-semibold text-sm">Add Gallery Photo</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input placeholder="Title (Bangla)" value={galForm.titleBn} onChange={(e) => setGalForm({ ...galForm, titleBn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <input placeholder="Title (English)" value={galForm.titleEn} onChange={(e) => setGalForm({ ...galForm, titleEn: e.target.value })} className="px-3 py-2 text-sm border border-[var(--theme-border)] btn-radius" />
                  <select value={galForm.category} onChange={(e) => setGalForm({ ...galForm, category: e.target.value as typeof galForm.category })} className="px-3 py-2 text-sm border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius">
                    <option value="campus">Campus</option>
                    <option value="academics">Academics</option>
                    <option value="prayer">Prayer Hall</option>
                    <option value="events">Events</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input placeholder="Image URL" value={galForm.imageUrl} onChange={(e) => setGalForm({ ...galForm, imageUrl: e.target.value })} className="flex-1 px-3 py-2 text-xs border border-[var(--theme-border)] btn-radius" />
                  <button type="button" onClick={() => setPickerTarget('galleryImage')} className="px-3 py-2 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Pick Image</button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!galForm.imageUrl) return;
                      await apiRequest('/api/admin/gallery', {
                        method: 'POST',
                        body: JSON.stringify({
                          title: { bn: galForm.titleBn || galForm.titleEn, en: galForm.titleEn || galForm.titleBn },
                          caption: { bn: galForm.titleBn || galForm.titleEn, en: galForm.titleEn || galForm.titleBn },
                          category: galForm.category,
                          imageUrl: galForm.imageUrl,
                        }),
                      });
                      setGalForm({ titleBn: '', titleEn: '', category: 'campus', imageUrl: '' });
                      await refreshPublicData();
                      onRefresh();
                    }}
                    className="px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    Add Photo
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {data.gallery.map((g) => (
                  <div key={g.id} className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-2 space-y-2 card-radius">
                    {g.imageUrl ? (
                      <img src={g.imageUrl} alt={g.title.en} className="w-full h-28 object-cover" />
                    ) : (
                      <div className="w-full h-28 bg-[var(--theme-sage)]/50 border border-[var(--theme-border)] flex items-center justify-center text-[11px] text-[var(--theme-muted)]">
                        Awaiting Campus Photo
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs truncate">{g.title.en}</span>
                      <div className="flex gap-1">
                        <button type="button" onClick={async () => {
                          const result = await Swal.fire({
                            title: 'Edit Gallery Item',
                            html: `<input id="gallery-image" class="swal2-input" value="${g.imageUrl.replace(/"/g,'&quot;')}"><input id="gallery-order" type="number" class="swal2-input" value="${g.order}">`,
                            showCancelButton: true,
                            preConfirm: () => ({
                              imageUrl: (document.getElementById('gallery-image') as HTMLInputElement)?.value,
                              order: Number((document.getElementById('gallery-order') as HTMLInputElement)?.value || g.order),
                            }),
                          });
                          if (!result.isConfirmed) return;
                          await apiRequest(`/api/admin/gallery/${g.id}`, { method: 'PUT', body: JSON.stringify(result.value) });
                          await refreshPublicData(); onRefresh();
                        }} className="px-2 py-1 text-xs border border-[var(--theme-border)] cursor-pointer btn-radius">Edit</button>
                        <button type="button" onClick={async () => { await apiRequest(`/api/admin/gallery/${g.id}`, { method: 'DELETE' }); await refreshPublicData(); onRefresh(); }} className="text-red-700 p-1 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 4: VERIFICATION QUEUE */}
      {subTab === 'verification' && canVerify && (
        <div className="space-y-4">
          <div className="bg-[var(--theme-canvas)] border border-[var(--theme-border)] p-5 card-radius">
            <h2 className="font-semibold text-base">Source Document Verification & Discrepancy Queue</h2>
            <p className="text-xs text-[var(--theme-muted)] mt-1">
              All differences identified across the original 11 institutional booklet pages (titles, spelling, phones, marks math, and missing assets) are preserved here without silent alteration until resolved by an authorized administrator.
            </p>
          </div>
          {data.verificationItems.map((item) => (
            <div
              key={item.id}
              className={`border p-5 space-y-4 card-radius ${
                item.status === 'resolved'
                  ? 'border-emerald-200 bg-emerald-50/40'
                  : 'border-amber-300 bg-[var(--theme-canvas)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums-mono text-xs font-bold px-2 py-0.5 bg-[var(--theme-primary)]/12 text-[var(--theme-primary)] btn-radius">
                      {item.issueCode}
                    </span>
                    <span className="text-xs text-[var(--theme-muted)]">Source: {item.sourcePages}</span>
                  </div>
                  <h3 className="font-semibold text-base">{item.title.bn} — {item.title.en}</h3>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold btn-radius ${
                    item.status === 'resolved'
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {item.status === 'resolved' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                  {item.status === 'resolved' ? 'Resolved' : 'Pending Verification'}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[var(--theme-muted)] leading-relaxed">
                {item.description.en}
                <br />
                {item.description.bn}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {item.originalValues.map((ov, i) => (
                  <div key={i} className="p-3 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius text-xs space-y-1">
                    <div className="font-semibold text-[var(--theme-primary)]">{ov.label}</div>
                    {ov.valueBn && <div>BN: {ov.valueBn}</div>}
                    {ov.valueEn && <div>EN: {ov.valueEn}</div>}
                  </div>
                ))}
              </div>

              {item.status === 'resolved' ? (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--theme-border)] text-xs">
                  <div className="text-emerald-900">
                    Resolved by <strong>{item.resolvedBy}</strong>
                    {item.resolutionNote ? `: "${item.resolutionNote}"` : ''}
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/verification/${item.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({ status: 'pending_verification' }),
                      });
                      onRefresh();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] cursor-pointer btn-radius"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reopen
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--theme-border)]">
                  <input
                    placeholder="Optional verification note / decision..."
                    value={resNotes[item.id] ?? ''}
                    onChange={(e) => setResNotes({ ...resNotes, [item.id]: e.target.value })}
                    className="flex-1 min-w-[220px] px-3 py-2 text-xs border border-[var(--theme-border)] bg-[var(--theme-canvas)] btn-radius"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await apiRequest(`/api/admin/verification/${item.id}`, {
                        method: 'PUT',
                        body: JSON.stringify({
                          status: 'resolved',
                          resolutionNote: resNotes[item.id] || 'Verified by Super Admin',
                        }),
                      });
                      onRefresh();
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--theme-primary)] text-white text-xs font-semibold cursor-pointer btn-radius"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Verified & Resolved
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        media={data.media}
        onClose={() => setPickerTarget(null)}
        onSelect={(url) => {
          if (pickerTarget === 'profilePortrait' && editingProfile) {
            setEditingProfile({ ...editingProfile, portraitUrl: url });
          } else if (pickerTarget === 'newsImage') {
            setNewsForm({ ...newsForm, imageUrl: url });
          } else if (pickerTarget === 'eventImage') {
            setEventForm({ ...eventForm, imageUrl: url });
          } else if (pickerTarget === 'docFile') {
            setDocForm({ ...docForm, fileUrl: url });
          } else if (pickerTarget === 'galleryImage') {
            setGalForm({ ...galForm, imageUrl: url });
          }
        }}
      />
    </div>
  );
}
