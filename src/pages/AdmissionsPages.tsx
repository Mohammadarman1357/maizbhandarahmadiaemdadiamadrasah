import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import { ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { PageBanner } from '../components/PageBanner';
import { useAppContext } from '../context/AppContext';
import { dictionary, formatLocalizedDate } from '../i18n/dictionary';
import { getLocalizedText } from '../i18n/localize';
import { apiRequest } from '../lib/api';
import type { BilingualText, Locale } from '../types';

export function AdmissionsOverviewPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const [trackingId, setTrackingId] = useState('');
  const [trackingResult, setTrackingResult] = useState<{
    trackingId: string;
    applicantName: string;
    applicantNameBn?: string;
    programTitle: BilingualText;
    status: keyof typeof t.admissions.statusLabels;
    reviewNotes: string;
    submittedAt: string;
  } | null>(null);
  const [trackingError, setTrackingError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingId.trim()) return;
    setChecking(true);
    setTrackingError('');
    setTrackingResult(null);
    try {
      const res = await apiRequest<typeof trackingResult>(
        `/api/public/admissions/track/${encodeURIComponent(trackingId.trim())}`
      );
      setTrackingResult(res);
    } catch (err) {
      setTrackingError(err instanceof Error ? err.message : 'Not found');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={getLocalizedText(publicData?.settings?.location, locale, t.nav.admissions)}
        title={t.admissions.title}
        subtitle={t.admissions.subtitle}
        breadcrumbs={[{ label: t.nav.admissions }]}
      />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link
              to={`/${locale}/admissions/rules`}
              className="group interactive-card p-6 border border-[var(--theme-border)] bg-[var(--theme-surface)] hover:border-[var(--theme-primary)] card-radius flex items-center justify-between gap-3"
            >
              <div>
                <h2 className="font-semibold text-base text-[var(--theme-primary)]">{t.nav.admissionsInfo}</h2>
                <p className="text-xs text-[var(--theme-muted)] mt-1">
                  {locale === 'bn' ? 'পুনঃ ভর্তি, নতুন ভর্তি ও ১০০ নম্বরের ভর্তি পরীক্ষা' : 'Re-admission, new admission & 100-mark test'}
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[var(--theme-primary)] group-hover:translate-x-0.5 transition-transform shrink-0" />
            </Link>

            <Link
              to={`/${locale}/admissions/apply`}
              className="group interactive-card p-6 border border-[var(--theme-primary)] bg-[var(--theme-primary)] text-white card-radius flex items-center justify-between gap-3"
            >
              <div>
                <h2 className="font-semibold text-base">{t.nav.admissionsApply}</h2>
                <p className="text-xs text-white/80 mt-1">
                  {locale === 'bn' ? 'সরাসরি অনলাইন আবেদন ও ট্র্যাকিং আইডি সংগ্রহ' : 'Submit application & receive tracking ID'}
                </p>
              </div>
              <ArrowRight className="w-5 h-5 text-[var(--theme-accent)] group-hover:translate-x-0.5 transition-transform shrink-0" />
            </Link>
          </div>
        </div>

        {/* Status Tracker */}
        <div className="lg:col-span-5">
          <div className="p-6 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius space-y-4">
            <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">{t.admissions.trackTitle}</h2>
            <form onSubmit={handleTrack} className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--theme-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  placeholder={t.admissions.trackPlaceholder}
                  className="w-full pl-9 pr-3 py-2.5 border border-[var(--theme-border)] bg-[var(--theme-canvas)] text-sm btn-radius tabular-nums-mono"
                />
              </div>
              <button
                type="submit"
                disabled={checking}
                className="w-full py-2.5 bg-[var(--theme-primary)] text-white text-sm font-semibold btn-radius hover:bg-[var(--theme-primary-dark)] cursor-pointer transition-colors"
              >
                {checking ? t.common.loading : t.admissions.trackBtn}
              </button>
            </form>
            {trackingError && <p className="text-xs text-[var(--theme-highlight)] font-medium">{trackingError}</p>}
            {trackingResult && (
              <div className="p-4 border border-[var(--theme-border)] bg-[var(--theme-canvas)] space-y-2.5 text-xs card-radius">
                <div className="flex items-center justify-between">
                  <span className="tabular-nums-mono font-bold text-[var(--theme-primary)]">{trackingResult.trackingId}</span>
                  <span className="text-[11px] uppercase tracking-wider text-[var(--theme-secondary)] font-semibold">
                    {t.admissions.statusLabels[trackingResult.status]}
                  </span>
                </div>
                <p className="font-semibold text-sm">
                  {locale === 'bn' && trackingResult.applicantNameBn ? trackingResult.applicantNameBn : trackingResult.applicantName}
                </p>
                <p className="text-[var(--theme-muted)]">
                  {getLocalizedText(trackingResult.programTitle, locale, t.admissions.title)}
                </p>
                <p className="text-[var(--theme-muted)]">{formatLocalizedDate(trackingResult.submittedAt, locale)}</p>
                {trackingResult.reviewNotes && <p className="pt-1 border-t border-[var(--theme-border)]">{trackingResult.reviewNotes}</p>}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdmissionRulesPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const admProfile = publicData?.profilesByKey?.admission_rules;
  const examProfile = publicData?.profilesByKey?.exam_rules;
  const aData = admProfile ? ((locale === 'bn' ? admProfile.dataBn : admProfile.dataEn) as Record<string, unknown>) : {};
  const eData = examProfile ? ((locale === 'bn' ? examProfile.dataBn : examProfile.dataEn) as Record<string, unknown>) : {};

  const readmissionItems = (aData.readmissionItems as string[]) || [];
  const newAdmItems = (aData.newAdmissionItems as string[]) || [];
  const testItems = (aData.admissionTestItems as string[]) || [];
  const qualityItems = (eData.qualityMethodItems as string[]) || [];
  const bottomQuote = String(aData.bottomQuote || '');

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.admissions}
        title={getLocalizedText(admProfile?.title, locale, t.nav.admissionsInfo)}
        subtitle={getLocalizedText(admProfile?.subtitle, locale)}
        breadcrumbs={[
          { label: t.nav.admissions, to: `/${locale}/admissions` },
          { label: t.nav.admissionsInfo },
        ]}
      />
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-12 lg:py-16 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="p-6 border border-[var(--theme-border)] bg-[var(--theme-canvas)] card-radius space-y-3">
            <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">
              {String(aData.readmissionTitle || '')}
            </h2>
            <ul className="space-y-2 text-sm sm:text-base leading-relaxed">
              {readmissionItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="p-6 border border-[var(--theme-border)] bg-[var(--theme-canvas)] card-radius space-y-3">
            <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">
              {String(aData.newAdmissionTitle || '')}
            </h2>
            <ul className="space-y-2 text-sm sm:text-base leading-relaxed">
              {newAdmItems.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </section>
        </div>

        <section className="p-6 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius space-y-3">
          <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">{String(aData.admissionTestTitle || '')}</h2>
          <ul className="space-y-2 text-sm sm:text-base leading-relaxed">
            {testItems.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="p-6 border border-[var(--theme-border)] bg-[var(--theme-canvas)] card-radius space-y-3">
          <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">{String(eData.examRulesTitle || '')}</h2>
          <p className="text-sm sm:text-base leading-relaxed">{String(eData.examRulesText || '')}</p>
          <h3 className="font-semibold text-base pt-2">{String(eData.qualityMethodTitle || '')}</h3>
          <ul className="space-y-1.5 text-sm sm:text-base">
            {qualityItems.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </section>

        {bottomQuote && (
          <blockquote className="p-5 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-center text-sm sm:text-base font-medium italic card-radius">
            {bottomQuote}
          </blockquote>
        )}
      </div>
    </div>
  );
}

export function AdmissionsApplyPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const programs = publicData?.programs || [];

  const [form, setForm] = useState({
    applicantName: '',
    applicantNameBn: '',
    dateOfBirth: '',
    gender: 'male' as 'male' | 'female',
    programId: programs[0]?.id || 'prog-ebtedayee',
    previousSchool: '',
    guardianName: '',
    guardianRelation: locale === 'bn' ? 'পিতা' : 'Father',
    guardianPhone: '',
    guardianEmail: '',
    address: '',
    statement: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedTracking, setSubmittedTracking] = useState<string | null>(null);

  const requiredChecks = [
    Boolean(form.applicantName.trim()),
    Boolean(form.dateOfBirth),
    Boolean(form.guardianName.trim()),
    Boolean(form.guardianPhone.trim()),
    Boolean(form.address.trim()),
  ];
  const completedCount = requiredChecks.filter(Boolean).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiRequest<{ trackingId: string }>('/api/public/admissions', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSubmittedTracking(res.trackingId);
      void Swal.fire({
        icon: 'success',
        title: locale === 'bn' ? 'আবেদন গৃহীত হয়েছে' : 'Application Submitted',
        text: `${locale === 'bn' ? 'আপনার ট্র্যাকিং আইডি' : 'Your Tracking ID'}: ${res.trackingId}`,
        confirmButtonColor: '#174C3C',
      });
    } catch (err) {
      void Swal.fire({
        icon: 'error',
        title: locale === 'bn' ? 'ত্রুটি' : 'Error',
        text: err instanceof Error ? err.message : 'Unable to submit application.',
        confirmButtonColor: '#174C3C',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageBanner
        locale={locale}
        kicker={t.nav.admissions}
        title={t.admissions.applyTitle}
        subtitle={t.admissions.subtitle}
        breadcrumbs={[
          { label: t.nav.admissions, to: `/${locale}/admissions` },
          { label: t.nav.admissionsApply },
        ]}
      />
      <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
        {submittedTracking ? (
          <div className="p-8 border border-[var(--theme-primary)] bg-[var(--theme-surface)] card-radius text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[var(--theme-primary)] mx-auto" />
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold">
              {locale === 'bn' ? 'ভর্তি আবেদন সফলভাবে জমা হয়েছে' : 'Admission Application Submitted'}
            </h2>
            <p className="text-sm text-[var(--theme-muted)]">
              {locale === 'bn' ? 'ভর্তি অফিস যোগাযোগের জন্য ট্র্যাকিং আইডিটি সংরক্ষণ করুন:' : 'Save this tracking ID to monitor application status:'}
            </p>
            <p className="tabular-nums-mono text-2xl font-bold text-[var(--theme-primary)]">{submittedTracking}</p>
            <Link
              to={`/${locale}/admissions`}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--theme-primary)] text-white text-sm font-semibold btn-radius"
            >
              <span>{t.admissions.trackTitle}</span>
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-8 border border-[var(--theme-border)] bg-[var(--theme-canvas)] card-radius space-y-7"
          >
            {/* Progress Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--theme-border)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--theme-secondary)]">
                {locale === 'bn' ? 'ভর্তি ফরম পূরণ অগ্রগতি' : 'Application Readiness'}
              </span>
              <span className="tabular-nums-mono text-xs font-semibold text-[var(--theme-primary)]">
                {completedCount} / {requiredChecks.length} {locale === 'bn' ? 'আবশ্যক তথ্য' : 'required fields'}
              </span>
            </div>

            {/* Section 1: Applicant Info */}
            <div className="space-y-4">
              <h2 className="font-semibold text-sm uppercase tracking-wider text-[var(--theme-primary)]">
                {locale === 'bn' ? '০১ · শিক্ষার্থীর তথ্য' : '01 · Applicant Details'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.applicantName} *</label>
                  <input
                    required
                    value={form.applicantName}
                    onChange={(e) => setForm({ ...form, applicantName: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.applicantNameBn}</label>
                  <input
                    value={form.applicantNameBn}
                    onChange={(e) => setForm({ ...form, applicantNameBn: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.dateOfBirth} *</label>
                  <input
                    type="date"
                    required
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.gender} *</label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value as 'male' | 'female' })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] text-sm btn-radius bg-[var(--theme-surface)]"
                  >
                    <option value="male">{t.admissions.male}</option>
                    <option value="female">{t.admissions.female}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Academic Program */}
            <div className="space-y-4 pt-4 border-t border-[var(--theme-border)]">
              <h2 className="font-semibold text-sm uppercase tracking-wider text-[var(--theme-primary)]">
                {locale === 'bn' ? '০২ · বিভাগ ও পূর্ববর্তী শিক্ষা' : '02 · Academic Program & Background'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.program} *</label>
                  <select
                    value={form.programId}
                    onChange={(e) => setForm({ ...form, programId: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] text-sm btn-radius bg-[var(--theme-surface)]"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {getLocalizedText(p.title, locale, t.admissions.title)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.previousSchool}</label>
                  <input
                    value={form.previousSchool}
                    onChange={(e) => setForm({ ...form, previousSchool: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: Guardian Contact & Address */}
            <div className="space-y-4 pt-4 border-t border-[var(--theme-border)]">
              <h2 className="font-semibold text-sm uppercase tracking-wider text-[var(--theme-primary)]">
                {locale === 'bn' ? '০৩ · অভিভাবক ও ঠিকানা' : '03 · Guardian Information & Address'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.guardianName} *</label>
                  <input
                    required
                    value={form.guardianName}
                    onChange={(e) => setForm({ ...form, guardianName: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.guardianRelation} *</label>
                  <input
                    required
                    value={form.guardianRelation}
                    onChange={(e) => setForm({ ...form, guardianRelation: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.guardianPhone} *</label>
                  <input
                    required
                    type="tel"
                    placeholder="01XXXXXXXXX"
                    value={form.guardianPhone}
                    onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius tabular-nums-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t.admissions.guardianEmail}</label>
                  <input
                    type="email"
                    value={form.guardianEmail}
                    onChange={(e) => setForm({ ...form, guardianEmail: e.target.value })}
                    className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">{t.admissions.address} *</label>
                <input
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">{t.admissions.statement}</label>
                <textarea
                  rows={3}
                  value={form.statement}
                  onChange={(e) => setForm({ ...form, statement: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-[var(--theme-primary)] text-white text-sm font-semibold btn-radius hover:bg-[var(--theme-primary-dark)] cursor-pointer transition-colors"
            >
              {submitting ? t.admissions.submitting : t.admissions.submitApp}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
