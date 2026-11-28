import { Menu, Upload } from 'lucide-react';
import type { LanguageCode, Patient, RolePerspective, WorkspaceTab } from '../types';
import { LANG_NAMES } from '../utils/localization';

interface TopBarProps {
  patient: Patient;
  activeTab: WorkspaceTab;
  role: RolePerspective;
  onChangeLanguage: (lang: LanguageCode) => void;
  onOpenUpload: () => void;
  onOpenMobileMenu: () => void;
}

const TAB_TITLES: Record<WorkspaceTab, string> = {
  overview: 'Care Overview',
  vault: 'Health Vault',
  voice: 'Voice Companion',
  pillbox: 'Smart Pillbox',
};

const ROLE_LABELS: Record<RolePerspective, string> = {
  caregiver: 'Caregiver Console',
  doctor: 'Clinical Review',
  patient: 'Senior Mode',
};

export function TopBar({
  patient,
  activeTab,
  role,
  onChangeLanguage,
  onOpenUpload,
  onOpenMobileMenu,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      {/* Left: Breadcrumb & Patient Context */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-slate-500 sm:inline">{ROLE_LABELS[role]}</span>
            <span className="hidden text-slate-300 sm:inline" aria-hidden="true">
              /
            </span>
            <h1 className="truncate font-display text-base font-semibold text-slate-900">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>
          <p className="hidden truncate text-xs text-slate-500 md:block">
            {patient.fullName} <span aria-hidden="true">·</span> {patient.conditionSummary}
          </p>
        </div>
      </div>

      {/* Right: Language Selector + Primary CTA */}
      <div className="flex shrink-0 items-center gap-3">
        <div
          className="flex items-center rounded-lg bg-slate-100 p-1"
          role="group"
          aria-label="Preferred patient language"
        >
          {(['kn', 'hi', 'en'] as LanguageCode[]).map((code) => {
            const active = patient.preferredLanguage === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLanguage(code)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {LANG_NAMES[code]}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap shrink-0"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload Record</span>
        </button>
      </div>
    </header>
  );
}
