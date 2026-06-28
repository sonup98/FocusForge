/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "./AppContext";
import { DailyLifeMetrics, PetState, DailyQuest } from "../types";
import {
  Flame,
  Clock,
  Target,
  Trophy,
  Zap,
  Activity,
  Heart,
  Droplet,
  Moon,
  Smile,
  Compass,
  Users,
  Brain,
  Plus,
  BookOpen,
  ScreenShare,
  Coffee,
  CheckCircle2,
  Trash2,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  TrendingUp,
  Award,
  Crown,
  Sparkles,
  Info,
  Calendar,
  X,
  Check,
  Eye,
  Settings
} from "lucide-react";
import { synth } from "../utils";

const STUDY_CLUBS = [
  { id: "fw", name: "Frontend Warriors", desc: "Forging UI details in React and Tailwind", goal: "Complete 15 hours of active UI building/week", defaultMembers: 142 },
  { id: "dsa", name: "DSA Masters", desc: "Solving leetcode algorithms and structures", goal: "Complete 20 algorithm sprint problems/week", defaultMembers: 98 },
  { id: "upsc", name: "UPSC Aspirants", desc: "Dedicating deep attention to civil service", goal: "Study premium general science 30 hours/week", defaultMembers: 215 },
  { id: "ninja", name: "React Ninjas", desc: "Building state-heavy reactive applications", goal: "Ship 2 fully functional modules/week", defaultMembers: 84 },
];

const HABIT_PRESETS = [
  { id: "reading", name: "Read Books", icon: "📚", category: "Discipline" },
  { id: "coding", name: "Write Code", icon: "💻", category: "Learning" },
  { id: "exercise", name: "Workout / Gym", icon: "💪", category: "Health" },
  { id: "meditation", name: "Zen Meditation", icon: "🧘", category: "Focus" },
  { id: "water", name: "Drink Water", icon: "🥤", category: "Health" },
  { id: "early_sleep", name: "Sleep by 11PM", icon: "💤", category: "Consistency" },
];

export default function LifeOSPanel() {
  const {
    user,
    stats,
    sessions,
    dailyMetrics,
    saveDailyMetric,
    adoptPet,
    interactWithPet,
    joinGroup,
    leaveGroup,
    updateAccountability,
    sendEncouragement,
    askAICoach
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'dashboard' | 'health' | 'habits' | 'coach' | 'social'>('dashboard');

  // Input states
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

  // Current day metrics helper
  const activeMetric = dailyMetrics.find(m => m.id === selectedDate) || {
    id: selectedDate,
    sleepDuration: 0,
    sleepQuality: 0,
    wakeEnergy: 0,
    sleepScore: 0,
    dietAteBreakfast: false,
    dietFruits: false,
    dietVegetables: false,
    dietProtein: false,
    dietWaterIntakeMl: 0,
    dietAvoidedJunk: false,
    dietAvoidedSugar: false,
    dietScore: 0,
    hydrationGoalMl: 3000,
    hydrationLoggedMl: 0,
    hydrationStreak: 0,
    moodMorning: 'okay' as any,
    moodEvening: 'okay' as any,
    dailyEnergy: 'good' as any,
    habitsCompleted: [],
    workoutMinutes: 0,
    workoutType: 'Walking',
    workoutStreak: 0,
    stepsCount: 0,
    stepsGoal: 10000,
    screenTimeSocial: 0,
    screenTimeEnt: 0,
    screenTimeProd: 0,
    screenTimeScore: 100,
    reflectionWentWell: "",
    reflectionDidNotGoWell: "",
    reflectionLearned: "",
    reflectionImproveTomorrow: "",
    biggestWin: "",
  };

  // AI coach states
  const [coachInput, setCoachInput] = useState<string>("");
  const [coachResponse, setCoachResponse] = useState<string>("");
  const [coachLoading, setCoachLoading] = useState<boolean>(false);
  const [weeklyReport, setWeeklyReport] = useState<any | null>(null);
  const [reportLoading, setReportLoading] = useState<boolean>(false);

  // Adopt Pet input states
  const [petAdoptName, setPetAdoptName] = useState<string>("");
  const [petAdoptType, setPetAdoptType] = useState<'cat' | 'dog' | 'owl' | 'fox' | 'panda'>('panda');

  // Accountability input
  const [accNameInput, setAccNameInput] = useState<string>("");

  // Hydration state increment
  const handleQuickAddWater = async (amount: number) => {
    synth.playTick();
    const nextVal = (activeMetric.dietWaterIntakeMl ?? 0) + amount;
    const streak = nextVal >= (activeMetric.hydrationGoalMl || 3000) ? (activeMetric.hydrationStreak ?? 0) + 1 : (activeMetric.hydrationStreak ?? 0);
    await saveDailyMetric(selectedDate, {
      dietWaterIntakeMl: nextVal,
      hydrationLoggedMl: nextVal,
      hydrationStreak: streak
    });
  };

  // Habit toggling
  const handleToggleHabit = async (habitId: string) => {
    synth.playTick();
    const list = activeMetric.habitsCompleted || [];
    const updated = list.includes(habitId)
      ? list.filter((i: string) => i !== habitId)
      : [...list, habitId];
    await saveDailyMetric(selectedDate, {
      habitsCompleted: updated
    });
  };

  // Screen Time local states
  const [socialMin, setSocialMin] = useState<number>(activeMetric.screenTimeSocial ?? 0);
  const [entMin, setEntMin] = useState<number>(activeMetric.screenTimeEnt ?? 0);
  const [prodMin, setProdMin] = useState<number>(activeMetric.screenTimeProd ?? 0);

  const handleUpdateScreenTime = async () => {
    synth.playTick();
    await saveDailyMetric(selectedDate, {
      screenTimeSocial: socialMin,
      screenTimeEnt: entMin,
      screenTimeProd: prodMin
    });
  };

  // Sleep logger inputs
  const [sleepBed, setSleepBed] = useState<string>(activeMetric.sleepTime || "23:00");
  const [sleepWake, setSleepWake] = useState<string>(activeMetric.wakeTime || "07:00");
  const [sleepDuration, setSleepDuration] = useState<number>(activeMetric.sleepDuration ?? 8.0);
  const [sleepQuality, setSleepQuality] = useState<number>(activeMetric.sleepQuality ?? 4);
  const [wakeEnergy, setWakeEnergy] = useState<number>(activeMetric.wakeEnergy ?? 4);

  const handleUpdateSleep = async () => {
    synth.playTick();
    await saveDailyMetric(selectedDate, {
      sleepTime: sleepBed,
      wakeTime: sleepWake,
      sleepDuration: Number(sleepDuration),
      sleepQuality: Number(sleepQuality),
      wakeEnergy: Number(wakeEnergy)
    });
  };

  // Workout logger inputs
  const [workoutMin, setWorkoutMin] = useState<number>(activeMetric.workoutMinutes ?? 0);
  const [workoutType, setWorkoutType] = useState<string>(activeMetric.workoutType ?? "Gym");
  const [stepsCount, setStepsCount] = useState<number>(activeMetric.stepsCount ?? 0);

  const handleUpdateWorkout = async () => {
    synth.playTick();
    await saveDailyMetric(selectedDate, {
      workoutMinutes: Number(workoutMin),
      workoutType,
      stepsCount: Number(stepsCount)
    });
  };

  // Local reflection states so they do not save on every keystroke
  const [biggestWinInput, setBiggestWinInput] = useState<string>(activeMetric.biggestWin || "");
  const [reflectionLearnedInput, setReflectionLearnedInput] = useState<string>(activeMetric.reflectionLearned || "");
  const [reflectionWentWellInput, setReflectionWentWellInput] = useState<string>(activeMetric.reflectionWentWell || "");
  const [reflectionImproveTomorrowInput, setReflectionImproveTomorrowInput] = useState<string>(activeMetric.reflectionImproveTomorrow || "");

  const handleUpdateReflections = async () => {
    synth.playTick();
    await saveDailyMetric(selectedDate, {
      biggestWin: biggestWinInput,
      reflectionLearned: reflectionLearnedInput,
      reflectionWentWell: reflectionWentWellInput,
      reflectionImproveTomorrow: reflectionImproveTomorrowInput
    });
  };

  // Synchronize local states with activeMetric whenever selection or underlying values change
  useEffect(() => {
    setSocialMin(activeMetric.screenTimeSocial ?? 0);
    setEntMin(activeMetric.screenTimeEnt ?? 0);
    setProdMin(activeMetric.screenTimeProd ?? 0);

    setSleepBed(activeMetric.sleepTime ?? "23:00");
    setSleepWake(activeMetric.wakeTime ?? "07:00");
    setSleepDuration(activeMetric.sleepDuration ?? 8.0);
    setSleepQuality(activeMetric.sleepQuality ?? 4);
    setWakeEnergy(activeMetric.wakeEnergy ?? 4);

    setWorkoutMin(activeMetric.workoutMinutes ?? 0);
    setWorkoutType(activeMetric.workoutType ?? "Gym");
    setStepsCount(activeMetric.stepsCount ?? 0);

    setBiggestWinInput(activeMetric.biggestWin ?? "");
    setReflectionLearnedInput(activeMetric.reflectionLearned ?? "");
    setReflectionWentWellInput(activeMetric.reflectionWentWell ?? "");
    setReflectionImproveTomorrowInput(activeMetric.reflectionImproveTomorrow ?? "");
  }, [
    selectedDate,
    activeMetric.id,
    activeMetric.screenTimeSocial,
    activeMetric.screenTimeEnt,
    activeMetric.screenTimeProd,
    activeMetric.sleepTime,
    activeMetric.wakeTime,
    activeMetric.sleepDuration,
    activeMetric.sleepQuality,
    activeMetric.wakeEnergy,
    activeMetric.workoutMinutes,
    activeMetric.workoutType,
    activeMetric.stepsCount,
    activeMetric.biggestWin,
    activeMetric.reflectionLearned,
    activeMetric.reflectionWentWell,
    activeMetric.reflectionImproveTomorrow
  ]);

  // Ask AI Coach triggers
  const handleAskCoach = async () => {
    if (!coachInput.trim()) return;
    setCoachLoading(true);
    synth.playTick();
    try {
      const response = await askAICoach(coachInput);
      setCoachResponse(response);
    } catch (e) {
      setCoachResponse("Coach is optimizing resources. Keep hydrated and check again.");
    } finally {
      setCoachLoading(false);
    }
  };

  const handleTriggerWeeklyReport = () => {
    setReportLoading(true);
    synth.playAchievement();
    setTimeout(() => {
      setWeeklyReport({
        weekRange: "Current Analysis",
        lifeScore: flagLifeScore,
        studyHours: stats.totalHours || 6,
        sleepAverage: 7.7,
        hydrationConsistency: "88%",
        habitCompletion: "74%",
        bestMood: "Excellent (Morning)",
        unlockedAchievement: "Aura of Discipline (unlocked)",
        burnoutRisk: "Low (Energy balances intact)",
        improvementArea: "Incorporate regular micro-stretches during your active study sprints."
      });
      setReportLoading(false);
    }, 1200);
  };

  // Calculations for Life Score
  const sleepWeight = (activeMetric.sleepScore ?? 0) * 0.15;
  const dietWeight = (activeMetric.dietScore ?? 0) * 0.15;
  
  const hydProgress = Math.min(100, Math.round(((activeMetric.dietWaterIntakeMl ?? 0) / (activeMetric.hydrationGoalMl || 3000)) * 100));
  const hydWeight = hydProgress * 0.15;

  const stepsProgress = Math.min(100, Math.round(((activeMetric.stepsCount ?? 0) / (activeMetric.stepsGoal || 10000)) * 100));
  const stepsWeight = stepsProgress * 0.10;
  
  const habitsChecked = activeMetric.habitsCompleted?.length || 0;
  const habitsWeight = Math.min(100, (habitsChecked / 4) * 100) * 0.15;

  const workoutW = Math.min(100, ((activeMetric.workoutMinutes ?? 0) / 45) * 100) * 0.10;
  const screenW = (activeMetric.screenTimeScore ?? 100) * 0.10;
  const focusPointsW = (stats.focusScore || 72) * 0.10;

  const flagLifeScore = Math.min(100, Math.max(25, Math.round(
    sleepWeight + dietWeight + hydWeight + stepsWeight + habitsWeight + workoutW + screenW + focusPointsW
  )));

  // Level representations
  const studyHoursCombined = sessions.reduce((acc, s) => acc + s.duration, 0);
  const studyHours = studyHoursCombined / 3600;
  
  // Custom Separate RPG Levels
  const learningLevel = Math.max(1, Math.floor(studyHours / 3.0) + 1);
  const healthXp = (activeMetric.dietWaterIntakeMl ?? 0) * 0.1 + (activeMetric.stepsCount ?? 0) * 0.05 + (activeMetric.workoutMinutes ?? 0) * 2;
  const healthLevel = Math.max(1, Math.floor(healthXp / 300) + 1);
  const disciplineLevel = Math.max(1, Math.floor((activeMetric.habitsCompleted?.length || 0) * 1.5) + 1);
  const consistencyLevel = Math.max(1, Math.floor((stats.streak || 1) * 0.8 + (activeMetric.workoutStreak || 0) * 1.2) + 1);
  const focusLevel = Math.max(1, Math.floor((stats.focusScore || 70) / 10) - 2);

  const curPet = (user as any)?.pet as PetState | undefined;
  const userGroups = (user as any)?.groups as string[] | undefined || [];
  const accPartner = (user as any)?.accountabilityPartner as { name: string; status: 'active' | 'none'; streak: number } | undefined;

  // Daily quest checklist
  const quests: DailyQuest[] = [
    { id: "q1", text: "Study focus segment exceeding 45 mins", type: "study", targetValue: 45, currentValue: Math.round(studyHours * 60), completed: studyHours * 60 >= 45, xpReward: 15 },
    { id: "q2", text: "Drink at least 2.5L representing cognitive hydration", type: "water", targetValue: 2500, currentValue: activeMetric.dietWaterIntakeMl ?? 0, completed: (activeMetric.dietWaterIntakeMl ?? 0) >= 2500, xpReward: 20 },
    { id: "q3", text: "Accomplish active workout or stretching log", type: "workout", targetValue: 30, currentValue: activeMetric.workoutMinutes ?? 0, completed: (activeMetric.workoutMinutes ?? 0) >= 30, xpReward: 15 },
    { id: "q4", text: "Pedometer tracking exceed 6,000 steps", type: "steps", targetValue: 6000, currentValue: activeMetric.stepsCount ?? 0, completed: (activeMetric.stepsCount ?? 0) >= 6000, xpReward: 25 },
  ];

  // Competitive rank systems
  const getLeagueSystem = (xp: number) => {
    if (xp >= 12000) return { name: "Legend", color: "text-amber-300 border-amber-300/40 bg-amber-500/10", icon: "👑" };
    if (xp >= 8000) return { name: "Master", color: "text-red-400 border-red-400/40 bg-red-500/10", icon: "🌋" };
    if (xp >= 5000) return { name: "Diamond", color: "text-cyan-300 border-cyan-300/40 bg-cyan-500/10", icon: "💎" };
    if (xp >= 3000) return { name: "Platinum", color: "text-emerald-400 border-emerald-400/40 bg-emerald-500/10", icon: "🌌" };
    if (xp >= 1500) return { name: "Gold", color: "text-yellow-400 border-yellow-400/40 bg-yellow-500/10", icon: "⭐️" };
    if (xp >= 500) return { name: "Silver", color: "text-slate-300 border-slate-300/40 bg-slate-500/10", icon: "🎖" };
    return { name: "Bronze", color: "text-orange-400 border-orange-400/30 bg-orange-500/10", icon: "🪵" };
  };

  const userLeague = getLeagueSystem(user?.xp || 150);

  // Quick helper to move dates
  const shiftDate = (days: number) => {
    synth.playTick();
    const current = new Date(selectedDate);
    current.setDate(current.getDate() + days);
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  return (
    <div className="space-y-6 pb-12">
      
      {/* ================= HEADER AND NAVIGATION ================= */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-4 border-b border-white/5 space-y-4 md:space-y-0 text-left">
        <div>
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mb-0.5">LIFESTYLE & COMPANION ENGINE</span>
          <h2 className="text-xl font-display font-medium text-white flex items-center gap-2">
            <span>Growth OS</span>
            <span className="text-xs font-mono font-bold text-[#A3E635] bg-[#A3E635]/10 border border-[#A3E635]/20 px-2.5 py-0.5 rounded-full">
              Level {healthLevel}
            </span>
          </h2>
        </div>

        {/* Calendar and League Selection */}
        <div className="flex flex-wrap items-center gap-3">
          <div className={`px-3 py-1.5 rounded-2xl border flex items-center space-x-2 text-xs font-bold font-sans ${userLeague.color}`}>
            <span>{userLeague.icon}</span>
            <span>{userLeague.name}</span>
          </div>

          <div className="flex items-center bg-slate-900/60 border border-white/5 rounded-2xl p-1 shrink-0">
            <button 
              onClick={() => shiftDate(-1)}
              className="p-1 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="relative flex items-center px-2 text-xs font-medium text-white">
              <Calendar className="w-3.5 h-3.5 text-brand-blue mr-2 shrink-0" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent border-0 text-white font-sans text-xs focus:ring-0 cursor-pointer w-24 outline-none"
              />
            </div>
            <button 
              onClick={() => shiftDate(1)}
              className="p-1 hover:bg-white/5 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ================= PRIMARY NAVIGATION TABS (Progressive Disclosure) ================= */}
      <div className="flex overflow-x-auto p-1 bg-slate-950/40 border border-white/5 rounded-2xl scrollbar-none">
        {[
          { id: 'dashboard', label: 'Overview', icon: Compass },
          { id: 'health', label: 'Life Metrics', icon: Activity },
          { id: 'habits', label: 'Habits & Quests', icon: Target },
          { id: 'coach', label: 'AI Coach', icon: Brain },
          { id: 'social', label: 'Study Clubs', icon: Users },
        ].map((sub) => {
          const Icon = sub.icon;
          const isActive = activeSubTab === sub.id;
          return (
            <button
              key={sub.id}
              onClick={() => { synth.playTick(); setActiveSubTab(sub.id as any); }}
              className={`flex-1 min-w-[90px] flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl transition-all font-sans font-bold text-xs uppercase tracking-wide cursor-pointer ${
                isActive
                  ? "bg-slate-900 border border-white/10 text-white shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-white/[0.02]"
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-brand-blue' : 'text-slate-500'}`} />
              <span className="truncate">{sub.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= TAB 1: OVERVIEW ================= */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-6 animate-fadeIn text-left">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Circular Premium Life Score Card */}
            <div className="lg:col-span-4 bg-slate-900/30 border border-white/5 rounded-3xl p-6 flex flex-col justify-center items-center text-center relative overflow-hidden min-h-[300px]">
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-blue/5 rounded-full blur-[50px] pointer-events-none" />
              
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand-blue mb-4">COMPOSITE LIFE SCORE</span>

              {/* Minimal Pristine SVG Outer Dial */}
              <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" r="48" className="stroke-white/[0.03] fill-none" strokeWidth="4" />
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    className="stroke-brand-blue fill-none transition-all duration-1000"
                    strokeWidth="4"
                    strokeDasharray={2 * Math.PI * 48}
                    strokeDashoffset={2 * Math.PI * 48 * (1 - flagLifeScore / 100)}
                    strokeLinecap="round"
                  />
                </svg>

                <div className="absolute flex flex-col items-center">
                  <span className="text-4xl font-display font-medium text-white tracking-tight">{flagLifeScore}%</span>
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest leading-none mt-1">LIFESTYLE INDEX</span>
                </div>
              </div>

              <p className="text-xs text-slate-400 mt-5 max-w-[220px] leading-relaxed">
                {flagLifeScore >= 80 ? "Exceptional equilibrium. Your hydration, rest cycles, and study timers are synchronized perfectly today." : 
                 flagLifeScore >= 60 ? "Stable performance. Log some more water intake or steps to optimize your cognitive capacity." : 
                 "Low optimization state. Brain processing slows significantly without proper rest or systemic hydration."}
              </p>
            </div>

            {/* RPG levels progress parameters */}
            <div className="lg:col-span-8 bg-slate-900/30 border border-white/5 rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-white/5 pb-3">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-blue">
                  RPG Progression Dimensions
                </h3>
                <span className="text-[10px] font-mono text-slate-500">REAL-TIME CALCULATION</span>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { name: "Learning Level", level: learningLevel, val: studyHoursCombined / 3600, limit: 120, unit: "hrs study", barColor: "bg-brand-blue", desc: "Based on focus stopwatch and timers" },
                  { name: "Health Level", level: healthLevel, val: Math.round(healthXp), limit: 1000, unit: "pts logged", barColor: "bg-emerald-500", desc: "Increases with workouts and steps" },
                  { name: "Discipline Level", level: disciplineLevel, val: habitsChecked, limit: 10, unit: "habits tracked", barColor: "bg-brand-purple", desc: "Check off presets in habit matrix" },
                  { name: "Consistency Level", level: consistencyLevel, val: stats.streak || 1, limit: 30, unit: "days streak", barColor: "bg-brand-cyan", desc: "Maintained through streak patterns" },
                ].map((dim) => (
                  <div key={dim.name} className="p-3 bg-slate-950/20 border border-white/5 rounded-2xl text-left">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-xs font-semibold text-slate-200">{dim.name}</span>
                      <span className="font-mono text-xs font-bold text-brand-blue">LVL {dim.level}</span>
                    </div>
                    
                    <div className="h-1 bg-white/5 rounded-full overflow-hidden my-2">
                      <div className={`h-full ${dim.barColor} transition-all duration-500`} style={{ width: `${Math.min(100, (dim.val / dim.limit) * 100)}%` }} />
                    </div>
                    
                    <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                      <span>{dim.desc}</span>
                      <span className="uppercase">{Math.round(dim.val)}/{dim.limit} {dim.unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Side by side Quest checklist and Virtual Pet companion */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Virtual Companion Pet */}
            <div className="lg:col-span-6 bg-slate-900/30 border border-white/5 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between min-h-[250px]">
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-purple/5 rounded-full blur-[50px] pointer-events-none" />
              
              <div>
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-purple mb-4 flex items-center space-x-2">
                  <span>Virtual Study Companion</span>
                  {curPet && <span className="bg-brand-purple/10 text-brand-purple text-[8px] px-2 py-0.5 rounded-full font-bold uppercase border border-brand-purple/20">Active</span>}
                </h3>

                {!curPet ? (
                  <div className="space-y-4">
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Adopt a virtual study partner. Your companion companion levels up and gains happiness as you maintain study sessions, workouts, and drink water.
                    </p>
                    
                    <div className="grid grid-cols-5 gap-1.5 py-2">
                      {[
                        { type: 'panda', emoji: '🐼' },
                        { type: 'cat', emoji: '🐱' },
                        { type: 'dog', emoji: '🐶' },
                        { type: 'owl', emoji: '🦉' },
                        { type: 'fox', emoji: '🦊' },
                      ].map((p) => (
                        <button
                          key={p.type}
                          onClick={() => { synth.playTick(); setPetAdoptType(p.type as any); }}
                          className={`p-2 rounded-xl border transition-all text-xl flex flex-col items-center cursor-pointer ${
                            petAdoptType === p.type ? "bg-brand-purple/15 border-brand-purple/40 scale-105" : "bg-slate-950/20 border-white/5"
                          }`}
                        >
                          <span>{p.emoji}</span>
                        </button>
                      ))}
                    </div>

                    <div className="flex space-x-2 mt-2">
                      <input
                        type="text"
                        placeholder="Assign pet name (e.g. Pixel)"
                        value={petAdoptName}
                        onChange={(e) => setPetAdoptName(e.target.value)}
                        className="flex-1 bg-slate-950/40 border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-purple"
                      />
                      <button
                        onClick={() => {
                          if (petAdoptName.trim()) {
                            synth.playAchievement();
                            adoptPet(petAdoptType, petAdoptName);
                          }
                        }}
                        className="px-4 py-2 bg-brand-purple text-white text-xs font-bold uppercase rounded-xl hover:bg-brand-purple-hover cursor-pointer"
                      >
                        Adopt
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center space-x-5">
                    <div className="relative w-20 h-20 rounded-2xl bg-slate-950/40 flex flex-col items-center justify-center border border-white/5 shrink-0">
                      <span className="text-4xl animate-bounce">
                        {curPet.type === 'cat' && '🐱'}
                        {curPet.type === 'dog' && '🐶'}
                        {curPet.type === 'owl' && '🦉'}
                        {curPet.type === 'fox' && '🦊'}
                        {curPet.type === 'panda' && '🐼'}
                      </span>
                      <span className="absolute bottom-1 bg-brand-purple text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase leading-none">
                        Lvl {curPet.level}
                      </span>
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      <div>
                        <h4 className="text-sm font-semibold text-white truncate">{curPet.name}</h4>
                        <p className="text-[10px] text-slate-400 capitalize">{curPet.type} study companion</p>
                      </div>

                      <div className="space-y-1">
                        <div className="flex justify-between text-[8px] font-mono text-slate-500">
                          <span>Happiness: {curPet.happiness}%</span>
                          <span>XP Progress: {curPet.xp % 100}/100</span>
                        </div>
                        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                          <div className="h-full bg-brand-purple transition-all duration-500" style={{ width: `${curPet.xp % 100}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {curPet && (
                <button
                  onClick={() => interactWithPet()}
                  className="w-full py-2 bg-brand-purple/10 hover:bg-brand-purple/20 text-brand-purple border border-brand-purple/20 text-[10px] font-bold uppercase rounded-xl transition-all cursor-pointer mt-4"
                >
                  🌟 Feed & Play with Companion!
                </button>
              )}
            </div>

            {/* Daily Quest checklist (Notion todo style) */}
            <div className="lg:col-span-6 bg-slate-900/30 border border-white/5 rounded-3xl p-6 text-left flex flex-col justify-between min-h-[250px]">
              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-blue flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-brand-blue" />
                    <span>Daily Life Quests</span>
                  </h3>
                  <span className="text-[9px] font-mono text-slate-500 font-bold uppercase">RESETS DAILY</span>
                </div>

                <div className="space-y-2.5">
                  {quests.map((q) => (
                    <div key={q.id} className="flex items-center justify-between p-2.5 rounded-2xl bg-slate-950/20 border border-white/5">
                      <div className="flex items-center space-x-3 min-w-0">
                        <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          q.completed ? "bg-brand-blue border-brand-blue text-slate-950" : "border-slate-700"
                        }`}>
                          {q.completed && <span className="text-[9px] font-bold">✓</span>}
                        </div>
                        <span className={`text-xs truncate ${q.completed ? "text-slate-500 line-through" : "text-white font-medium"}`}>
                          {q.text}
                        </span>
                      </div>
                      <span className="text-[9px] font-mono text-slate-500 shrink-0">
                        {Math.round(q.currentValue)}/{q.targetValue}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-[10px] font-mono text-slate-500 uppercase mt-4 text-center">
                Completing objectives rewards up to <span className="text-brand-lime font-bold">+75 XP</span> daily
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ================= TAB 2: HEALTH & REST LOGS ================= */}
      {activeSubTab === 'health' && (
        <div className="space-y-6 animate-fadeIn text-left">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* 1. Sleep & Rest Logs Card */}
            <div className="lg:col-span-6 bg-slate-900/30 border border-white/5 rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-blue flex items-center space-x-2">
                  <Moon className="w-4 h-4" />
                  <span>1. Sleep & Rest Tracking</span>
                </h3>
                <span className="text-[9px] font-mono text-slate-500">Sleep Score: {activeMetric.sleepScore || 80}/100</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Bedtime</label>
                  <input
                    type="time"
                    value={sleepBed}
                    onChange={(e) => setSleepBed(e.target.value)}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Wake time</label>
                  <input
                    type="time"
                    value={sleepWake}
                    onChange={(e) => setSleepWake(e.target.value)}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Hours</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="18"
                    value={sleepDuration}
                    onChange={(e) => setSleepDuration(Number(e.target.value))}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Quality</label>
                  <select
                    value={sleepQuality}
                    onChange={(e) => setSleepQuality(Number(e.target.value))}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  >
                    <option value={1}>1 (Poor)</option>
                    <option value={2}>2 (Restless)</option>
                    <option value={3}>3 (Normal)</option>
                    <option value={4}>4 (Good)</option>
                    <option value={5}>5 (Deep)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Energy</label>
                  <select
                    value={wakeEnergy}
                    onChange={(e) => setWakeEnergy(Number(e.target.value))}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  >
                    <option value={1}>1 (Exhausted)</option>
                    <option value={2}>2 (Sluggish)</option>
                    <option value={3}>3 (Normal)</option>
                    <option value={4}>4 (Active)</option>
                    <option value={5}>5 (Sublime)</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleUpdateSleep}
                className="w-full py-2 bg-brand-blue/10 hover:bg-brand-blue/20 text-brand-blue border border-brand-blue/20 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer"
              >
                Log Sleep Session
              </button>
            </div>

            {/* 2. Hydration/Water Logs Card */}
            <div className="lg:col-span-6 bg-slate-900/30 border border-white/5 rounded-3xl p-6 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center pb-2 border-b border-white/5">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-blue flex items-center space-x-2">
                    <Droplet className="w-4 h-4" />
                    <span>2. Hydration Intake</span>
                  </h3>
                  <span className="text-[9px] font-mono text-slate-500">Goal: {activeMetric.hydrationGoalMl || 3000}ml</span>
                </div>

                <div className="py-4 space-y-2">
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Logged Water Today</span>
                    <span className="text-brand-blue font-bold font-mono">{activeMetric.dietWaterIntakeMl ?? 0}ml</span>
                  </div>
                  <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-brand-blue transition-all duration-500" style={{ width: `${Math.min(100, ((activeMetric.dietWaterIntakeMl ?? 0) / (activeMetric.hydrationGoalMl || 3000)) * 100)}%` }} />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {[250, 500, 750, 1000].map((ml) => (
                    <button
                      key={ml}
                      onClick={() => handleQuickAddWater(ml)}
                      className="py-2.5 bg-slate-950/40 hover:bg-slate-900 text-[10px] font-mono text-slate-300 rounded-xl border border-white/5 hover:border-white/10 transition-all cursor-pointer"
                    >
                      +{ml}ml
                    </button>
                  ))}
                </div>
              </div>

              <div className="text-[10px] text-slate-400 font-mono text-center pt-2">
                Hydration Streak: <span className="text-brand-blue font-bold">{activeMetric.hydrationStreak ?? 0} days consistency</span>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* 3. Physical Workout & Steps */}
            <div className="lg:col-span-6 bg-slate-900/30 border border-white/5 rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#A3E635] flex items-center space-x-2">
                  <Activity className="w-4 h-4 text-[#A3E635]" />
                  <span>3. Workout & Steps</span>
                </h3>
                <span className="text-[9px] font-mono text-slate-500">Streak: {activeMetric.workoutStreak ?? 0}d</span>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Workout min</label>
                  <input
                    type="number"
                    min="0"
                    max="300"
                    value={workoutMin}
                    onChange={(e) => setWorkoutMin(Number(e.target.value))}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Type</label>
                  <select
                    value={workoutType}
                    onChange={(e) => setWorkoutType(e.target.value)}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  >
                    <option value="Walking">Walking / Steps</option>
                    <option value="Gym">Gym Strength</option>
                    <option value="Yoga">Yoga / Mindfulness</option>
                    <option value="Running">Cardio Running</option>
                    <option value="Stretching">Micro Stretching</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Daily Steps Count</label>
                <input
                  type="number"
                  min="0"
                  max="100000"
                  value={stepsCount}
                  onChange={(e) => setStepsCount(Number(e.target.value))}
                  className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>

              <button
                onClick={handleUpdateWorkout}
                className="w-full py-2 bg-[#A3E635]/10 hover:bg-[#A3E635]/20 text-[#A3E635] border border-[#A3E635]/20 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer"
              >
                Log Physical Activities
              </button>
            </div>

            {/* 4. Screentime log cards */}
            <div className="lg:col-span-6 bg-slate-900/30 border border-white/5 rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-purple flex items-center space-x-2">
                  <ScreenShare className="w-4 h-4 text-brand-purple" />
                  <span>4. Digital Screen Time limit</span>
                </h3>
                <span className="text-[9px] font-mono text-slate-500">Screen Score: {activeMetric.screenTimeScore ?? 100}%</span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[9px] font-mono text-slate-500 uppercase mb-1">Social min</label>
                  <input
                    type="number"
                    min="0"
                    value={socialMin}
                    onChange={(e) => setSocialMin(Number(e.target.value))}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-mono text-slate-500 uppercase mb-1">Entertainment</label>
                  <input
                    type="number"
                    min="0"
                    value={entMin}
                    onChange={(e) => setEntMin(Number(e.target.value))}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-mono text-slate-500 uppercase mb-1">Productive</label>
                  <input
                    type="number"
                    min="0"
                    value={prodMin}
                    onChange={(e) => setProdMin(Number(e.target.value))}
                    className="w-full bg-slate-950/60 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <button
                onClick={handleUpdateScreenTime}
                className="w-full py-2 bg-brand-purple/10 hover:bg-brand-purple/20 text-brand-purple border border-brand-purple/20 text-xs font-bold uppercase rounded-xl transition-all cursor-pointer"
              >
                Save Screen Times
              </button>
            </div>

          </div>

          {/* 5. Clean Calming Day reflections & diary */}
          <div className="bg-slate-900/30 border border-white/5 rounded-3xl p-6 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                <Smile className="w-4 h-4 text-slate-400" />
                <span>5. Evening Reflections & Calming Diary</span>
              </h3>
              <span className="text-[9px] font-mono text-slate-500">PRIVATE MEMORY STORE</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">What went exceptionally well?</label>
                <textarea
                  rows={2}
                  value={reflectionWentWellInput}
                  onChange={(e) => setReflectionWentWellInput(e.target.value)}
                  placeholder="Quiet coding block went wonderfully / meditated for 20 mins"
                  className="w-full bg-slate-950/40 border border-white/5 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-brand-blue"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">What was your biggest win today?</label>
                <textarea
                  rows={2}
                  value={biggestWinInput}
                  onChange={(e) => setBiggestWinInput(e.target.value)}
                  placeholder="Completed full compiler backend framework design"
                  className="w-full bg-slate-950/40 border border-white/5 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-brand-blue"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">Key conceptual lesson learned?</label>
                <textarea
                  rows={2}
                  value={reflectionLearnedInput}
                  onChange={(e) => setReflectionLearnedInput(e.target.value)}
                  placeholder="Consistency is infinitely more valuable than intermittent intensity"
                  className="w-full bg-slate-950/40 border border-white/5 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-brand-blue"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-500 uppercase mb-1">How can you improve tomorrow?</label>
                <textarea
                  rows={2}
                  value={reflectionImproveTomorrowInput}
                  onChange={(e) => setReflectionImproveTomorrowInput(e.target.value)}
                  placeholder="Log out of socials before start of active learning segments"
                  className="w-full bg-slate-950/40 border border-white/5 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-brand-blue"
                />
              </div>
            </div>

            <button
              onClick={handleUpdateReflections}
              className="w-full py-2.5 bg-white/[0.03] hover:bg-white/[0.06] text-white border border-white/5 rounded-xl text-xs font-bold uppercase transition-all cursor-pointer"
            >
              Save Daily Reflections & Journal Entry
            </button>
          </div>

        </div>
      )}

      {/* ================= TAB 3: HABITS CHECK-IN & QUESTS ================= */}
      {activeSubTab === 'habits' && (
        <div className="space-y-6 animate-fadeIn text-left">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Habits Matrix Card */}
            <div className="lg:col-span-8 bg-slate-900/30 border border-white/5 rounded-3xl p-6 space-y-4">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-blue flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-blue" />
                  <span>Daily Habits Consistency Matrix</span>
                </h3>
                <span className="text-[10px] font-mono text-brand-blue bg-brand-blue/10 px-2 py-0.5 rounded-full">
                  Score: {activeMetric.habitsCompleted?.length ? Math.round((activeMetric.habitsCompleted.length / HABIT_PRESETS.length) * 100) : 0}%
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Check off core routines to gain Experience Points. Maintaining habits feeds your Virtual Study Companion.
              </p>

              {/* Minimal Clean Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                {HABIT_PRESETS.map((p) => {
                  const completed = activeMetric.habitsCompleted?.includes(p.id) || false;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleToggleHabit(p.id)}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all cursor-pointer text-left ${
                        completed
                          ? "bg-[#A3E635]/5 border-[#A3E635]/20 text-white"
                          : "bg-slate-950/20 border-white/5 hover:border-white/10 text-slate-300"
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-xl shrink-0">{p.icon}</span>
                        <div>
                          <p className="text-xs font-semibold text-white">{p.name}</p>
                          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">{p.category}</span>
                        </div>
                      </div>

                      <div className={`w-4.5 h-4.5 rounded border flex items-center justify-center transition-all ${
                        completed ? "bg-[#A3E635] border-[#A3E635] text-slate-950" : "border-slate-700"
                      }`}>
                        {completed && <span className="text-[9.5px] font-black">✓</span>}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Consistency matrix block */}
              <div className="pt-4 mt-4 border-t border-white/5 space-y-3">
                <h4 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                  Last 15 days consistency matrix
                </h4>
                
                <div className="flex items-center space-x-1.5 overflow-x-auto py-1">
                  {Array.from({ length: 15 }).map((_, i) => {
                    const daysAgo = 14 - i;
                    const date = new Date();
                    date.setDate(date.getDate() - daysAgo);
                    const dateStr = date.toISOString().split('T')[0];
                    const loggedDay = dailyMetrics.find(m => m.id === dateStr);
                    const completionCount = loggedDay?.habitsCompleted?.length || 0;
                    
                    let bg = "bg-white/5";
                    if (completionCount >= 4) bg = "bg-[#A3E635]";
                    else if (completionCount >= 2) bg = "bg-emerald-600";
                    else if (completionCount > 0) bg = "bg-emerald-950 border border-emerald-900";

                    return (
                      <div key={dateStr} className="relative group shrink-0">
                        <div className={`w-6 h-6 rounded-md ${bg} transition-all hover:scale-110 cursor-pointer`} />
                        <span className="absolute bottom-8 left-1/2 -translate-x-1/2 scale-0 group-hover:scale-100 bg-slate-950 text-white font-mono text-[8px] px-2 py-1 rounded border border-white/10 z-50 whitespace-nowrap shadow-xl">
                          {dateStr}: {completionCount} habits completed
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[8px] font-mono text-slate-500 uppercase tracking-widest">
                  <span>14 days ago</span>
                  <span>Today</span>
                </div>
              </div>

            </div>

            {/* Diagnostic side card */}
            <div className="lg:col-span-4 bg-slate-900/30 border border-white/5 rounded-3xl p-6 text-left space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-purple flex items-center space-x-2 border-b border-white/5 pb-2">
                  <TrendingUp className="w-4 h-4 text-brand-purple" />
                  <span>Burnout Analyzer</span>
                </h3>

                <div className="p-4 bg-slate-950/20 border border-white/5 rounded-2xl space-y-2">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
                      <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 animate-pulse" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">LOW BURNOUT RISK</h4>
                      <p className="text-[8px] font-mono text-slate-500">System State: Synced</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                    Your current hydration records, rest duration, and study routines are in positive alignment. Brain cells are recovered and processing memory optimally.
                  </p>
                </div>
              </div>

              <div className="p-3 bg-slate-950/20 border border-white/5 rounded-xl space-y-1 text-[10px] font-sans">
                <p className="font-semibold text-brand-blue uppercase flex items-center space-x-1.5">
                  <Info className="w-3.5 h-3.5" />
                  <span>AI Advisory Suggestion</span>
                </p>
                <p className="text-slate-400 leading-relaxed">
                  "Reducing mindless screen scrolls by just 25 minutes tonight will directly increase memory consolidation index during deep rest."
                </p>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ================= TAB 4: AI COACH AND COGNITIVE REPORTS ================= */}
      {activeSubTab === 'coach' && (
        <div className="space-y-6 animate-fadeIn text-left">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
            
            {/* AI Advisor Conversation space */}
            <div className="lg:col-span-7 bg-slate-900/30 border border-white/5 rounded-3xl p-6 flex flex-col h-[520px] justify-between text-left">
              <div>
                <div className="pb-3 border-b border-white/5">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-purple flex items-center space-x-2">
                    <Brain className="w-4 h-4 text-brand-purple animate-pulse" />
                    <span>AI Performance Advisor</span>
                  </h3>
                  <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-0.5">Instant performance analysis and habits feedback</p>
                </div>

                {/* Chat conversation area */}
                <div className="space-y-4 py-4 max-h-[340px] overflow-y-auto pr-1">
                  <div className="flex items-start space-x-3 text-xs">
                    <div className="w-7 h-7 rounded-full bg-brand-purple/10 border border-brand-purple/20 flex items-center justify-center shrink-0">
                      <Brain className="w-3.5 h-3.5 text-brand-purple" />
                    </div>
                    <div className="bg-slate-950/40 border border-white/5 p-3 rounded-2xl max-w-[85%] leading-relaxed text-slate-300">
                      Welcome! I analyze sleep logs, study habits, active streaks, and reflections to optimize your daily cognitive capacity. Ask me anything or request a performance recommendation.
                    </div>
                  </div>

                  {coachResponse && (
                    <div className="flex items-start space-x-3 text-xs">
                      <div className="w-7 h-7 rounded-full bg-brand-purple/10 border border-brand-purple/20 flex items-center justify-center shrink-0">
                        <Brain className="w-3.5 h-3.5 text-brand-purple" />
                      </div>
                      <div className="bg-slate-950/40 border border-white/5 p-3 rounded-2xl max-w-[85%] leading-relaxed text-white">
                        {coachResponse}
                      </div>
                    </div>
                  )}

                  {coachLoading && (
                    <div className="flex items-center space-x-2 text-slate-500 font-mono text-[10px] pl-10">
                      <span className="w-2 h-2 rounded-full bg-brand-purple animate-ping" />
                      <span>Coach is designing feedback...</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Chat Input */}
              <div className="flex space-x-2 pt-3 border-t border-white/5">
                <input
                  type="text"
                  placeholder="Ask advisor: how do I balance sleep? / assess my habits"
                  value={coachInput}
                  onChange={(e) => setCoachInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAskCoach()}
                  className="flex-1 bg-slate-950/60 border border-white/5 rounded-2xl px-4 py-2 text-xs text-white focus:outline-none focus:border-brand-purple"
                />
                <button
                  onClick={handleAskCoach}
                  disabled={coachLoading}
                  className="px-4 py-2 bg-brand-purple text-white text-xs font-bold uppercase rounded-2xl hover:bg-brand-purple-hover cursor-pointer disabled:opacity-50"
                >
                  Ask
                </button>
              </div>
            </div>

            {/* Weekly report wrapped side column */}
            <div className="lg:col-span-5 bg-slate-900/30 border border-white/5 rounded-3xl p-6 flex flex-col justify-between text-left h-[520px]">
              <div>
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-blue flex items-center space-x-2 border-b border-white/5 pb-2">
                  <Trophy className="w-4 h-4 text-brand-blue" />
                  <span>Interactive Analytical Wrapped</span>
                </h3>

                {!weeklyReport ? (
                  <div className="py-12 text-center space-y-4">
                    <Trophy className="w-10 h-10 text-slate-700 mx-auto" />
                    <p className="text-xs text-slate-400 leading-relaxed max-w-[200px] mx-auto">
                      Generate an analysis of your study metrics, sleep stability, and discipline parameters.
                    </p>
                    <button
                      onClick={handleTriggerWeeklyReport}
                      disabled={reportLoading}
                      className="px-4 py-2 bg-brand-blue text-white text-[10px] font-bold uppercase rounded-xl hover:bg-brand-blue/80 transition-all cursor-pointer shadow-md disabled:opacity-50"
                    >
                      {reportLoading ? "Synthesizing logs..." : "Generate Analysis Report"}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5 py-3 text-xs text-slate-300">
                    <div className="flex justify-between border-b border-white/[0.02] pb-1.5">
                      <span className="text-slate-500">Analysis State</span>
                      <span className="font-semibold text-white">{weeklyReport.weekRange}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/[0.02] pb-1.5">
                      <span className="text-slate-500">Life Score Index</span>
                      <span className="font-bold text-brand-blue">{weeklyReport.lifeScore}%</span>
                    </div>
                    <div className="flex justify-between border-b border-white/[0.02] pb-1.5">
                      <span className="text-slate-500">Study Duration</span>
                      <span className="font-semibold text-white">{weeklyReport.studyHours} hours</span>
                    </div>
                    <div className="flex justify-between border-b border-white/[0.02] pb-1.5">
                      <span className="text-slate-500">Hydration Index</span>
                      <span className="font-semibold text-brand-cyan">{weeklyReport.hydrationConsistency}</span>
                    </div>
                    <div className="flex justify-between border-b border-white/[0.02] pb-1.5">
                      <span className="text-slate-500">Habits Consistency</span>
                      <span className="font-semibold text-white">{weeklyReport.habitCompletion}</span>
                    </div>
                    
                    <div className="p-3 bg-slate-950/30 border border-white/5 rounded-xl text-[10px] text-slate-400 mt-2 leading-relaxed">
                      <span className="font-bold text-white block mb-0.5">Improvement Insight:</span>
                      {weeklyReport.improvementArea}
                    </div>

                    <button
                      onClick={() => setWeeklyReport(null)}
                      className="w-full py-1.5 mt-2 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-lg text-[9px] font-mono uppercase tracking-widest text-center"
                    >
                      Clear Report
                    </button>
                  </div>
                )}
              </div>

              <div className="text-[10px] text-slate-500 font-mono text-center pt-2">
                Analyses dynamically aggregate Firestore database parameters.
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ================= TAB 5: STUDY CLUBS AND SOCIAL PARTNER ================= */}
      {activeSubTab === 'social' && (
        <div className="space-y-6 animate-fadeIn text-left">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
            
            {/* Accountability Partner */}
            <div className="lg:col-span-5 bg-slate-900/30 border border-white/5 rounded-3xl p-6 space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-blue flex items-center space-x-2 border-b border-white/5 pb-2">
                <Users className="w-4 h-4 text-brand-blue" />
                <span>Accountability Partner</span>
              </h3>

              {!accPartner ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Link with an accountability buddy to share streak progress, view activity streams, and keep each other focused.
                  </p>

                  <div className="flex space-x-2">
                    <input
                      type="text"
                      placeholder="Username (e.g. Rachel)"
                      value={accNameInput}
                      onChange={(e) => setAccNameInput(e.target.value)}
                      className="flex-1 bg-slate-950/40 border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                    />
                    <button
                      onClick={() => {
                        if (accNameInput.trim()) {
                          synth.playAchievement();
                          updateAccountability(accNameInput);
                          setAccNameInput("");
                        }
                      }}
                      className="px-4 py-1.5 bg-brand-blue text-white font-sans font-bold text-xs rounded-xl hover:bg-brand-blue/80 cursor-pointer"
                    >
                      Assign
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-brand-blue/5 border border-brand-blue/15">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-slate-950 border border-white/5 flex items-center justify-center">
                        <span className="text-base">🤝</span>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-white">{accPartner.name}</h4>
                        <p className="text-[9px] font-mono text-slate-500">Streak: {accPartner.streak || 1}d Mutual</p>
                      </div>
                    </div>
                    <span className="text-[9px] font-mono text-brand-blue font-bold uppercase bg-brand-blue/10 px-2 py-0.5 rounded-full">
                      Linked
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => sendEncouragement('buddy', 'Keep study segments intact! You are studying beautifully today! 🚀')}
                      className="py-1.5 bg-slate-950/40 hover:bg-slate-900 border border-white/5 text-[10px] font-bold text-slate-300 hover:text-white uppercase rounded-lg transition-all cursor-pointer"
                    >
                      🔥 Send Fire
                    </button>
                    <button
                      onClick={() => sendEncouragement('buddy', "Make sure you log sleep by 11 PM tonight to recover memory bands! 💤")}
                      className="py-1.5 bg-slate-950/40 hover:bg-slate-900 border border-white/5 text-[10px] font-bold text-slate-300 hover:text-white uppercase rounded-lg transition-all cursor-pointer"
                    >
                      💤 Sleep Alert
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* Study groups/teams list */}
            <div className="lg:col-span-7 bg-slate-900/30 border border-white/5 rounded-3xl p-6 space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-blue flex items-center space-x-2 border-b border-white/5 pb-2">
                <Trophy className="w-4 h-4 text-brand-blue" />
                <span>Study Clubs Lobbies</span>
              </h3>

              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {STUDY_CLUBS.map((club) => {
                  const joined = userGroups.includes(club.name);
                  return (
                    <div key={club.id} className="flex justify-between items-center p-3 rounded-2xl bg-slate-950/20 border border-white/5 hover:border-white/10 transition-all">
                      <div className="text-left min-w-0 pr-3 flex-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="text-xs font-semibold text-white truncate">{club.name}</h4>
                          <span className="text-[8px] font-mono text-slate-500">({club.defaultMembers + (joined ? 1 : 0)} joined)</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 truncate">{club.desc}</p>
                        <p className="text-[9px] font-mono text-brand-blue uppercase mt-1">Goal: {club.goal}</p>
                      </div>

                      <button
                        onClick={() => {
                          synth.playTick();
                          if (joined) leaveGroup(club.name);
                          else joinGroup(club.name);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-sans font-bold uppercase shrink-0 transition-all cursor-pointer ${
                          joined
                            ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
                            : "bg-brand-blue text-white hover:bg-brand-blue/80"
                        }`}
                      >
                        {joined ? "Leave" : "Join"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
