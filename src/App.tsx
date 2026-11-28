import { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AddPatientModal } from './components/AddPatientModal';
import { HealthVaultView } from './components/HealthVaultView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OverviewView } from './components/OverviewView';
import { PillboxHardwareView } from './components/PillboxHardwareView';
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

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const fetchState = async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to load clinical workspace.');
      const data = (await res.json()) as ClinicalStateSnapshot;
      setState(data);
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
        setState(updated);
      } catch {
        // Ignore malformed SSE payload
      }
    });

    const pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetch('/api/state')
          .then((r) => (r.ok ? r.json() : null))
          .then((data: ClinicalStateSnapshot | null) => {
            if (data) setState(data);
          })
          .catch(() => {});
      }
    }, 5000);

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

  const handleSimulateLidOpen = async (slot: DoseSlot) => {
    await fetch(`/api/device/${currentPatient.deviceId}/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot, source: 'esp32_reed' }),
    });
    await fetchState();
    showToast(`${slot.charAt(0).toUpperCase() + slot.slice(1)} dose marked as taken`);
  };

  const handleSimulateMissed = async (slot: DoseSlot) => {
    await fetch(`/api/device/${currentPatient.deviceId}/simulate-missed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot }),
    });
    await fetchState();
    showToast(`Missed-dose alert triggered for ${slot}`);
  };

  const handleUpdateSlotTimes = async (times: Record<DoseSlot, string>) => {
    await fetch(`/api/patients/${currentPatient.id}/schedule`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(times),
    });
    await fetchState();
    showToast('Reminder schedule updated and synced');
  };

  const handleVerifyDocument = async (docId: string, editedMeds: Medication[]) => {
    await fetch(`/api/records/${docId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ medications: editedMeds }),
    });
    await fetchState();
    showToast('Medication schedule verified and synced');
  };

  const handleParsedSuccess = async (doc: VaultDocument) => {
    await fetchState();
    setSelectedDocId(doc.id);
    setActiveTab('vault');
    showToast('Document parsed and saved to Health Vault');
  };

  const handlePatientCreated = async (patient: Patient) => {
    await fetchState();
    setSelectedPatientId(patient.id);
    setSelectedDocId(null);
    setActiveTab('overview');
    showToast(`Added ${patient.fullName} to Health Mithra`);
  };

  return (
    <div className="flex min-h-screen bg-[#f3f6f5] text-slate-900">
      <Sidebar
        patients={state.patients}
        selectedPatientId={currentPatient.id}
        onSelectPatient={(id) => {
          setSelectedPatientId(id);
          setSelectedDocId(null);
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
                  onSimulateLidOpen={handleSimulateLidOpen}
                  onUpdateSlotTimes={handleUpdateSlotTimes}
                  onOpenVaultDoc={(docId) => {
                    setSelectedDocId(docId);
                    setActiveTab('vault');
                  }}
                  onOpenUpload={() => setUploadOpen(true)}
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

              {activeTab === 'pillbox' && (
                <PillboxHardwareView
                  patient={currentPatient}
                  medications={state.medications}
                  adherenceLogs={state.adherenceLogs}
                  onSimulateLidOpen={handleSimulateLidOpen}
                  onSimulateMissed={handleSimulateMissed}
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

      {/* Non-blocking Toast Feedback */}
      <AnimatePresence>
        {toastMsg && (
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
