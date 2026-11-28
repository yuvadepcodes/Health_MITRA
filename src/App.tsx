import { useEffect, useRef, useState } from 'react';
import { BellRing, CheckCircle2, Lock, PackageOpen, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AddPatientModal } from './components/AddPatientModal';
import { HealthVaultView } from './components/HealthVaultView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OverviewView } from './components/OverviewView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { UploadModal } from './components/UploadModal';
import { VoiceCompanionView } from './components/VoiceCompanionView';
import type {
  ClinicalStateSnapshot,
  DoseSlot,
  LanguageCode,
  Medication,
  Patient,
  RolePerspective,
  VaultDocument,
  WorkspaceTab,
} from './types';
import { parseApiJson } from './utils/api';

interface HardwarePopupEvent {
  id: string;
  patientName: string;
  deviceId: string;
  action: 'opened' | 'closed';
  slot?: DoseSlot | null;
  timeLabel: string;
}

interface RecentRxUpdate {
  docId: string;
  title: string;
  doctorOrLab: string;
  hospitalName?: string;
  meds: Medication[];
}

export default function App() {
  const [state, setState] = useState<ClinicalStateSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [selectedPatientId, setSelectedPatientId] = useState(
    '11111111-1111-4111-8111-111111111101'
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [role, setRole] = useState<RolePerspective>('caregiver');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [addPatientOpen, setAddPatientOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [hardwarePopup, setHardwarePopup] = useState<HardwarePopupEvent | null>(null);
  const [recentRxUpdate, setRecentRxUpdate] = useState<RecentRxUpdate | null>(null);

  const hasHydratedRef = useRef(false);
  const lastSeenMapRef = useRef<Record<string, string>>({});
  const lastLidMapRef = useRef<Record<string, 'open' | 'closed' | null>>({});
  const lastHardwareTakenRef = useRef<Record<string, string>>({});

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  const triggerHardwarePopup = (evt: HardwarePopupEvent) => {
    setHardwarePopup(evt);
    setTimeout(() => {
      setHardwarePopup((curr) => (curr?.id === evt.id ? null : curr));
    }, 6500);
  };

  const applySnapshot = (next: ClinicalStateSnapshot) => {
    if (!hasHydratedRef.current) {
      hasHydratedRef.current = true;
      for (const p of next.patients) {
        if (p.lastSeenAt) lastSeenMapRef.current[p.id] = p.lastSeenAt;
        lastLidMapRef.current[p.id] = p.lidState ?? null;
      }
      for (const l of next.adherenceLogs) {
        if (l.source === 'esp32_reed' && l.status === 'taken') {
          lastHardwareTakenRef.current[`${l.patientId}:${l.doseDate}:${l.slot}`] =
            l.takenAt || l.status;
        }
      }
      setState(next);
      return;
    }

    const firedForPatient = new Set<string>();
    for (const p of next.patients) {
      const prevSeen = lastSeenMapRef.current[p.id];
      const prevLid = lastLidMapRef.current[p.id];
      const nextLid = p.lidState ?? null;

      if (p.lastSeenAt && p.lastSeenAt !== prevSeen) {
        lastSeenMapRef.current[p.id] = p.lastSeenAt;
        const explicitAction =
          p.lastEventType === 'opened' || p.lastEventType === 'closed'
            ? p.lastEventType
            : prevLid && nextLid && prevLid !== nextLid
            ? nextLid === 'open'
              ? 'opened'
              : 'closed'
            : null;

        if (explicitAction) {
          firedForPatient.add(p.id);
          triggerHardwarePopup({
            id: `${p.id}-${p.lastSeenAt}`,
            patientName: p.fullName,
            deviceId: p.deviceId,
            action: explicitAction,
            slot: p.lastEventSlot ?? null,
            timeLabel: new Date(p.lastSeenAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            }),
          });
        }
      } else if (prevLid && nextLid && prevLid !== nextLid) {
        firedForPatient.add(p.id);
        triggerHardwarePopup({
          id: `${p.id}-lid-${Date.now()}`,
          patientName: p.fullName,
          deviceId: p.deviceId,
          action: nextLid === 'open' ? 'opened' : 'closed',
          slot: p.lastEventSlot ?? null,
          timeLabel: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
        });
      }

      lastLidMapRef.current[p.id] = nextLid;
    }

    for (const l of next.adherenceLogs) {
      if (l.source === 'esp32_reed' && l.status === 'taken') {
        const key = `${l.patientId}:${l.doseDate}:${l.slot}`;
        const sig = l.takenAt || l.status;
        if (lastHardwareTakenRef.current[key] !== sig) {
          lastHardwareTakenRef.current[key] = sig;
          if (!firedForPatient.has(l.patientId)) {
            const p = next.patients.find((pat) => pat.id === l.patientId);
            if (p) {
              firedForPatient.add(p.id);
              triggerHardwarePopup({
                id: `${key}-${sig}`,
                patientName: p.fullName,
                deviceId: p.deviceId,
                action: 'opened',
                slot: l.slot,
                timeLabel: l.takenAt
                  ? new Date(l.takenAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })
                  : new Date().toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    }),
              });
            }
          }
        }
      }
    }

    setState(next);
  };

  const fetchState = async () => {
    try {
      const res = await fetch('/api/state');
      const data = await parseApiJson<ClinicalStateSnapshot & { error?: string }>(res);
      if (!res.ok) throw new Error(data.error || 'Failed to load clinical workspace.');
      applySnapshot(data);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach backend server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchState();

    const evtSource = new EventSource('/api/events');
    evtSource.addEventListener('state_sync', (ev) => {
      try {
        const updated = JSON.parse((ev as MessageEvent).data) as ClinicalStateSnapshot;
        applySnapshot(updated);
      } catch {
        // Ignore malformed SSE payload
      }
    });

    const pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetch('/api/state')
          .then((r) => (r.ok ? r.json() : null))
          .then((data: ClinicalStateSnapshot | null) => {
            if (data) applySnapshot(data);
          })
          .catch(() => {});
      }
    }, 1500);

    return () => {
      evtSource.close();
      clearInterval(pollTimer);
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6f5] p-6">
        <div className="surface-card w-full max-w-md space-y-4 rounded-2xl p-6">
          <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-64 animate-pulse rounded bg-slate-100" />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-20 animate-pulse rounded-xl bg-slate-100" />
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f3f6f5] p-6">
        <div className="surface-card max-w-md rounded-2xl p-6 text-center">
          <h1 className="font-display text-lg font-bold text-slate-900">Connection Issue</h1>
          <p className="mt-2 text-sm text-slate-600">{errorMsg || 'State unavailable.'}</p>
          <button
            type="button"
            onClick={fetchState}
            className="mt-4 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const currentPatient =
    state.patients.find((p) => p.id === selectedPatientId) ?? state.patients[0];

  const unreadAlertsCount = state.alerts.filter(
    (a) => a.patientId === currentPatient.id && !a.isRead
  ).length;
  const unverifiedDocsCount = state.documents.filter(
    (d) => d.patientId === currentPatient.id && !d.isVerified
  ).length;

  const handleLanguageChange = async (language: LanguageCode) => {
    setState((prev) =>
      prev
        ? {
            ...prev,
            patients: prev.patients.map((p) =>
              p.id === currentPatient.id ? { ...p, preferredLanguage: language } : p
            ),
          }
        : prev
    );
    await fetch(`/api/patients/${currentPatient.id}/language`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language }),
    });
    const label = language === 'kn' ? 'Kannada' : language === 'hi' ? 'Hindi' : 'English';
    showToast(`Switched ${currentPatient.fullName} to ${label}`);
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    await fetch(`/api/alerts/${alertId}/ack`, { method: 'POST' });
    await fetchState();
    showToast('Alert dismissed');
  };

  const handleMarkDoseTaken = async (slot: DoseSlot) => {
    await fetch(`/api/device/${currentPatient.deviceId}/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot, source: 'caregiver_manual' }),
    });
    await fetchState();
    showToast(`${slot.charAt(0).toUpperCase() + slot.slice(1)} dose marked as taken`);
  };

  const handleUpdateSlotTimes = async (times: Record<DoseSlot, string>) => {
    await fetch(`/api/patients/${currentPatient.id}/schedule`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(times),
    });
    await fetchState();
    showToast('Reminder schedule updated');
  };

  const handleVerifyDocument = async (
    docId: string,
    editedMeds: Medication[],
    replaceExisting: boolean
  ) => {
    await fetch(`/api/records/${docId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ medications: editedMeds, replaceExisting }),
    });
    await fetchState();
    showToast('Prescription confirmed and care schedule updated');
  };

  const handleParsedSuccess = async (
    doc: VaultDocument,
    parsedMeds: Medication[],
    updatedImmediately?: boolean
  ) => {
    await fetchState();
    setSelectedDocId(doc.id);
    if (updatedImmediately) {
      setRecentRxUpdate({
        docId: doc.id,
        title: doc.title,
        doctorOrLab: doc.doctorOrLab,
        hospitalName: doc.hospitalName,
        meds: parsedMeds,
      });
      setActiveTab('overview');
      const medSummary = [...new Set(parsedMeds.map((m) => m.name))].join(', ');
      showToast(`Updated! Active tablets: ${medSummary}`);
    } else {
      setActiveTab('vault');
      showToast('Record parsed and saved to Health Vault');
    }
  };

  const handlePatientCreated = async (patient: Patient) => {
    await fetchState();
    setSelectedPatientId(patient.id);
    setSelectedDocId(null);
    setRecentRxUpdate(null);
    setActiveTab('overview');
    showToast(`Added ${patient.fullName} to Health Mithra`);
  };

  const handleResetDemo = async () => {
    try {
      const res = await fetch('/api/reset-adherence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId: currentPatient.id }),
      });
      const data = await parseApiJson<{ error?: string; state: ClinicalStateSnapshot }>(res);
      if (!res.ok) throw new Error(data.error || 'Failed to reset adherence');
      applySnapshot(data.state);
      showToast('Demo reset: Adherence set back to 0/3');
    } catch {
      showToast('Failed to reset demo adherence');
    }
  };


  return (
    <div className="flex min-h-screen bg-[#f3f6f5] text-slate-900">
      <Sidebar
        patients={state.patients}
        selectedPatientId={currentPatient.id}
        onSelectPatient={(id) => {
          setSelectedPatientId(id);
          setSelectedDocId(null);
          setRecentRxUpdate(null);
        }}
        onOpenAddPatient={() => setAddPatientOpen(true)}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        role={role}
        onSelectRole={(nextRole) => {
          setRole(nextRole);
          setActiveTab('overview');
        }}
        unreadAlertsCount={unreadAlertsCount}
        unverifiedDocsCount={unverifiedDocsCount}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          patient={currentPatient}
          activeTab={activeTab}
          role={role}
          onChangeLanguage={handleLanguageChange}
          onOpenUpload={() => setUploadOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeTab}-${role}-${currentPatient.id}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'overview' && (
                <OverviewView
                  patient={currentPatient}
                  role={role}
                  documents={state.documents}
                  medications={state.medications}
                  adherenceLogs={state.adherenceLogs}
                  alerts={state.alerts}
                  biomarkerTrends={state.biomarkerTrends[currentPatient.id] ?? []}
                  weeklyAdherence={state.weeklyAdherence[currentPatient.id] ?? []}
                  onNavigateTab={setActiveTab}
                  onAcknowledgeAlert={handleAcknowledgeAlert}
                  onSimulateLidOpen={handleMarkDoseTaken}
                  onUpdateSlotTimes={handleUpdateSlotTimes}
                  onOpenVaultDoc={(docId) => {
                    setSelectedDocId(docId);
                    setActiveTab('vault');
                  }}
                  onOpenUpload={() => setUploadOpen(true)}
                  recentRxUpdate={recentRxUpdate}
                  onDismissRxUpdate={() => setRecentRxUpdate(null)}
                  onResetDemo={handleResetDemo}
                />
              )}

              {activeTab === 'vault' && (
                <HealthVaultView
                  patient={currentPatient}
                  documents={state.documents}
                  medications={state.medications}
                  selectedDocId={selectedDocId}
                  onSelectDoc={setSelectedDocId}
                  onVerifyDocument={handleVerifyDocument}
                  onOpenUpload={() => setUploadOpen(true)}
                />
              )}

              {activeTab === 'voice' && (
                <VoiceCompanionView
                  patient={currentPatient}
                  medications={state.medications}
                  documents={state.documents}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <UploadModal
        open={uploadOpen}
        patient={currentPatient}
        onClose={() => setUploadOpen(false)}
        onParsedSuccess={handleParsedSuccess}
      />

      <AddPatientModal
        open={addPatientOpen}
        onClose={() => setAddPatientOpen(false)}
        onCreated={handlePatientCreated}
      />

      {/* Real-Time ESP32 Reed-Switch Event Popup Notification */}
      <AnimatePresence>
        {hardwarePopup && (
          <motion.div
            key={hardwarePopup.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="fixed right-5 bottom-5 z-50 w-[min(22rem,calc(100vw-2.5rem))] rounded-2xl border border-teal-200 bg-white p-4 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  hardwarePopup.action === 'opened'
                    ? 'bg-teal-50 text-teal-700'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {hardwarePopup.action === 'opened' ? (
                  <PackageOpen className="h-5 w-5" />
                ) : (
                  <Lock className="h-5 w-5" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
                    <BellRing className="h-3.5 w-3.5 text-teal-700" />
                    <span>
                      {hardwarePopup.action === 'opened'
                        ? 'ESP32 Dose Confirmed'
                        : 'ESP32 Lid Closed'}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setHardwarePopup(null)}
                    aria-label="Dismiss hardware notification"
                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-0.5 text-xs text-slate-600">
                  {hardwarePopup.action === 'opened'
                    ? `${hardwarePopup.patientName} — ${
                        hardwarePopup.slot ? `${hardwarePopup.slot} dose` : 'medicine'
                      } logged via ESP32 sensor.`
                    : `${hardwarePopup.patientName} — sensor reported closed.`}
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                  {hardwarePopup.deviceId} · HTTP 200 · {hardwarePopup.timeLabel}
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Non-blocking Toast Feedback */}
      <AnimatePresence>
        {toastMsg && !hardwarePopup && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className="fixed right-5 bottom-5 z-50 flex items-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-xl"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-400" />
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <OfflineIndicator />
    </div>
  );
}
