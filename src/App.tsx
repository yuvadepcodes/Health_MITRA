import { useEffect, useState } from 'react';
import { HealthVaultView } from './components/HealthVaultView';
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

    return () => {
      evtSource.close();
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6">
          <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
          <div className="h-4 w-64 animate-pulse rounded bg-slate-100" />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-20 animate-pulse rounded-lg bg-slate-100" />
          </div>
        </div>
      </div>
    );
  }

  if (errorMsg || !state) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center">
          <h1 className="font-display text-lg font-bold text-slate-900">Connection Issue</h1>
          <p className="mt-2 text-sm text-slate-600">{errorMsg || 'State unavailable.'}</p>
          <button
            type="button"
            onClick={fetchState}
            className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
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
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    await fetch(`/api/alerts/${alertId}/ack`, { method: 'POST' });
    await fetchState();
  };

  const handleSimulateLidOpen = async (slot: DoseSlot) => {
    await fetch(`/api/device/${currentPatient.deviceId}/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot, source: 'esp32_reed' }),
    });
    await fetchState();
  };

  const handleSimulateMissed = async (slot: DoseSlot) => {
    await fetch(`/api/device/${currentPatient.deviceId}/simulate-missed`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slot }),
    });
    await fetchState();
  };

  const handleVerifyDocument = async (docId: string, editedMeds: Medication[]) => {
    await fetch(`/api/records/${docId}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ medications: editedMeds }),
    });
    await fetchState();
  };

  const handleParsedSuccess = async (doc: VaultDocument) => {
    await fetchState();
    setSelectedDocId(doc.id);
    setActiveTab('vault');
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        patients={state.patients}
        selectedPatientId={currentPatient.id}
        onSelectPatient={(id) => {
          setSelectedPatientId(id);
          setSelectedDocId(null);
        }}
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
              onOpenVaultDoc={(docId) => {
                setSelectedDocId(docId);
                setActiveTab('vault');
              }}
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
        </main>
      </div>

      <UploadModal
        open={uploadOpen}
        patient={currentPatient}
        onClose={() => setUploadOpen(false)}
        onParsedSuccess={handleParsedSuccess}
      />
    </div>
  );
}
