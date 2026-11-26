import React, { useRef, useState } from 'react';
import { Download, Upload, RotateCcw, Volume2, Vibrate, WifiOff, Building2 } from 'lucide-react';
import { AppSettings, GymProfileId, WorkoutSession } from '../types';
import { GYM_PROFILES } from '../data/seedData';
import { exportWorkoutsToHevyCSV, importHevyCSV } from '../utils/csv';

interface Props {
  settings: AppSettings;
  workoutHistory: WorkoutSession[];
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportHistory: (merged: WorkoutSession[]) => void;
  onResetSeed: () => void;
}

export const SettingsView: React.FC<Props> = ({
  settings,
  workoutHistory,
  onUpdateSettings,
  onImportHistory,
  onResetSeed,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const handleExportCSV = () => {
    const csv = exportWorkoutsToHevyCSV(workoutHistory);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apexlift_hevy_export_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const { mergedHistory, addedCount, skippedCount } = importHevyCSV(text, workoutHistory);
        onImportHistory(mergedHistory);
        setImportStatus(`Succesvol geïmporteerd: ${addedCount} nieuwe sessies toegevoegd, ${skippedCount} dubbele records overgeslagen.`);
      } catch (err) {
        setImportStatus(err instanceof Error ? err.message : 'Fout bij importeren van CSV.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 800 }}>Instellingen & Data</h1>
        <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.88rem' }}>
          Local-first opslag, Hevy CSV import/export en gym-voorkeuren
        </p>
      </div>

      {/* Hevy CSV Import & Export */}
      <div className="card">
        <h2 style={{ margin: '0 0 6px', fontSize: '1.05rem', fontWeight: 700 }}>Hevy CSV Import & Export</h2>
        <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: '#9ca3af' }}>
          Importeer toekomstige Hevy CSV-exports zonder dubbele records, of exporteer je volledige ApexLift-historie ({workoutHistory.length} sessies).
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <button className="btn btn-primary" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Importeer Hevy CSV
          </button>
          <button className="btn btn-ghost" onClick={handleExportCSV}>
            <Download size={16} /> Exporteer Hevy CSV
          </button>
        </div>
        {importStatus && (
          <div style={{ marginTop: 12, fontSize: '0.82rem', color: '#34d399', padding: '9px 12px', borderRadius: 10, background: 'rgba(16,185,129,0.1)' }}>
            {importStatus}
          </div>
        )}
      </div>

      {/* Gym Profile */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Building2 size={18} color="#38bdf8" />
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>Actief Gym-Profiel</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {GYM_PROFILES.map((p) => (
            <button
              key={p.id}
              onClick={() => onUpdateSettings({ activeGymProfile: p.id as GymProfileId })}
              style={{
                textAlign: 'left',
                padding: '12px 14px',
                borderRadius: 12,
                border: settings.activeGymProfile === p.id ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                background: settings.activeGymProfile === p.id ? 'rgba(56, 189, 248, 0.12)' : '#0b0d12',
                color: '#f4f5f7',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{p.name}</div>
              <div style={{ fontSize: '0.78rem', color: '#9ca3af', marginTop: 2 }}>{p.subtitle}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Workout Preferences */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>Training & Beloningen</h2>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
            <Volume2 size={16} color="#fbbf24" /> PR Beloningsgeluid
          </span>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
            style={{ width: 20, height: 20, accentColor: '#38bdf8' }}
          />
        </label>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9rem' }}>
            <Vibrate size={16} color="#34d399" /> Haptic Feedback (Trillen bij PR)
          </span>
          <input
            type="checkbox"
            checked={settings.hapticsEnabled}
            onChange={(e) => onUpdateSettings({ hapticsEnabled: e.target.checked })}
            style={{ width: 20, height: 20, accentColor: '#38bdf8' }}
          />
        </label>

        <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}>
          <span style={{ fontSize: '0.9rem' }}>Toon Pre-Workout Readiness Check</span>
          <input
            type="checkbox"
            checked={settings.showReadinessBeforeStart}
            onChange={(e) => onUpdateSettings({ showReadinessBeforeStart: e.target.checked })}
            style={{ width: 20, height: 20, accentColor: '#38bdf8' }}
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>
              Standaard Rusttimer (sec)
            </label>
            <select
              className="input mono"
              value={settings.defaultRestSec}
              onChange={(e) => onUpdateSettings({ defaultRestSec: Number(e.target.value) })}
            >
              <option value={60}>60 sec</option>
              <option value={90}>90 sec</option>
              <option value={120}>120 sec</option>
              <option value={150}>150 sec</option>
              <option value={180}>180 sec</option>
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.78rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>
              Standaard Stanggewicht (kg)
            </label>
            <select
              className="input mono"
              value={settings.barbellWeightKg}
              onChange={(e) => onUpdateSettings({ barbellWeightKg: Number(e.target.value) })}
            >
              <option value={20}>20 kg</option>
              <option value={15}>15 kg</option>
              <option value={10}>10 kg</option>
              <option value={0}>0 kg</option>
            </select>
          </div>
        </div>
      </div>

      {/* Offline Status & Reset */}
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <WifiOff size={18} color="#34d399" />
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>100% Local-First (IndexedDB + PWA)</div>
            <div style={{ fontSize: '0.76rem', color: '#9ca3af' }}>
              Werkt offline in kelders/gyms · Data blijft lokaal op dit apparaat
            </div>
          </div>
        </div>
        <button className="btn btn-danger btn-sm" onClick={onResetSeed}>
          <RotateCcw size={14} /> Reset naar standaarddata (14 workouts)
        </button>
      </div>
    </div>
  );
};
