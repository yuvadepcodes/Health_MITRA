import {
  Activity,
  Cpu,
  FolderHeart,
  Mic,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { Patient, RolePerspective, WorkspaceTab } from '../types';
import { LANG_FULL_NAMES } from '../utils/localization';

interface SidebarProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  role: RolePerspective;
  onSelectRole: (role: RolePerspective) => void;
  unreadAlertsCount: number;
  unverifiedDocsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: WorkspaceTab; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Care Overview', icon: Activity },
  { id: 'vault', label: 'Health Vault', icon: FolderHeart },
  { id: 'voice', label: 'Voice Companion', icon: Mic },
  { id: 'pillbox', label: 'Smart Pillbox', icon: Cpu },
];

const ROLES: { id: RolePerspective; label: string; icon: typeof Users }[] = [
  { id: 'caregiver', label: 'Caregiver', icon: Users },
  { id: 'doctor', label: 'Doctor', icon: Stethoscope },
  { id: 'patient', label: 'Patient', icon: UserCheck },
];

export function Sidebar({
  patients,
  selectedPatientId,
  onSelectPatient,
  activeTab,
  onSelectTab,
  role,
  onSelectRole,
  unreadAlertsCount,
  unverifiedDocsCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const sidebarContent = (
    <aside className="flex h-full w-64 flex-col border-r border-slate-200 bg-white">
      {/* Brand Lockup — clean single-line wordmark */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Health Mithra
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Patient Roster */}
      <div className="border-b border-slate-200 px-4 py-4">
        <p className="mb-2.5 px-1 text-xs font-medium text-slate-500">Monitored Patients</p>
        <div className="space-y-1">
          {patients.map((p) => {
            const isSelected = p.id === selectedPatientId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onSelectPatient(p.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors ${
                  isSelected
                    ? 'bg-teal-50 text-teal-950 ring-1 ring-teal-700/20'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <img
                  src={p.avatarUrl}
                  alt={p.fullName}
                  referrerPolicy="no-referrer"
                  className="h-9 w-9 shrink-0 rounded-full object-cover bg-slate-200"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-slate-900">{p.fullName}</div>
                  <div className="truncate text-xs text-slate-500">
                    {p.age}y <span aria-hidden="true">·</span> {LANG_FULL_NAMES[p.preferredLanguage]}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspace Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Workspace sections">
        <p className="mb-2 px-2 text-xs font-medium text-slate-500">Workspace</p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const count =
            item.id === 'overview'
              ? unreadAlertsCount
              : item.id === 'vault'
              ? unverifiedDocsCount
              : 0;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-teal-300' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </span>
              {count > 0 && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    active ? 'text-teal-200' : 'text-amber-700'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Stakeholder Perspective Switcher */}
      <div className="border-t border-slate-200 p-4">
        <p className="mb-2 px-1 text-xs font-medium text-slate-500">View Perspective</p>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
          {ROLES.map((r) => {
            const Icon = r.icon;
            const active = role === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSelectRole(r.id);
                  onCloseMobile();
                }}
                className={`flex flex-col items-center justify-center gap-1 rounded-md px-1.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop rail */}
      <div className="hidden lg:block lg:shrink-0">{sidebarContent}</div>

      {/* Mobile slide-over */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
