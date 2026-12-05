import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { PageBanner } from '../components/PageBanner';
import { useAppContext } from '../context/AppContext';
import { dictionary } from '../i18n/dictionary';
import { apiRequest } from '../lib/api';
import type { Locale } from '../types';

export function ContactPage({ locale }: { locale: Locale }) {
  const { publicData } = useAppContext();
  const t = dictionary[locale];
  const settings = publicData?.settings;

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const phoneList = [settings?.phone, ...(settings?.secondaryPhones || [])].filter(Boolean) as string[];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm({ name: '', email: '', phone: '', subject: '', message: '' });
      void Swal.fire({
        icon: 'success',
        title: locale === 'bn' ? 'বার্তা প্রেরিত হয়েছে' : 'Message Sent',
        text:
          locale === 'bn'
            ? 'আপনার বার্তা প্রশাসনিক দপ্তরে সংরক্ষিত হয়েছে।'
            : 'Your inquiry has been recorded by the madrasah office.',
        confirmButtonColor: '#174C3C',
      });
    } catch (err) {
      void Swal.fire({
        icon: 'error',
        title: locale === 'bn' ? 'ত্রুটি' : 'Error',
        text: err instanceof Error ? err.message : 'Unable to send message.',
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
        kicker={settings?.institutionName[locale] || ''}
        title={t.contact.title}
        subtitle={t.contact.subtitle}
        breadcrumbs={[{ label: t.nav.contact }]}
      />
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 border border-[var(--theme-border)] bg-[var(--theme-surface)] card-radius space-y-5">
            <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">{t.contact.officeDetails}</h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[var(--theme-primary)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase text-[var(--theme-muted)]">{t.contact.addressLabel}</p>
                  <p>{settings?.address[locale]}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[var(--theme-primary)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase text-[var(--theme-muted)]">{t.contact.hoursLabel}</p>
                  <p>{settings?.officeHours[locale]}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[var(--theme-primary)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold uppercase text-[var(--theme-muted)]">{t.contact.phoneLabel}</p>
                  <div className="flex flex-wrap gap-x-2 gap-y-1 tabular-nums-mono">
                    {phoneList.map((ph, idx) => (
                      <a
                        key={idx}
                        href={`tel:${ph.replace(/[^+\d]/g, '')}`}
                        className="hover:text-[var(--theme-secondary)] transition-colors"
                      >
                        {ph}
                        {idx < phoneList.length - 1 ? ' ·' : ''}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
              {settings?.email && (
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[var(--theme-primary)] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-[var(--theme-muted)]">{t.contact.emailLabel}</p>
                    <a href={`mailto:${settings.email}`} className="hover:text-[var(--theme-secondary)] transition-colors">
                      {settings.email}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-8 border border-[var(--theme-border)] bg-[var(--theme-canvas)] card-radius space-y-4"
          >
            <h2 className="font-editorial text-2xl font-semibold text-[var(--theme-primary)]">{t.contact.sendMessage}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">{t.contact.name} *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">{t.contact.email} *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">{t.contact.phone}</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius tabular-nums-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">{t.contact.subject} *</label>
                <input
                  required
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5">{t.contact.message} *</label>
              <textarea
                rows={4}
                required
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                className="w-full px-3 py-2 border border-[var(--theme-border)] bg-[var(--theme-surface)] text-sm btn-radius"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-[var(--theme-primary)] text-white text-sm font-semibold btn-radius hover:bg-[var(--theme-primary-dark)] cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? t.common.loading : t.contact.submit}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
