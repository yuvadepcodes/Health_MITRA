import {
  Activity,
  Cpu,
  FolderHeart,
  Mic,
  Plus,
  Stethoscope,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { Patient, RolePerspective, WorkspaceTab } from '../types';
import { LANG_FULL_NAMES } from '../utils/localization';

interface SidebarProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatient: (id: string) => void;
  onOpenAddPatient: () => void;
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
  onOpenAddPatient,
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
    <aside className="flex h-full w-64 flex-col border-r border-slate-200/90 bg-white">
      {/* Brand Lockup — single clean wordmark */}
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.3">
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
      <div className="border-b border-slate-100 px-4 py-4">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <p className="text-xs font-medium text-slate-500">Patients</p>
          <button
            type="button"
            onClick={() => {
              onOpenAddPatient();
              onCloseMobile();
            }}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>

        <div className="max-h-48 space-y-1 overflow-y-auto pr-0.5">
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
                className={`relative flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                  isSelected
                    ? 'bg-teal-50/80 text-teal-950 ring-1 ring-teal-700/20'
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

      {/* Workspace Navigation with smooth layoutId sliding highlight */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Workspace sections">
        <p className="mb-2 px-2 text-xs font-medium text-slate-500">Care Workspace</p>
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
              className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                active ? 'text-white' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="sidebar-nav-active"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-slate-900"
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 flex items-center gap-2.5">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-teal-300' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </span>
              {count > 0 && (
                <span
                  className={`relative z-10 font-mono text-xs font-semibold tabular-nums ${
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

      {/* Stakeholder Role Switcher with sliding background */}
      <div className="border-t border-slate-100 p-4">
        <p className="mb-2 px-1 text-xs font-medium text-slate-500">Switch View</p>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">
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
                className={`relative flex flex-col items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? 'text-slate-900' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="role-switch-active"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <Icon className={`relative z-10 h-3.5 w-3.5 ${active ? 'text-teal-700' : 'text-slate-400'}`} />
                <span className="relative z-10">{r.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block lg:shrink-0">{sidebarContent}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
