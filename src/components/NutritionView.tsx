import React, { useMemo, useState } from 'react';
import { Utensils, Flame, Plus, Trash2, Target, Sparkles } from 'lucide-react';
import { BodyMeasurement, FoodLogEntry, NutritionGoalType, NutritionProfile, NutritionState } from '../types';

interface Props {
  nutrition: NutritionState;
  measurements: BodyMeasurement[];
  onUpdateProfile: (patch: Partial<NutritionProfile>) => void;
  onAddFood: (entry: Omit<FoodLogEntry, 'id'>) => void;
  onDeleteFood: (id: string) => void;
}

const GOALS: { id: NutritionGoalType; label: string; delta: number; desc: string }[] = [
  { id: 'lean_bulk', label: 'Lean Bulk', delta: 250, desc: '+250 kcal · Spieropbouw met minimaal vet' },
  { id: 'bulk', label: 'Bulk', delta: 450, desc: '+450 kcal · Maximale kracht & massa' },
  { id: 'maintenance', label: 'Onderhoud / Recomp', delta: 0, desc: '0 kcal · Gewicht behouden & sterker worden' },
  { id: 'cut', label: 'Cut (Vetverlies)', delta: -450, desc: '-450 kcal · ~0,4 kg/wk droogtrainen' },
  { id: 'aggressive_cut', label: 'Agressieve Cut', delta: -650, desc: '-650 kcal · Snel vetverlies (hoog eiwit)' },
  { id: 'custom', label: 'Eigen Doel', delta: 0, desc: 'Stel je eigen kcal & macro-doelen in' },
];

const QUICK_MEALS = [
  { name: 'Whey Protein Shake (1,5 scoop)', calories: 180, proteinG: 36, carbsG: 4, fatG: 2 },
  { name: 'Kipfilet, Rijst & Groenten', calories: 680, proteinG: 56, carbsG: 82, fatG: 12 },
  { name: 'Magere Kwark (500g) & Fruit', calories: 340, proteinG: 45, carbsG: 34, fatG: 2 },
  { name: '3 Eieren & 2 Volkoren Boterhammen', calories: 420, proteinG: 26, carbsG: 34, fatG: 19 },
  { name: 'Zalm, Zoete Aardappel & Avocado', calories: 720, proteinG: 44, carbsG: 58, fatG: 32 },
  { name: 'Post-Workout Banaan + Rijstwafels', calories: 260, proteinG: 4, carbsG: 58, fatG: 1 },
];

export const NutritionView: React.FC<Props> = ({
  nutrition,
  measurements,
  onUpdateProfile,
  onAddFood,
  onDeleteFood,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);
  const [mealName, setMealName] = useState('');
  const [kcal, setKcal] = useState('');
  const [prot, setProt] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  const latestWeight = measurements.length > 0 ? measurements[measurements.length - 1].weightKg : 83.5;
  const { profile } = nutrition;

  // Mifflin-St Jeor TDEE + Goal target calculation
  const targets = useMemo(() => {
    const bmr = 10 * latestWeight + 6.25 * profile.heightCm - 5 * profile.age + 5;
    const tdee = Math.round(bmr * profile.activityMultiplier);
    const goalMeta = GOALS.find((g) => g.id === profile.goal) ?? GOALS[0];

    if (profile.goal === 'custom') {
      const targetKcal = profile.customCalories ?? tdee;
      const targetP = profile.customProteinG ?? Math.round(latestWeight * profile.proteinPerKg);
      const targetF = profile.customFatG ?? Math.round((targetKcal * 0.25) / 9);
      const targetC = profile.customCarbsG ?? Math.max(0, Math.round((targetKcal - targetP * 4 - targetF * 9) / 4));
      return { tdee, targetKcal, targetP, targetC, targetF };
    }

    const targetKcal = Math.max(1400, tdee + goalMeta.delta);
    const protFactor = profile.goal === 'cut' || profile.goal === 'aggressive_cut' ? Math.max(2.2, profile.proteinPerKg) : profile.proteinPerKg;
    const targetP = Math.round(latestWeight * protFactor);
    const targetF = Math.round((targetKcal * profile.fatPct) / 9);
    const targetC = Math.max(50, Math.round((targetKcal - targetP * 4 - targetF * 9) / 4));
    return { tdee, targetKcal, targetP, targetC, targetF };
  }, [latestWeight, profile]);

  const dayLogs = useMemo(
    () => nutrition.logs.filter((l) => l.date === selectedDate),
    [nutrition.logs, selectedDate]
  );

  const totals = useMemo(() => {
    return dayLogs.reduce(
      (acc, l) => ({
        calories: acc.calories + l.calories,
        proteinG: acc.proteinG + l.proteinG,
        carbsG: acc.carbsG + l.carbsG,
        fatG: acc.fatG + l.fatG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
    );
  }, [dayLogs]);

  const remainingKcal = targets.targetKcal - totals.calories;

  const handleManualAdd = () => {
    if (!mealName.trim()) return;
    const p = parseInt(prot, 10) || 0;
    const c = parseInt(carbs, 10) || 0;
    const f = parseInt(fat, 10) || 0;
    const cal = parseInt(kcal, 10) || p * 4 + c * 4 + f * 9;
    const nowTime = new Date().toTimeString().slice(0, 5);
    onAddFood({
      date: selectedDate,
      name: mealName.trim(),
      calories: cal,
      proteinG: p,
      carbsG: c,
      fatG: f,
      time: nowTime,
    });
    setMealName('');
    setKcal('');
    setProt('');
    setCarbs('');
    setFat('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 800 }}>Calorieën & Macro Tracker</h1>
          <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.88rem' }}>
            Automatisch berekend op jouw doel & actueel gewicht ({latestWeight} kg) · Onderhoud ≈ {targets.tdee} kcal
          </p>
        </div>
        <input
          type="date"
          className="input mono"
          style={{ width: 'auto' }}
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
        />
      </div>

      {/* Goal Selector ("Op basis van wat ik wil") */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <Target size={18} color="#fbbf24" />
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>Wat is jouw doel?</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 8, marginBottom: 14 }}>
          {GOALS.map((g) => (
            <button
              key={g.id}
              onClick={() => onUpdateProfile({ goal: g.id })}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: 12,
                border: profile.goal === g.id ? '1.5px solid #fbbf24' : '1px solid rgba(255,255,255,0.08)',
                background: profile.goal === g.id ? 'rgba(245, 158, 11, 0.14)' : '#0b0d12',
                color: '#f4f5f7',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: profile.goal === g.id ? '#fde68a' : '#f4f5f7' }}>
                {g.label}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: 3 }}>{g.desc}</div>
            </button>
          ))}
        </div>

        {profile.goal === 'custom' ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            <div>
              <label style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Doel kcal</label>
              <input
                type="number"
                className="input mono"
                value={profile.customCalories ?? targets.targetKcal}
                onChange={(e) => onUpdateProfile({ customCalories: parseInt(e.target.value, 10) || 2500 })}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Eiwit (g)</label>
              <input
                type="number"
                className="input mono"
                value={profile.customProteinG ?? targets.targetP}
                onChange={(e) => onUpdateProfile({ customProteinG: parseInt(e.target.value, 10) || 180 })}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Koolhydr. (g)</label>
              <input
                type="number"
                className="input mono"
                value={profile.customCarbsG ?? targets.targetC}
                onChange={(e) => onUpdateProfile({ customCarbsG: parseInt(e.target.value, 10) || 280 })}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Vet (g)</label>
              <input
                type="number"
                className="input mono"
                value={profile.customFatG ?? targets.targetF}
                onChange={(e) => onUpdateProfile({ customFatG: parseInt(e.target.value, 10) || 70 })}
              />
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
            <div>
              <label style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Activiteitsniveau</label>
              <select
                className="input"
                value={profile.activityMultiplier}
                onChange={(e) => onUpdateProfile({ activityMultiplier: Number(e.target.value) })}
              >
                <option value={1.375}>Licht actief (2–3x gym)</option>
                <option value={1.55}>Gemiddeld actief (4–5x gym)</option>
                <option value={1.725}>Zeer actief (6x gym + stappen)</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Eiwitdoel (g / kg)</label>
              <select
                className="input mono"
                value={profile.proteinPerKg}
                onChange={(e) => onUpdateProfile({ proteinPerKg: Number(e.target.value) })}
              >
                <option value={1.8}>1.8 g/kg</option>
                <option value={2.0}>2.0 g/kg (Aanbevolen)</option>
                <option value={2.2}>2.2 g/kg (Hoog)</option>
                <option value={2.4}>2.4 g/kg (Cut maximaal)</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Daily Budget Overview */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={20} color="#38bdf8" />
            <div>
              <div style={{ fontSize: '0.76rem', color: '#9ca3af' }}>Dagelijks Budget ({selectedDate})</div>
              <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 800 }}>
                {totals.calories} <span style={{ color: '#6b7280', fontSize: '0.95rem' }}>/ {targets.targetKcal} kcal</span>
              </div>
            </div>
          </div>
          <span className={`badge mono ${remainingKcal >= 0 ? 'badge-emerald' : 'badge-rose'}`} style={{ fontSize: '0.82rem', padding: '6px 12px' }}>
            {remainingKcal >= 0 ? `${remainingKcal} kcal over` : `${Math.abs(remainingKcal)} kcal erboven`}
          </span>
        </div>

        {/* Main Calorie Progress Bar */}
        <div style={{ height: 10, borderRadius: 99, background: '#181c27', overflow: 'hidden', marginBottom: 16 }}>
          <div
            style={{
              width: `${Math.min(100, Math.round((totals.calories / targets.targetKcal) * 100))}%`,
              height: '100%',
              background: remainingKcal >= 0 ? 'linear-gradient(90deg, #0284c7, #38bdf8)' : '#f43f5e',
              borderRadius: 99,
              transition: 'width 0.25s ease',
            }}
          />
        </div>

        {/* 3 Macro Bars */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {[
            { label: 'Eiwitten', val: totals.proteinG, target: targets.targetP, color: '#34d399' },
            { label: 'Koolhydraten', val: totals.carbsG, target: targets.targetC, color: '#38bdf8' },
            { label: 'Vetten', val: totals.fatG, target: targets.targetF, color: '#fbbf24' },
          ].map((m) => (
            <div key={m.label} style={{ background: '#0b0d12', padding: '10px 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ fontSize: '0.74rem', color: '#9ca3af' }}>{m.label}</div>
              <div className="mono" style={{ fontSize: '1rem', fontWeight: 800, margin: '3px 0 6px' }}>
                {m.val}g <span style={{ color: '#6b7280', fontSize: '0.76rem' }}>/ {m.target}g</span>
              </div>
              <div style={{ height: 6, borderRadius: 99, background: '#181c27', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.min(100, Math.round((m.val / Math.max(1, m.target)) * 100))}%`,
                    height: '100%',
                    background: m.color,
                    borderRadius: 99,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Presets & Manual Logger */}
      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Utensils size={17} color="#34d399" />
            <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Maaltijd Loggen</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
            <input
              className="input"
              placeholder="Naam maaltijd (bijv. Kip & Pasta)"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
            />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
              <input type="number" className="input mono" placeholder="kcal" value={kcal} onChange={(e) => setKcal(e.target.value)} />
              <input type="number" className="input mono" placeholder="E (g)" value={prot} onChange={(e) => setProt(e.target.value)} />
              <input type="number" className="input mono" placeholder="K (g)" value={carbs} onChange={(e) => setCarbs(e.target.value)} />
              <input type="number" className="input mono" placeholder="V (g)" value={fat} onChange={(e) => setFat(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={handleManualAdd} disabled={!mealName.trim()}>
              <Plus size={16} /> Toevoegen aan daglog
            </button>
          </div>

          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9ca3af', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
            <Sparkles size={13} color="#fbbf24" /> 1-TIK SNELLE MAALTIJDEN
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {QUICK_MEALS.map((qm) => (
              <button
                key={qm.name}
                className="btn btn-ghost btn-sm"
                style={{ justifyContent: 'space-between', width: '100%' }}
                onClick={() =>
                  onAddFood({
                    date: selectedDate,
                    ...qm,
                    time: new Date().toTimeString().slice(0, 5),
                  })
                }
              >
                <span style={{ textAlign: 'left' }}>{qm.name}</span>
                <span className="mono" style={{ color: '#7dd3fc', flexShrink: 0 }}>
                  {qm.calories} kcal · {qm.proteinG}g E
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 style={{ margin: '0 0 12px', fontSize: '1rem', fontWeight: 700 }}>
            Gelogd op {selectedDate} ({dayLogs.length})
          </h2>
          {dayLogs.length === 0 ? (
            <div style={{ color: '#6b7280', fontSize: '0.86rem', padding: '24px 0', textAlign: 'center' }}>
              Nog geen maaltijden gelogd voor deze dag.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {dayLogs.map((entry) => (
                <div
                  key={entry.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: '#0b0d12',
                    border: '1px solid rgba(255,255,255,0.06)',
                    gap: 8,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{entry.name}</div>
                    <div className="mono" style={{ fontSize: '0.73rem', color: '#9ca3af', marginTop: 2 }}>
                      {entry.time} · E {entry.proteinG}g · K {entry.carbsG}g · V {entry.fatG}g
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-blue mono">{entry.calories} kcal</span>
                    <button
                      className="btn btn-ghost btn-icon"
                      style={{ width: 32, height: 32, minHeight: 32 }}
                      onClick={() => onDeleteFood(entry.id)}
                      aria-label="Verwijder maaltijd"
                    >
                      <Trash2 size={14} color="#fb7185" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
