import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Mail, Scale, Send, ShieldCheck, User } from 'lucide-react';
import { motion } from 'motion/react';
import { CATEGORIES } from '@/data/dailyBriefing';
import { getSiteInfo } from '@/data/siteInfo';
import { UI_COPY, getLocalizedCategory, type Language } from '@/i18n';
import { CategoryIcon } from '@/components/Icons';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export type InfoModalTab = 'about' | 'privacy' | 'contact' | 'copyright';

interface InfoModalProps {
  open: boolean;
  activeTab: InfoModalTab;
  lang: Language;
  onTabChange: (tab: InfoModalTab) => void;
  onOpenChange: (open: boolean) => void;
  onCloseAutoFocus?: (event: Event) => void;
}

export function InfoModal({
  open,
  activeTab,
  lang,
  onTabChange,
  onOpenChange,
  onCloseAutoFocus,
}: InfoModalProps) {
  const t = UI_COPY[lang];
  const siteInfo = getSiteInfo(lang);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(siteInfo.contactEmail);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = siteInfo.contactEmail;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }

    setCopiedEmail(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleComposeMail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const mailSubject = subject.trim() || 'Hello from AxionBrief';
    const senderLine = name.trim() ? `From: ${name.trim()}\n\n` : '';
    const mailBody = `${senderLine}${message.trim()}`;
    const mailtoUrl = `mailto:${siteInfo.contactEmail}?subject=${encodeURIComponent(
      mailSubject,
    )}&body=${encodeURIComponent(mailBody)}`;
    window.location.href = mailtoUrl;
  };

  const tabs: Array<{ id: InfoModalTab; label: string; icon: typeof User }> = [
    { id: 'about', label: t.aboutMe, icon: User },
    { id: 'privacy', label: t.privacy, icon: ShieldCheck },
    { id: 'contact', label: t.contactUs, icon: Mail },
    { id: 'copyright', label: t.copyright, icon: Scale },
  ];

  const headerTitle =
    activeTab === 'about'
      ? t.infoAboutTitle
      : activeTab === 'privacy'
        ? t.privacyHeading
        : activeTab === 'contact'
          ? t.infoContactTitle
          : t.infoCopyrightTitle;

  const headerDescription =
    activeTab === 'about'
      ? `${siteInfo.creatorName} · ${siteInfo.creatorRole}`
      : activeTab === 'privacy'
        ? t.privacyEyebrow
        : activeTab === 'contact'
          ? siteInfo.responseNote
          : t.infoCopyrightDesc;

  const removalMailto = `mailto:${siteInfo.contactEmail}?subject=${encodeURIComponent(
    'Content Removal Request - AxionBrief',
  )}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t.close}
        className="max-w-xl p-5 sm:p-7"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader className="pr-8">
          <div
            role="tablist"
            aria-label="AxionBrief information sections"
            className="mb-3 inline-flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-stone-200 bg-stone-100/80 p-1 sm:w-fit sm:flex-nowrap sm:rounded-full dark:border-slate-800 dark:bg-slate-800/80"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onTabChange(tab.id)}
                  className={cn(
                    'relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500/60 focus-visible:outline-none sm:px-3.5 sm:text-sm',
                    isSelected
                      ? 'text-stone-900 dark:text-white'
                      : 'text-stone-600 hover:text-stone-900 dark:text-slate-400 dark:hover:text-slate-200',
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="infoModalTab"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-xs dark:bg-slate-900"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>

          <DialogTitle className="text-2xl sm:text-3xl">{headerTitle}</DialogTitle>
          <DialogDescription>{headerDescription}</DialogDescription>
        </DialogHeader>

        {activeTab === 'about' ? (
          <div className="mt-5 space-y-5">
            <div className="flex items-start gap-4 rounded-xl border border-stone-100 bg-stone-50/90 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              {avatarFailed ? (
                <div
                  aria-label={siteInfo.creatorName}
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-base font-bold text-white ring-2 ring-indigo-500/30 shadow-sm"
                >
                  LR
                </div>
              ) : (
                <img
                  src={siteInfo.creatorAvatar}
                  alt={siteInfo.creatorName}
                  onError={() => setAvatarFailed(true)}
                  className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-indigo-500/30 shadow-sm"
                />
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-stone-900 dark:text-white">
                  {siteInfo.creatorName}
                </div>
                <div className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                  {siteInfo.creatorRole}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-slate-300">
                  {siteInfo.aboutBio}
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="font-mono-label text-[11px] font-semibold tracking-wider text-stone-500 uppercase dark:text-slate-400">
                {t.infoBuiltWithFocus}
              </div>
              <ul className="space-y-2 text-sm text-stone-700 dark:text-slate-200">
                {siteInfo.missionPoints.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5 border-t border-stone-100 pt-4 dark:border-slate-800">
              <div className="font-mono-label text-[11px] font-semibold tracking-wider text-stone-500 uppercase dark:text-slate-400">
                {t.infoSixBeats}
              </div>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <Badge
                    key={cat.id}
                    variant="category"
                    className={cn('px-3 py-1', cat.badgeClass)}
                  >
                    <CategoryIcon category={cat.id} className="h-3.5 w-3.5" />
                    {getLocalizedCategory(cat, lang).label}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        ) : activeTab === 'privacy' ? (
          <div className="mt-5 space-y-3.5">
            {t.privacyPillars.map(({ title, description }, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-stone-200 bg-stone-50/90 p-4 dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-white">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <span>{title}</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-stone-600 dark:text-slate-300">
                  {description}
                </p>
              </div>
            ))}
          </div>
        ) : activeTab === 'contact' ? (
          <div className="mt-5 space-y-5">
            <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50/90 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-800/50">
              <div className="min-w-0">
                <div className="font-mono-label text-[10px] font-semibold tracking-wider text-stone-500 uppercase dark:text-slate-400">
                  {t.infoDirectEmail}
                </div>
                <div className="mt-0.5 truncate text-sm font-bold text-stone-900 dark:text-white">
                  {siteInfo.contactEmail}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant={copiedEmail ? 'subtle' : 'outline'}
                  size="sm"
                  onClick={handleCopyEmail}
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                      {t.copied}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {t.infoCopyEmail}
                    </>
                  )}
                </Button>
                <a
                  href={`mailto:${siteInfo.contactEmail}`}
                  className={buttonVariants({ variant: 'default', size: 'sm' })}
                >
                  <Mail className="h-3.5 w-3.5" />
                  {t.infoOpenMail}
                </a>
              </div>
            </div>

            <form onSubmit={handleComposeMail} className="space-y-3">
              <div className="font-mono-label text-[11px] font-semibold tracking-wider text-stone-500 uppercase dark:text-slate-400">
                {t.infoQuickMsg}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-stone-600 dark:text-slate-300">
                  {t.infoYourName}
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.infoNamePlaceholder}
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-medium text-stone-600 dark:text-slate-300">
                  {t.infoSubject}
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={t.infoSubjectPlaceholder}
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-stone-600 dark:text-slate-300">
                {t.infoMessage}
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.infoMsgPlaceholder}
                  className="w-full resize-none rounded-xl border border-stone-200 bg-stone-100/80 px-3 py-2 text-sm text-stone-900 transition-colors placeholder:text-stone-400 focus-visible:border-indigo-400 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-indigo-500/20 focus-visible:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus-visible:border-indigo-500"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-stone-600 dark:text-slate-400">
                  {t.infoMailNote}
                </span>
                <Button type="submit" size="sm">
                  <Send className="h-3.5 w-3.5" />
                  {t.infoComposeEmail}
                </Button>
              </div>
            </form>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-stone-200 bg-stone-50/90 p-4 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="font-mono-label mb-1.5 text-[11px] font-semibold tracking-wider text-stone-500 uppercase dark:text-slate-400">
                {t.infoSiteOwnership}
              </div>
              <p className="text-sm font-medium text-stone-900 dark:text-white">
                {siteInfo.legal.copyrightLine}
              </p>
            </div>

            <div className="rounded-xl border border-stone-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="font-mono-label mb-1.5 text-[11px] font-semibold tracking-wider text-stone-500 uppercase dark:text-slate-400">
                {t.infoAttributionTitle}
              </div>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-slate-300">
                {siteInfo.legal.attributionNotice}
              </p>
              <p className="mt-2 text-xs font-medium text-stone-500 dark:text-slate-400">
                {siteInfo.legal.noAffiliationNotice}
              </p>
            </div>

            <div className="rounded-xl border border-stone-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="font-mono-label mb-1.5 text-[11px] font-semibold tracking-wider text-stone-500 uppercase dark:text-slate-400">
                {t.infoDisclaimerTitle}
              </div>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-slate-300">
                {siteInfo.legal.infoDisclaimer}
              </p>
            </div>

            <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/50 p-4 dark:border-indigo-500/25 dark:bg-indigo-500/10">
              <div className="font-mono-label mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-indigo-700 uppercase dark:text-indigo-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.infoTakedownTitle}
              </div>
              <p className="text-sm leading-relaxed text-stone-700 dark:text-slate-200">
                {siteInfo.legal.takedownNotice}
              </p>
              <div className="mt-3">
                <a
                  href={removalMailto}
                  className={buttonVariants({ variant: 'default', size: 'sm' })}
                >
                  <Mail className="h-3.5 w-3.5" />
                  {t.infoRequestRemoval}
                </a>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
