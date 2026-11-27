import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Utensils,
  Flame,
  Plus,
  Trash2,
  Target,
  Sparkles,
  Star,
  Copy,
  Sliders,
  ChevronDown,
  ChevronUp,
  Download,
  Upload,
  RotateCcw,
  AlertTriangle,
  X,
  Edit2,
  Check,
  Calendar,
} from 'lucide-react';
import {
  BodyMeasurement,
  FavoriteMeal,
  FoodLogEntry,
  MacroTargetRange,
  MealType,
  NutritionGoalType,
  NutritionProfile,
  NutritionState,
} from '../types';
import { parseFoodNaturalLanguage } from '../utils/nutritionParser';

interface Props {
  nutrition: NutritionState;
  measurements: BodyMeasurement[];
  onUpdateProfile: (patch: Partial<NutritionProfile>) => void;
  onUpdateTargetRange?: (patch: Partial<MacroTargetRange>) => void;
  onAddFood: (entry: Omit<FoodLogEntry, 'id'>) => void;
  onUpdateFood?: (entry: FoodLogEntry) => void;
  onDeleteFood: (id: string) => void;
  onDeleteMealGroup?: (mealType: string, date: string) => void;
  onRestoreFoods?: (entries: FoodLogEntry[]) => void;
  onAddFavorite?: (fav: Omit<FavoriteMeal, 'id'>) => void;
  onDeleteFavorite?: (id: string) => void;
  onCopyDayLogs?: (fromDate: string, toDate: string) => void;
  onImportNutritionState?: (imported: NutritionState) => void;
}

const GOALS: { id: NutritionGoalType; label: string; delta: number; desc: string }[] = [
  { id: 'lean_bulk', label: 'Lean Bulk', delta: 250, desc: '+250 kcal · Spieropbouw met minimaal vet' },
  { id: 'bulk', label: 'Bulk', delta: 450, desc: '+450 kcal · Maximale kracht & massa' },
  { id: 'maintenance', label: 'Onderhoud / Recomp', delta: 0, desc: '0 kcal · Gewicht behouden & sterker worden' },
  { id: 'cut', label: 'Cut (Vetverlies)', delta: -450, desc: '-450 kcal · ~0,4 kg/wk droogtrainen' },
  { id: 'aggressive_cut', label: 'Agressieve Cut', delta: -650, desc: '-650 kcal · Snel vetverlies (hoog eiwit)' },
  { id: 'custom', label: 'Eigen Doel', delta: 0, desc: 'Stel je eigen kcal & macro-doelen in' },
];

const MEAL_TYPES: MealType[] = ['Ontbijt', 'Lunch', 'Diner', 'Snack / Shake', 'Pre/Post Workout'];

export const NutritionView: React.FC<Props> = ({
  nutrition,
  measurements,
  onUpdateProfile,
  onUpdateTargetRange,
  onAddFood,
  onUpdateFood,
  onDeleteFood,
  onDeleteMealGroup,
  onRestoreFoods,
  onAddFavorite,
  onDeleteFavorite,
  onCopyDayLogs,
  onImportNutritionState,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);

  // Invoer & Live Parser State
  const [inputQuery, setInputQuery] = useState('');
  const [selectedMealType, setSelectedMealType] = useState<MealType>('Ontbijt');
  const [manualKcal, setManualKcal] = useState<string>('');
  const [manualProt, setManualProt] = useState<string>('');
  const [manualCarbs, setManualCarbs] = useState<string>('');
  const [manualFat, setManualFat] = useState<string>('');
  const [isManuallyAdjusted, setIsManuallyAdjusted] = useState(false);

  // Live Auto-calculated Preview
  const parsedPreview = useMemo(() => {
    if (!inputQuery.trim()) return null;
    return parseFoodNaturalLanguage(inputQuery);
  }, [inputQuery]);

  // Sync handmatige velden met live parser tenzij gebruiker handmatig overrulet
  useEffect(() => {
    if (parsedPreview && !isManuallyAdjusted) {
      setManualKcal(String(parsedPreview.calories));
      setManualProt(String(parsedPreview.proteinG));
      setManualCarbs(String(parsedPreview.carbsG));
      setManualFat(String(parsedPreview.fatG));
    } else if (!inputQuery.trim() && !isManuallyAdjusted) {
      setManualKcal('');
      setManualProt('');
      setManualCarbs('');
      setManualFat('');
    }
  }, [parsedPreview, isManuallyAdjusted, inputQuery]);

  // Editing existing log
  const [editingItem, setEditingItem] = useState<FoodLogEntry | null>(null);

  // Delete Confirmation Modal State
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    type: 'single' | 'split';
    title: string;
    description: string;
    itemsToDelete: FoodLogEntry[];
  }>({
    isOpen: false,
    type: 'single',
    title: '',
    description: '',
    itemsToDelete: [],
  });

  // Undo Toast State
  const [undoToast, setUndoToast] = useState<{
    visible: boolean;
    message: string;
    deletedItems: FoodLogEntry[];
  }>({
    visible: false,
    message: '',
    deletedItems: [],
  });

  const undoTimerRef = useRef<any>(null);

  // Favorites & Scaling state
  const [scalingModal, setScalingModal] = useState<{
    isOpen: boolean;
    item: FavoriteMeal | null;
    scaleMultiplier: number;
  }>({
    isOpen: false,
    item: null,
    scaleMultiplier: 1.0,
  });

  // Copy Previous Day Modal State
  const [copyModalOpen, setCopyModalOpen] = useState(false);
  const [copySourceDate, setCopySourceDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  });

  // Inklapbare doelen / geavanceerd paneel
  const [showGoalSettings, setShowGoalSettings] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const latestWeight = measurements.length > 0 ? measurements[measurements.length - 1].weightKg : 83.5;
  const { profile, targetRange } = nutrition;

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
    const protFactor =
      profile.goal === 'cut' || profile.goal === 'aggressive_cut'
        ? Math.max(2.2, profile.proteinPerKg)
        : profile.proteinPerKg;
    const targetP = Math.round(latestWeight * protFactor);
    const targetF = Math.round((targetKcal * profile.fatPct) / 9);
    const targetC = Math.max(50, Math.round((targetKcal - targetP * 4 - targetF * 9) / 4));
    return { tdee, targetKcal, targetP, targetC, targetF };
  }, [latestWeight, profile]);

  // Logs voor de geselecteerde dag
  const dayLogs = useMemo(
    () => nutrition.logs.filter((l) => l.date === selectedDate),
    [nutrition.logs, selectedDate]
  );

  // Splits / Meals groepering
  const groupedMeals = useMemo(() => {
    const groups: Record<MealType, FoodLogEntry[]> = {
      Ontbijt: [],
      Lunch: [],
      Diner: [],
      'Snack / Shake': [],
      'Pre/Post Workout': [],
    };
    for (const log of dayLogs) {
      const type = (log.mealType as MealType) || 'Snack / Shake';
      if (groups[type]) {
        groups[type].push(log);
      } else {
        groups['Snack / Shake'].push(log);
      }
    }
    return groups;
  }, [dayLogs]);

  // Dagtotalen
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

  // Resterende macro's
  const remaining = {
    calories: targets.targetKcal - totals.calories,
    proteinG: targets.targetP - totals.proteinG,
    carbsG: targets.targetC - totals.carbsG,
    fatG: targets.targetF - totals.fatG,
  };

  // 7-daags Weekgemiddelde berekenen
  const weeklyStats = useMemo(() => {
    const dates: string[] = [];
    const baseDate = new Date(selectedDate);
    for (let i = 6; i >= 0; i--) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() - i);
      dates.push(d.toISOString().slice(0, 10));
    }

    const daySummaries = dates.map((d) => {
      const logs = nutrition.logs.filter((l) => l.date === d);
      const cals = logs.reduce((sum, l) => sum + l.calories, 0);
      const prot = logs.reduce((sum, l) => sum + l.proteinG, 0);
      const carbs = logs.reduce((sum, l) => sum + l.carbsG, 0);
      const fat = logs.reduce((sum, l) => sum + l.fatG, 0);
      return { date: d, count: logs.length, cals, prot, carbs, fat };
    });

    const activeDays = daySummaries.filter((d) => d.count > 0);
    const count = Math.max(1, activeDays.length);

    const avgCalories = Math.round(activeDays.reduce((s, d) => s + d.cals, 0) / count);
    const avgProtein = Math.round(activeDays.reduce((s, d) => s + d.prot, 0) / count);
    const avgCarbs = Math.round(activeDays.reduce((s, d) => s + d.carbs, 0) / count);
    const avgFat = Math.round(activeDays.reduce((s, d) => s + d.fat, 0) / count);

    return {
      activeDayCount: activeDays.length,
      avgCalories,
      avgProtein,
      avgCarbs,
      avgFat,
      daySummaries,
    };
  }, [nutrition.logs, selectedDate]);

  // Eten toevoegen
  const handleAddFoodSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputQuery.trim()) return;

    const p = parseFloat(manualProt) || 0;
    const c = parseFloat(manualCarbs) || 0;
    const f = parseFloat(manualFat) || 0;
    const cal = parseFloat(manualKcal) || Math.round(p * 4 + c * 4 + f * 9);
    const nowTime = new Date().toTimeString().slice(0, 5);

    onAddFood({
      date: selectedDate,
      name: inputQuery.trim(),
      calories: Math.round(cal),
      proteinG: Math.round(p * 10) / 10,
      carbsG: Math.round(c * 10) / 10,
      fatG: Math.round(f * 10) / 10,
      time: nowTime,
      mealType: selectedMealType,
    });

    setInputQuery('');
    setManualKcal('');
    setManualProt('');
    setManualCarbs('');
    setManualFat('');
    setIsManuallyAdjusted(false);
  };

  // Bewerkte item opslaan
  const handleSaveEdit = () => {
    if (!editingItem) return;
    onUpdateFood?.(editingItem);
    setEditingItem(null);
  };

  // Bevestigde Verwijdering starten
  const triggerDeleteConfirm = (type: 'single' | 'split', title: string, items: FoodLogEntry[]) => {
    const totalCals = items.reduce((s, i) => s + i.calories, 0);
    const totalProt = items.reduce((s, i) => s + i.proteinG, 0);
    setDeleteConfirmation({
      isOpen: true,
      type,
      title: type === 'split' ? `Split "${title}" verwijderen?` : `"${title}" verwijderen?`,
      description: `Weet je zeker dat je ${type === 'split' ? `alle ${items.length} items uit deze split` : 'dit item'} wilt verwijderen? Hiermee vervalt ${totalCals} kcal en ${totalProt}g eiwit uit je dagtotaal.`,
      itemsToDelete: items,
    });
  };

  const executeConfirmedDelete = () => {
    const { itemsToDelete, title } = deleteConfirmation;
    if (itemsToDelete.length === 0) return;

    itemsToDelete.forEach((item) => onDeleteFood(item.id));
    setDeleteConfirmation({ isOpen: false, type: 'single', title: '', description: '', itemsToDelete: [] });

    // Toast met Undo optie
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    const toastItemName = deleteConfirmation.type === 'split' ? `Split "${title}"` : `"${title}"`;
    setUndoToast({
      visible: true,
      message: `${toastItemName} verwijderd`,
      deletedItems: itemsToDelete,
    });

    undoTimerRef.current = setTimeout(() => {
      setUndoToast({ visible: false, message: '', deletedItems: [] });
    }, 6000);
  };

  // Undo Verwijdering
  const handleUndo = () => {
    if (undoToast.deletedItems.length > 0 && onRestoreFoods) {
      onRestoreFoods(undoToast.deletedItems);
    }
    setUndoToast({ visible: false, message: '', deletedItems: [] });
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  };

  // Opslaan als favoriet
  const handleSaveAsFavorite = (name: string, cal: number, p: number, c: number, f: number, mType?: MealType) => {
    if (!onAddFavorite) return;
    onAddFavorite({
      name,
      calories: cal,
      proteinG: p,
      carbsG: c,
      fatG: f,
      basePortion: 1,
      portionUnit: 'portie',
      mealType: mType,
    });
  };

  // Favoriet toevoegen met schaling
  const handleApplyScaledFavorite = () => {
    const { item, scaleMultiplier } = scalingModal;
    if (!item) return;

    const mult = Math.max(0.1, scaleMultiplier);
    const nowTime = new Date().toTimeString().slice(0, 5);

    onAddFood({
      date: selectedDate,
      name: mult === 1 ? item.name : `${item.name} (${mult}x)`,
      calories: Math.round(item.calories * mult),
      proteinG: Math.round(item.proteinG * mult * 10) / 10,
      carbsG: Math.round(item.carbsG * mult * 10) / 10,
      fatG: Math.round(item.fatG * mult * 10) / 10,
      time: nowTime,
      mealType: item.mealType || selectedMealType,
    });

    setScalingModal({ isOpen: false, item: null, scaleMultiplier: 1.0 });
  };

  // Kopieer eerdere dag naar vandaag
  const handleExecuteCopyDay = () => {
    if (!onCopyDayLogs) return;
    onCopyDayLogs(copySourceDate, selectedDate);
    setCopyModalOpen(false);
  };

  // Export / Import Handlers (JSON & CSV)
  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(nutrition, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apexlift_nutrition_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    const headers = ['date', 'time', 'mealType', 'name', 'calories', 'proteinG', 'carbsG', 'fatG'];
    const rows = nutrition.logs.map((l) => [
      l.date,
      l.time,
      l.mealType || '',
      `"${l.name.replace(/"/g, '""')}"`,
      l.calories,
      l.proteinG,
      l.carbsG,
      l.fatG,
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apexlift_food_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportNutritionState) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = String(event.target?.result || '');
        if (file.name.endsWith('.json')) {
          const parsed = JSON.parse(text) as NutritionState;
          if (parsed && Array.isArray(parsed.logs)) {
            onImportNutritionState(parsed);
            setShowBackupModal(false);
          }
        } else if (file.name.endsWith('.csv')) {
          // Parse CSV back into FoodLogEntry[]
          const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
          if (lines.length > 1) {
            const importedLogs: FoodLogEntry[] = [];
            for (let i = 1; i < lines.length; i++) {
              const cols = lines[i].split(',');
              if (cols.length >= 8) {
                importedLogs.push({
                  id: `csv-log-${Date.now()}-${i}`,
                  date: cols[0].trim(),
                  time: cols[1].trim(),
                  mealType: (cols[2].trim() as MealType) || undefined,
                  name: cols[3].replace(/^"|"$/g, '').trim(),
                  calories: parseInt(cols[4], 10) || 0,
                  proteinG: parseFloat(cols[5]) || 0,
                  carbsG: parseFloat(cols[6]) || 0,
                  fatG: parseFloat(cols[7]) || 0,
                });
              }
            }
            onImportNutritionState({
              ...nutrition,
              logs: [...nutrition.logs, ...importedLogs],
            });
            setShowBackupModal(false);
          }
        }
      } catch {
        alert('Ongeldig backup-bestand. Controleer het bestandformaat.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Undo Toast Notification */}
      {undoToast.visible && (
        <div
          style={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 999,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            background: '#151924',
            border: '1px solid rgba(251, 191, 36, 0.4)',
            color: '#f4f5f7',
            padding: '12px 18px',
            borderRadius: 14,
            boxShadow: '0 12px 36px rgba(0,0,0,0.65)',
            animation: 'slideUpToast 0.25s ease-out',
          }}
        >
          <span style={{ fontSize: '0.88rem' }}>{undoToast.message}</span>
          <button
            className="btn btn-sm btn-gold"
            onClick={handleUndo}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', fontSize: '0.8rem' }}
          >
            <RotateCcw size={13} /> Ongedaan maken
          </button>
        </div>
      )}

      {/* Top Header Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.5rem', fontWeight: 800 }}>Calorieën & Macro Tracker</h1>
          <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.88rem' }}>
            Slimme macroberekening, portieschaling, splits & weekprogressie
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: '#0b0d12', padding: '4px 8px', borderRadius: 10, border: '1px solid var(--border-subtle)' }}>
            <Calendar size={15} color="#38bdf8" />
            <input
              type="date"
              className="mono"
              style={{ background: 'transparent', border: 'none', color: '#f4f5f7', fontSize: '0.88rem', outline: 'none' }}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>

          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setCopyModalOpen(true)}
            title="Kopieer maaltijden van een eerdere dag"
          >
            <Copy size={14} /> Kopieer dag
          </button>

          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setShowBackupModal(true)}
            title="Export & Back-up (JSON / CSV)"
          >
            <Download size={14} /> Back-up
          </button>
        </div>
      </div>

      {/* 4. Dagdoelen, Resterende Macro's & 7-Daags Weekgemiddelde Overzicht */}
      <div className="card" style={{ padding: '16px 18px' }}>
        {/* Header row: Doel + Kcal resterend */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 38,
                height: 38,
                borderRadius: 10,
                background: 'rgba(56, 189, 248, 0.14)',
                color: '#38bdf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Flame size={20} />
            </div>
            <div>
              <div style={{ fontSize: '0.74rem', color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Dagbudget ({selectedDate === today ? 'Vandaag' : selectedDate})
              </div>
              <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 800 }}>
                {totals.calories}{' '}
                <span style={{ color: '#6b7280', fontSize: '0.92rem', fontWeight: 500 }}>
                  / {targets.targetKcal} kcal
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              className={`badge mono ${remaining.calories >= 0 ? 'badge-emerald' : 'badge-rose'}`}
              style={{ fontSize: '0.84rem', padding: '6px 12px' }}
            >
              {remaining.calories >= 0
                ? `${remaining.calories} kcal over`
                : `${Math.abs(remaining.calories)} kcal over budget`}
            </span>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setShowGoalSettings(!showGoalSettings)}
              style={{ gap: 5 }}
            >
              <Sliders size={14} /> Doelen aanpassen {showGoalSettings ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>

        {/* Minimalistische Hoofd Calorie Voortgangsbalk */}
        <div style={{ height: 8, borderRadius: 99, background: '#181c27', overflow: 'hidden', marginBottom: 16 }}>
          <div
            style={{
              width: `${Math.min(100, Math.round((totals.calories / Math.max(1, targets.targetKcal)) * 100))}%`,
              height: '100%',
              background: remaining.calories >= 0 ? 'linear-gradient(90deg, #0284c7, #38bdf8)' : '#f43f5e',
              borderRadius: 99,
              transition: 'width 0.25s ease',
            }}
          />
        </div>

        {/* 3 Macro Cards (Gegeten vs Over) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          {[
            {
              label: 'Eiwitten',
              consumed: totals.proteinG,
              target: targets.targetP,
              rem: remaining.proteinG,
              color: '#34d399',
              minTarget: targetRange?.minProteinG,
            },
            {
              label: 'Koolhydraten',
              consumed: totals.carbsG,
              target: targets.targetC,
              rem: remaining.carbsG,
              color: '#38bdf8',
              minTarget: targetRange?.minCarbsG,
            },
            {
              label: 'Vetten',
              consumed: totals.fatG,
              target: targets.targetF,
              rem: remaining.fatG,
              color: '#fbbf24',
              minTarget: targetRange?.minFatG,
            },
          ].map((m) => {
            const pct = Math.min(100, Math.round((m.consumed / Math.max(1, m.target)) * 100));
            return (
              <div
                key={m.label}
                style={{
                  background: '#090b10',
                  padding: '11px 13px',
                  borderRadius: 12,
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                  <span style={{ fontSize: '0.74rem', color: '#9ca3af', fontWeight: 600 }}>{m.label}</span>
                  <span
                    className="mono"
                    style={{ fontSize: '0.72rem', color: m.rem >= 0 ? '#9ca3af' : '#fb7185' }}
                  >
                    {m.rem >= 0 ? `${m.rem}g over` : `+${Math.abs(m.rem)}g`}
                  </span>
                </div>
                <div className="mono" style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: 6 }}>
                  {m.consumed}g{' '}
                  <span style={{ color: '#6b7280', fontSize: '0.76rem', fontWeight: 500 }}>
                    / {m.target}g
                  </span>
                </div>
                <div style={{ height: 6, borderRadius: 99, background: '#181c27', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: m.color,
                      borderRadius: 99,
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>
                {m.minTarget && (
                  <div style={{ fontSize: '0.66rem', color: '#6b7280', marginTop: 4 }}>
                    Min. ondergrens: {m.minTarget}g {m.consumed >= m.minTarget ? '✓' : ''}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* 7-daags Weekgemiddelde Sectie */}
        <div
          style={{
            marginTop: 16,
            paddingTop: 14,
            borderTop: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.78rem', color: '#9ca3af', fontWeight: 600 }}>
              7-daags weekgemiddelde ({weeklyStats.activeDayCount} dagen gelogd):
            </span>
          </div>

          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }} className="mono">
            <span style={{ fontSize: '0.8rem', color: '#f4f5f7' }}>
              <strong>{weeklyStats.avgCalories}</strong> <span style={{ color: '#6b7280' }}>kcal/dag</span>
            </span>
            <span style={{ fontSize: '0.8rem', color: '#34d399' }}>
              <strong>{weeklyStats.avgProtein}g</strong> <span style={{ color: '#6b7280' }}>eiwit</span>
            </span>
            <span style={{ fontSize: '0.8rem', color: '#38bdf8' }}>
              <strong>{weeklyStats.avgCarbs}g</strong> <span style={{ color: '#6b7280' }}>koolh.</span>
            </span>
            <span style={{ fontSize: '0.8rem', color: '#fbbf24' }}>
              <strong>{weeklyStats.avgFat}g</strong> <span style={{ color: '#6b7280' }}>vet</span>
            </span>
          </div>
        </div>

        {/* Uitklapbare Doelen & Bereik Editor */}
        {showGoalSettings && (
          <div
            style={{
              marginTop: 16,
              paddingTop: 16,
              borderTop: '1px solid rgba(255,255,255,0.08)',
              animation: 'fadeIn 0.2s ease',
            }}
          >
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 10, color: '#fbbf24' }}>
              Doelstelling & Minimum/Maximum Bereik Instellen
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, marginBottom: 14 }}>
              {GOALS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => onUpdateProfile({ goal: g.id })}
                  style={{
                    textAlign: 'left',
                    padding: '8px 10px',
                    borderRadius: 10,
                    border: profile.goal === g.id ? '1.5px solid #fbbf24' : '1px solid rgba(255,255,255,0.08)',
                    background: profile.goal === g.id ? 'rgba(245, 158, 11, 0.14)' : '#0b0d12',
                    color: '#f4f5f7',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.82rem', color: profile.goal === g.id ? '#fde68a' : '#f4f5f7' }}>
                    {g.label}
                  </div>
                  <div style={{ fontSize: '0.68rem', color: '#9ca3af', marginTop: 2 }}>{g.desc}</div>
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
              <div>
                <label style={{ fontSize: '0.72rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>
                  Minimale Kcal Ondergrens
                </label>
                <input
                  type="number"
                  className="input mono"
                  placeholder="Bijv. 2500"
                  value={targetRange?.minCalories ?? ''}
                  onChange={(e) =>
                    onUpdateTargetRange?.({ minCalories: parseInt(e.target.value, 10) || undefined })
                  }
                />
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>
                  Minimaal Eiwitdoel (g)
                </label>
                <input
                  type="number"
                  className="input mono"
                  placeholder="Bijv. 160"
                  value={targetRange?.minProteinG ?? ''}
                  onChange={(e) =>
                    onUpdateTargetRange?.({ minProteinG: parseInt(e.target.value, 10) || undefined })
                  }
                />
              </div>
              <div>
                <label style={{ fontSize: '0.72rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>
                  Eiwit per kg ({profile.proteinPerKg} g/kg)
                </label>
                <select
                  className="input mono"
                  value={profile.proteinPerKg}
                  onChange={(e) => onUpdateProfile({ proteinPerKg: Number(e.target.value) })}
                >
                  <option value={1.8}>1.8 g/kg</option>
                  <option value={2.0}>2.0 g/kg (Standaard)</option>
                  <option value={2.2}>2.2 g/kg (Hoog)</option>
                  <option value={2.4}>2.4 g/kg (Droogtrainen)</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 1. Automatische macroberekening bij het invoeren van eten */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Utensils size={18} color="#34d399" />
            <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
              Maaltijd Invoeren & Automatische Berekening
            </h2>
          </div>
          <span className="badge badge-muted mono" style={{ fontSize: '0.72rem' }}>
            Natuurlijke taal parser actief
          </span>
        </div>

        <form onSubmit={handleAddFoodSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Split / Meal Type Selector */}
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {MEAL_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                className={`btn btn-sm ${selectedMealType === t ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setSelectedMealType(t)}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Text Input */}
          <div style={{ position: 'relative' }}>
            <input
              className="input"
              style={{ fontSize: '1rem', padding: '12px 14px' }}
              placeholder='Typ bijv. "200g havermout" of "2 eieren en 1 banaan" of "150g kipfilet met 75g rijst"...'
              value={inputQuery}
              onChange={(e) => {
                setInputQuery(e.target.value);
                setIsManuallyAdjusted(false);
              }}
              autoFocus
            />
          </div>

          {/* Live Preview Card */}
          {parsedPreview && parsedPreview.recognizedItems.length > 0 && (
            <div
              style={{
                background: 'rgba(56, 189, 248, 0.08)',
                border: '1px solid rgba(56, 189, 248, 0.28)',
                borderRadius: 12,
                padding: '10px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                <span style={{ fontSize: '0.76rem', color: '#7dd3fc', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Sparkles size={14} /> Automatisch herkend:
                </span>
                <span style={{ fontSize: '0.72rem', color: '#9ca3af' }}>
                  {parsedPreview.confidence === 'exact' ? '100% database match' : 'Schatting op basis van portie'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {parsedPreview.recognizedItems.map((item, idx) => (
                  <span key={idx} className="badge badge-muted" style={{ fontSize: '0.75rem', padding: '4px 8px' }}>
                    {item.unit} {item.name} ({item.calories} kcal)
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Handmatig Aanpasbare Macro Velden (vóór het opslaan) */}
          <div>
            <div style={{ fontSize: '0.74rem', color: '#9ca3af', marginBottom: 5 }}>
              Berekende waarden (direct handmatig aanpasbaar):
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
              <div>
                <label style={{ fontSize: '0.68rem', color: '#6b7280', display: 'block', marginBottom: 2 }}>Kcal</label>
                <input
                  type="number"
                  className="input mono"
                  placeholder="kcal"
                  value={manualKcal}
                  onChange={(e) => {
                    setManualKcal(e.target.value);
                    setIsManuallyAdjusted(true);
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.68rem', color: '#6b7280', display: 'block', marginBottom: 2 }}>Eiwit (g)</label>
                <input
                  type="number"
                  step="0.5"
                  className="input mono"
                  placeholder="E (g)"
                  value={manualProt}
                  onChange={(e) => {
                    setManualProt(e.target.value);
                    setIsManuallyAdjusted(true);
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.68rem', color: '#6b7280', display: 'block', marginBottom: 2 }}>Koolh (g)</label>
                <input
                  type="number"
                  step="0.5"
                  className="input mono"
                  placeholder="K (g)"
                  value={manualCarbs}
                  onChange={(e) => {
                    setManualCarbs(e.target.value);
                    setIsManuallyAdjusted(true);
                  }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.68rem', color: '#6b7280', display: 'block', marginBottom: 2 }}>Vet (g)</label>
                <input
                  type="number"
                  step="0.5"
                  className="input mono"
                  placeholder="V (g)"
                  value={manualFat}
                  onChange={(e) => {
                    setManualFat(e.target.value);
                    setIsManuallyAdjusted(true);
                  }}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={!inputQuery.trim() && !manualKcal}
            >
              <Plus size={16} /> Toevoegen aan {selectedMealType}
            </button>
            {inputQuery.trim() && (
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() =>
                  handleSaveAsFavorite(
                    inputQuery.trim(),
                    parseFloat(manualKcal) || 0,
                    parseFloat(manualProt) || 0,
                    parseFloat(manualCarbs) || 0,
                    parseFloat(manualFat) || 0,
                    selectedMealType
                  )
                }
                title="Sla deze maaltijd op als favoriet"
              >
                <Star size={16} color="#fbbf24" /> Bewaar als favoriet
              </button>
            )}
          </div>
        </form>
      </div>

      {/* 3. Sneller Invoeren: Favorieten & Porties Schalen */}
      {nutrition.favorites && nutrition.favorites.length > 0 && (
        <div className="card" style={{ padding: '14px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Star size={16} color="#fbbf24" />
              <h3 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700 }}>
                Favorieten & Vaste Combinaties ({nutrition.favorites.length})
              </h3>
            </div>
            <span style={{ fontSize: '0.72rem', color: '#9ca3af' }}>Klik om porties te schalen en toe te voegen</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 8 }}>
            {nutrition.favorites.map((fav) => (
              <div
                key={fav.id}
                style={{
                  background: '#0b0d12',
                  border: '1px solid rgba(255,255,255,0.06)',
                  borderRadius: 12,
                  padding: '9px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div
                  style={{ cursor: 'pointer', flex: 1, minWidth: 0 }}
                  onClick={() => setScalingModal({ isOpen: true, item: fav, scaleMultiplier: 1.0 })}
                >
                  <div style={{ fontWeight: 600, fontSize: '0.84rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {fav.name}
                  </div>
                  <div className="mono" style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: 2 }}>
                    {fav.calories} kcal · {fav.proteinG}g E · {fav.carbsG}g K · {fav.fatG}g V
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                    onClick={() => setScalingModal({ isOpen: true, item: fav, scaleMultiplier: 1.0 })}
                  >
                    Schaal
                  </button>
                  {onDeleteFavorite && (
                    <button
                      className="btn btn-ghost btn-icon"
                      style={{ width: 28, height: 28, minHeight: 28 }}
                      onClick={() => onDeleteFavorite(fav.id)}
                      title="Verwijder favoriet"
                    >
                      <Trash2 size={13} color="#6b7280" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Splits / Maaltijden Overzicht met Verwijder-bevestiging & Inline Editing */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
            Maaltijden & Splits ({dayLogs.length} items op {selectedDate})
          </h2>
          <span className="mono" style={{ fontSize: '0.82rem', color: '#9ca3af' }}>
            Totaal: {totals.calories} kcal · {totals.proteinG}g E
          </span>
        </div>

        {dayLogs.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '32px 16px', color: '#6b7280' }}>
            Nog geen items gelogd voor {selectedDate}. Typ een maaltijd hierboven of kopieer van gisteren!
          </div>
        ) : (
          (Object.keys(groupedMeals) as MealType[]).map((mType) => {
            const items = groupedMeals[mType];
            if (items.length === 0) return null;

            const splitCals = items.reduce((s, i) => s + i.calories, 0);
            const splitProt = items.reduce((s, i) => s + i.proteinG, 0);

            return (
              <div key={mType} className="card" style={{ padding: '14px 16px' }}>
                {/* Split Header met Verwijderknop voor complete split */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 10,
                    paddingBottom: 8,
                    borderBottom: '1px solid rgba(255,255,255,0.06)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 800, fontSize: '0.98rem' }}>{mType}</span>
                    <span className="badge badge-muted mono" style={{ fontSize: '0.72rem' }}>
                      {items.length} {items.length === 1 ? 'item' : 'items'}
                    </span>
                    <span className="mono" style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                      {splitCals} kcal · {splitProt}g E
                    </span>
                  </div>

                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ color: '#fda4af', padding: '4px 8px', fontSize: '0.72rem' }}
                    onClick={() => triggerDeleteConfirm('split', mType, items)}
                    title={`Verwijder complete split "${mType}"`}
                  >
                    <Trash2 size={13} /> Verwijder split
                  </button>
                </div>

                {/* Items in deze split */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {items.map((entry) => (
                    <div
                      key={entry.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: '#090b10',
                        border: '1px solid rgba(255,255,255,0.04)',
                        gap: 8,
                      }}
                    >
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {entry.name}
                        </div>
                        <div className="mono" style={{ fontSize: '0.72rem', color: '#9ca3af', marginTop: 2 }}>
                          {entry.time} · {entry.proteinG}g E · {entry.carbsG}g K · {entry.fatG}g V
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="badge badge-blue mono">{entry.calories} kcal</span>
                        <button
                          className="btn btn-ghost btn-icon"
                          style={{ width: 30, height: 30, minHeight: 30 }}
                          onClick={() => setEditingItem(entry)}
                          title="Bewerk macro's"
                        >
                          <Edit2 size={13} color="#9ca3af" />
                        </button>
                        <button
                          className="btn btn-ghost btn-icon"
                          style={{ width: 30, height: 30, minHeight: 30 }}
                          onClick={() => triggerDeleteConfirm('single', entry.name, [entry])}
                          title="Verwijder item"
                        >
                          <Trash2 size={13} color="#fb7185" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL 1: Verwijder-bevestiging (Split of Item) */}
      {deleteConfirmation.isOpen && (
        <div className="modal-backdrop" onClick={() => setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }))}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: 'rgba(244, 63, 94, 0.14)',
                  color: '#fb7185',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <AlertTriangle size={22} />
              </div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>{deleteConfirmation.title}</h3>
            </div>

            <p style={{ color: '#9ca3af', fontSize: '0.88rem', lineHeight: 1.5, margin: '0 0 18px' }}>
              {deleteConfirmation.description}
            </p>

            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={() => setDeleteConfirmation((prev) => ({ ...prev, isOpen: false }))}
              >
                Annuleren
              </button>
              <button
                className="btn btn-danger"
                style={{ flex: 1.2 }}
                onClick={executeConfirmedDelete}
                autoFocus
              >
                <Trash2 size={16} /> Ja, verwijderen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: Porties Schalen voor Favoriet */}
      {scalingModal.isOpen && scalingModal.item && (
        <div className="modal-backdrop" onClick={() => setScalingModal({ isOpen: false, item: null, scaleMultiplier: 1.0 })}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Portie Schalen: {scalingModal.item.name}</h3>
              <button
                className="btn btn-ghost btn-icon"
                onClick={() => setScalingModal({ isOpen: false, item: null, scaleMultiplier: 1.0 })}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: '0.78rem', color: '#9ca3af', marginBottom: 8 }}>
                Kies een factor of voer een vermenigvuldiger in:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 10 }}>
                {[0.5, 0.75, 1.0, 1.5, 2.0].map((factor) => (
                  <button
                    key={factor}
                    type="button"
                    className={`btn btn-sm mono ${scalingModal.scaleMultiplier === factor ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setScalingModal((prev) => ({ ...prev, scaleMultiplier: factor }))}
                  >
                    {factor}x
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>Aangepast:</span>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  className="input mono"
                  style={{ width: 100 }}
                  value={scalingModal.scaleMultiplier}
                  onChange={(e) =>
                    setScalingModal((prev) => ({ ...prev, scaleMultiplier: parseFloat(e.target.value) || 1.0 }))
                  }
                />
                <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>x de basisportie</span>
              </div>
            </div>

            {/* Berekende preview */}
            <div
              style={{
                background: '#090b10',
                borderRadius: 12,
                padding: '12px 14px',
                border: '1px solid rgba(255,255,255,0.06)',
                marginBottom: 16,
              }}
              className="mono"
            >
              <div style={{ fontSize: '0.76rem', color: '#9ca3af', marginBottom: 4 }}>Berekende macro&apos;s ({scalingModal.scaleMultiplier}x):</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#38bdf8' }}>
                {Math.round(scalingModal.item.calories * scalingModal.scaleMultiplier)} kcal
              </div>
              <div style={{ fontSize: '0.82rem', color: '#d1d5db', marginTop: 3 }}>
                E: {Math.round(scalingModal.item.proteinG * scalingModal.scaleMultiplier * 10) / 10}g · K:{' '}
                {Math.round(scalingModal.item.carbsG * scalingModal.scaleMultiplier * 10) / 10}g · V:{' '}
                {Math.round(scalingModal.item.fatG * scalingModal.scaleMultiplier * 10) / 10}g
              </div>
            </div>

            <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleApplyScaledFavorite}>
              <Plus size={16} /> Voeg toe aan daglog
            </button>
          </div>
        </div>
      )}

      {/* MODAL 3: Bewerk Log Item (Na het opslaan) */}
      {editingItem && (
        <div className="modal-backdrop" onClick={() => setEditingItem(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Macro&apos;s Aanpassen</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditingItem(null)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              <div>
                <label style={{ fontSize: '0.74rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Naam</label>
                <input
                  className="input"
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                <div>
                  <label style={{ fontSize: '0.7rem', color: '#6b7280', display: 'block', marginBottom: 2 }}>Kcal</label>
                  <input
                    type="number"
                    className="input mono"
                    value={editingItem.calories}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, calories: parseInt(e.target.value, 10) || 0 })
                    }
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', color: '#6b7280', display: 'block', marginBottom: 2 }}>E (g)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="input mono"
                    value={editingItem.proteinG}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, proteinG: parseFloat(e.target.value) || 0 })
                    }
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', color: '#6b7280', display: 'block', marginBottom: 2 }}>K (g)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="input mono"
                    value={editingItem.carbsG}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, carbsG: parseFloat(e.target.value) || 0 })
                    }
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', color: '#6b7280', display: 'block', marginBottom: 2 }}>V (g)</label>
                  <input
                    type="number"
                    step="0.5"
                    className="input mono"
                    value={editingItem.fatG}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, fatG: parseFloat(e.target.value) || 0 })
                    }
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setEditingItem(null)}>
                Annuleren
              </button>
              <button className="btn btn-primary" style={{ flex: 1.2 }} onClick={handleSaveEdit}>
                <Check size={16} /> Wijzigingen opslaan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Kopieer Eerdere Dag */}
      {copyModalOpen && (
        <div className="modal-backdrop" onClick={() => setCopyModalOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Dag Kopiëren</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setCopyModalOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <p style={{ color: '#9ca3af', fontSize: '0.86rem', margin: '0 0 14px' }}>
              Kopieer alle maaltijden van een eerdere datum naar <strong style={{ color: '#f4f5f7' }}>{selectedDate}</strong>:
            </p>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: '0.74rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>
                Bron Datum
              </label>
              <input
                type="date"
                className="input mono"
                value={copySourceDate}
                onChange={(e) => setCopySourceDate(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setCopyModalOpen(false)}>
                Annuleren
              </button>
              <button className="btn btn-primary" style={{ flex: 1.4 }} onClick={handleExecuteCopyDay}>
                <Copy size={15} /> Kopieer naar {selectedDate}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Backup Export & Import (JSON / CSV) */}
      {showBackupModal && (
        <div className="modal-backdrop" onClick={() => setShowBackupModal(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Data Export & Back-up</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowBackupModal(false)}>
                <X size={16} />
              </button>
            </div>

            <p style={{ color: '#9ca3af', fontSize: '0.86rem', margin: '0 0 16px' }}>
              Exporteer al je geregistreerde voedingsdata, doelen en favorieten veilig naar JSON of CSV, of herstel een eerdere back-up.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
              <button className="btn btn-primary" onClick={handleExportJSON}>
                <Download size={16} /> Exporteer Volledige Back-up (JSON)
              </button>
              <button className="btn btn-ghost" onClick={handleExportCSV}>
                <Download size={16} /> Exporteer Daglogs (CSV Spreadsheet)
              </button>
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 12 }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.csv"
                  style={{ display: 'none' }}
                  onChange={handleImportFile}
                />
                <button
                  className="btn btn-gold"
                  style={{ width: '100%' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={16} /> Importeer Back-up (JSON of CSV)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
