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
  TrendingUp,
  Award,
  Crown,
  Sparkles,
  Info
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Cell
} from "recharts";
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

  // Screening Time loggers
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
      // Mock Wrapped format
      setWeeklyReport({
        weekRange: "May 26 – Jun 02",
        lifeScore: 82,
        studyHours: stats.totalHours || 6,
        sleepAverage: 7.7,
        hydrationConsistency: "88%",
        habitCompletion: "74%",
        bestMood: "Excellent (Morning)",
        unlockedAchievement: "Aura of Discipline (unlocked)",
        burnoutRisk: "Low (Energy balances intact)",
        improvementArea: "Incorporate regular micro-stretches during your 50-minute coding sprints."
      });
      setReportLoading(false);
    }, 1500);
  };

  // Calculations for Life Score
  // Calculated from Sleep, Diet checkmarks, Hydration progress, Mood check-in, Habit check-in, Workout duration, Steps count, Deep Work duration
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

  // Chart data generators
  const analyticsData = [
    { name: "Mon", study: 45, sleep: 7.2, water: 2200, mood: 75, energy: 80 },
    { name: "Tue", study: 120, sleep: 8.0, water: 3000, mood: 90, energy: 88 },
    { name: "Wed", study: 90, sleep: 6.5, water: 1800, mood: 70, energy: 60 },
    { name: "Thu", study: 180, sleep: 7.8, water: 3100, mood: 85, energy: 85 },
    { name: "Fri", study: 160, sleep: 7.5, water: 2800, mood: 80, energy: 80 },
    { name: "Sat", study: 240, sleep: 8.3, water: 3300, mood: 95, energy: 95 },
    { name: "Sun", study: 75, sleep: 8.5, water: 3000, mood: 90, energy: 90 },
  ];

  // Daily quest checklist
  const quests: DailyQuest[] = [
    { id: "q1", text: "Study focus segment exceeding 45 mins", type: "study", targetValue: 45, currentValue: Math.round(studyHours * 60), completed: studyHours * 60 >= 45, xpReward: 15 },
    { id: "q2", text: "Drink at least 2.5L representing cognitive hydration", type: "water", targetValue: 2500, currentValue: activeMetric.dietWaterIntakeMl ?? 0, completed: (activeMetric.dietWaterIntakeMl ?? 0) >= 2500, xpReward: 20 },
    { id: "q3", text: "Accomplish active workout or stretching log", type: "workout", targetValue: 30, currentValue: activeMetric.workoutMinutes ?? 0, completed: (activeMetric.workoutMinutes ?? 0) >= 30, xpReward: 15 },
    { id: "q4", text: "Pedometer tracking exceed 6,000 steps", type: "steps", targetValue: 6000, currentValue: activeMetric.stepsCount ?? 0, completed: (activeMetric.stepsCount ?? 0) >= 6000, xpReward: 25 },
  ];

  // Competitive rank systems
  // Bronze -> Silver -> Gold -> Platinum -> Diamond -> Master -> Legend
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

  return (
    <div className="space-y-6">
      
      {/* Centered Premium Title Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-4 border-b border-white/5 space-y-3 md:space-y-0">
        <div>
          <h2 className="text-xl font-display font-bold tracking-tight text-white flex items-center space-x-2">
            <Compass className="w-5 h-5 text-brand-blue" />
            <span>Growth OS & Life RPG</span>
          </h2>
          <p className="text-[10px] text-slate-400 uppercase tracking-widest font-mono mt-1">
            Improve sleep, health, discipline & focus daily
          </p>
        </div>

        {/* Date Selection Control & League Medal */}
        <div className="flex items-center space-x-2.5">
          <div className={`px-3 py-1.5 rounded-xl border flex items-center space-x-2 text-xs font-bold font-sans ${userLeague.color}`}>
            <span>{userLeague.icon}</span>
            <span>League: {userLeague.name}</span>
          </div>

          <div className="flex items-center bg-brand-bg border border-white/5 rounded-xl p-1 shrink-0">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent border-0 text-white font-sans text-xs focus:ring-0 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Primary Life OS internal Sub-Navigation menu tabs */}
      <div className="grid grid-cols-5 gap-1.5 p-1 bg-white/[0.01] border border-white/5 rounded-2xl shrink-0">
        {[
          { id: 'dashboard', label: 'Overviews', icon: Compass },
          { id: 'health', label: 'Life Metrics', icon: Activity },
          { id: 'habits', label: 'Habits & Quests', icon: Target },
          { id: 'coach', label: 'AI Performance', icon: Brain },
          { id: 'social', label: 'Study Clubs', icon: Users },
        ].map((sub) => {
          const Icon = sub.icon;
          const isActive = activeSubTab === sub.id;
          return (
            <button
              key={sub.id}
              onClick={() => { synth.playTick(); setActiveSubTab(sub.id as any); }}
              className={`flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-2 py-2 px-1 text-center rounded-xl transition-all font-sans uppercase font-bold tracking-wider text-[10px] sm:text-xs ${
                isActive
                  ? "bg-brand-blue text-white shadow-xl shadow-brand-blue/10 border border-brand-blue/30 scale-105"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="leading-none sm:inline-block truncate max-w-full">{sub.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: DUST DOCK OVERVIEW */}
      {activeSubTab === 'dashboard' && (
        <div className="space-y-6">
          
          {/* Bento-style dashboard: Flagship Life Score and separate life levels */}
          <div className="grid grid-cols-1 lg:col-span-12 lg:grid-cols-12 gap-6">

            {/* Left Box: Flagship Neon-fused Circular Life Score indicator */}
            <div className="lg:col-span-4 glass-panel rounded-2xl p-6 flex flex-col justify-center items-center text-center relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-[#4DA8FF]/10 rounded-full blur-[40px] pointer-events-none" />
              
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#4DA8FF] mb-4">Overall Life Score</h3>

              {/* Glowing circular outer dial */}
              <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                  {/* Background track circle */}
                  <circle cx="60" cy="60" r="48" className="stroke-white/5 fill-none" strokeWidth="6" />
                  {/* Glowing progress track Circle */}
                  <circle
                    cx="60"
                    cy="60"
                    r="48"
                    className="stroke-[#4DA8FF] fill-none transition-all duration-1000"
                    strokeWidth="6"
                    strokeDasharray={2 * Math.PI * 48}
                    strokeDashoffset={2 * Math.PI * 48 * (1 - flagLifeScore / 100)}
                    strokeLinecap="round"
                    style={{ filter: "drop-shadow(0 0 6px rgba(77, 168, 255, 0.4))" }}
                  />
                </svg>

                {/* Score value centered overlay */}
                <div className="absolute flex flex-col items-center">
                  <span className="text-4xl font-display font-bold text-white tracking-widest">{flagLifeScore}</span>
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest leading-none mt-1">Index</span>
                </div>
              </div>

              {/* Status commentary */}
              <p className="text-xs text-slate-400 font-sans mt-5 max-w-[210px] leading-relaxed">
                {flagLifeScore >= 80 ? "🔥 Exceptional! Your health, focus and consistency levels are synced perfectly!" : 
                 flagLifeScore >= 60 ? "💪 Positive stability. Try logging water intake or workout time to push past 80!" : 
                 "⚠️ Low optimization state. Your brain processes learning significantly faster with proper rest and hydration."}
              </p>
            </div>

            {/* Right Box: RPG levels indicators */}
            <div className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-brand-lime text-left pb-1 border-b border-white/5">
                RPG Progression Dimensions
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { name: "Learning Level", level: learningLevel, val: studyHoursCombined / 3600, limit: 120, unit: "hrs study", barColor: "bg-brand-blue", desc: "Gain XP by studying regularly" },
                  { name: "Health Level", level: healthLevel, val: Math.round(healthXp), limit: 1000, unit: "pts logged", barColor: "bg-emerald-500", desc: "Add water, workouts & steps" },
                  { name: "Discipline Level", level: disciplineLevel, val: habitsChecked, limit: 10, unit: "habits tracked", barColor: "bg-brand-purple", desc: "Log early sleeping & reading" },
                  { name: "Consistency Level", level: consistencyLevel, val: stats.streak || 1, limit: 30, unit: "days streak", barColor: "bg-brand-cyan", desc: "Maintain water & focus streaks" },
                  { name: "Focus Level", level: focusLevel, val: stats.focusScore || 70, limit: 100, unit: "points index", barColor: "bg-rose-500", desc: "Achieve deep focus timer sprints" },
                ].map((dim) => {
                  return (
                    <div key={dim.name} className="p-3 bg-white/[0.01] border border-white/5 rounded-xl text-left">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-bold text-white uppercase">{dim.name}</span>
                        <span className="font-mono text-xs font-black text-brand-lime">LVL {dim.level}</span>
                      </div>
                      
                      {/* Metric bar progress track */}
                      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden my-1.5">
                        <div className={`h-full ${dim.barColor} transition-all`} style={{ width: `${Math.min(100, (dim.val / dim.limit) * 100)}%` }} />
                      </div>
                      
                      <div className="flex justify-between text-[9px] font-mono text-slate-500">
                        <span>{dim.desc}</span>
                        <span className="uppercase">{Math.round(dim.val)}/{dim.limit} {dim.unit}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Center visual widget: Interactive Adopted Study Pet details */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* Adopt/View Virtual Study Pet */}
            <div className="lg:col-span-6 glass-panel rounded-2xl p-6 text-left relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-brand-purple/10 rounded-full blur-[50px] pointer-events-none" />
              
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-brand-purple mb-4 flex items-center space-x-2">
                <span>👾 Virtual Study Pet companion</span>
                {curPet && <span className="bg-brand-purple/20 text-brand-purple text-[8px] px-1.5 py-0.5 rounded font-bold uppercase border border-brand-purple/30">Adopted</span>}
              </h3>

              {!curPet ? (
                <div className="space-y-4">
                  <p className="text-xs text-slate-400">
                    Adopt a digital study companion! Your pet grows, level ups, and gains happiness as you study, complete healthy nutrition, and drink water.
                  </p>
                  
                  <div className="grid grid-cols-5 gap-2">
                    {[
                      { type: 'panda', emoji: '🐼', name: 'Panda' },
                      { type: 'cat', emoji: '🐱', name: 'Kitten' },
                      { type: 'dog', emoji: '🐶', name: 'Puppy' },
                      { type: 'owl', emoji: '🦉', name: 'Owl' },
                      { type: 'fox', emoji: '🦊', name: 'Fox' },
                    ].map((p) => (
                      <button
                        key={p.type}
                        onClick={() => { synth.playTick(); setPetAdoptType(p.type as any); }}
                        className={`flex flex-col items-center justify-center p-2 rounded-xl border transition-all text-center ${
                          petAdoptType === p.type ? "bg-brand-purple/20 border-brand-purple" : "bg-white/[0.01] border-white/5"
                        }`}
                      >
                        <span className="text-2xl mb-1">{p.emoji}</span>
                        <span className="text-[9px] font-sans font-semibold text-white truncate max-w-full">{p.name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex space-x-2.5">
                    <input
                      type="text"
                      placeholder="Assign pet name (e.g. Pixel)"
                      value={petAdoptName}
                      onChange={(e) => setPetAdoptName(e.target.value)}
                      className="flex-1 bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-purple"
                    />
                    <button
                      onClick={() => {
                        if (petAdoptName.trim()) {
                          synth.playAchievement();
                          adoptPet(petAdoptType, petAdoptName);
                        }
                      }}
                      className="px-4 py-2 bg-brand-purple text-white text-xs font-bold uppercase rounded-xl hover:bg-brand-purple-hover"
                    >
                      Adopt
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center space-x-5">
                  {/* Large visual rendering */}
                  <div className="relative w-24 h-24 rounded-2xl bg-brand-dark/50 flex flex-col items-center justify-center border border-brand-purple/20 shrink-0">
                    <span className="text-5xl animate-bounce">
                      {curPet.type === 'cat' && '🐱'}
                      {curPet.type === 'dog' && '🐶'}
                      {curPet.type === 'owl' && '🦉'}
                      {curPet.type === 'fox' && '🦊'}
                      {curPet.type === 'panda' && '🐼'}
                    </span>
                    <span className="absolute bottom-1 bg-brand-purple text-white text-[8px] font-bold px-1.5 rounded-full uppercase">
                      Lvl {curPet.level}
                    </span>
                  </div>

                  <div className="flex-1 space-y-2.5 min-w-0 text-left">
                    <div>
                      <h4 className="text-sm font-bold text-white truncate">{curPet.name}</h4>
                      <p className="text-[10px] text-slate-400 capitalize">{curPet.type} study companion</p>
                    </div>

                    {/* Progress tracking */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[9px] font-mono text-slate-500">
                        <span>Happiness: {curPet.happiness}%</span>
                        <span>XP Progress: {curPet.xp % 100}/100</span>
                      </div>
                      <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-purple transition-all" style={{ width: `${curPet.xp % 100}%` }} />
                      </div>
                    </div>

                    <button
                      onClick={() => interactWithPet()}
                      className="w-full py-1.5 bg-brand-purple/10 hover:bg-brand-purple/20 text-brand-purple border border-brand-purple/20 hover:border-brand-purple/35 text-[10px] font-bold uppercase rounded-lg transition-all"
                    >
                      🌟 Feed & Play!
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right side: Daily Quest System checklist */}
            <div className="lg:col-span-6 glass-panel rounded-2xl p-6 text-left">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#FF9E2C] mb-4 flex items-center space-x-2">
                <span>🛡️ Daily Life Quest checklist</span>
                <span className="bg-amber-500/10 text-[#FF9E2C] text-[8px] px-1.5 py-0.5 rounded border border-amber-500/20 font-bold">RESETS DAILY</span>
              </h3>

              <div className="space-y-3">
                {quests.map((q) => (
                  <div key={q.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.01] border border-white/5">
                    <div className="flex items-center space-x-3.5 min-w-0">
                      {q.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-[#FF9E2C] shrink-0" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-white/20 shrink-0" />
                      )}
                      
                      <div className="text-left min-w-0">
                        <p className={`text-xs font-semibold truncate ${q.completed ? "text-slate-400 line-through" : "text-white"}`}>
                          {q.text}
                        </p>
                        <p className="text-[9px] font-mono text-slate-500 mt-0.5 uppercase">
                          Progress: {q.currentValue} / {q.targetValue}
                        </p>
                      </div>
                    </div>

                    <span className="text-[10px] font-mono text-[#FF9E2C] font-semibold bg-[#FF9E2C]/10 px-2 py-0.5 rounded shrink-0">
                      +{q.xpReward} XP
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Bottom stats row: workout win timeline journal */}
          <div className="glass-panel rounded-2xl p-6 text-left">
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 mb-4 pb-2 border-b border-white/5">
              Daily Wins & reflections Timeline
            </h3>

            {dailyMetrics.filter(m => m.biggestWin || m.reflectionWentWell).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Sparkles className="w-8 h-8 text-slate-700 mb-2" />
                <p className="text-xs text-slate-400 uppercase font-sans">No daily wins documented for this selected period.</p>
                <button
                  onClick={() => setActiveSubTab('health')}
                  className="mt-3 px-4 py-1.5 bg-brand-blue/10 hover:bg-brand-blue/20 text-brand-blue border border-brand-blue/20 text-[10px] font-bold uppercase rounded-lg transition-all"
                >
                  Document Daily Win
                </button>
              </div>
            ) : (
              <div className="space-y-4 max-h-[220px] overflow-y-auto pr-2">
                {dailyMetrics.filter(m => m.biggestWin || m.reflectionWentWell).map((m) => (
                  <div key={m.id} className="relative pl-5 border-l border-white/10 text-left">
                    <div className="absolute left-[-4.5px] top-1 w-2 h-2 rounded-full bg-brand-lime" />
                    
                    <div className="flex justify-between items-center bg-white/[0.01] border border-white/5 rounded-xl p-3">
                      <div className="text-left min-w-0 flex-1">
                        <span className="text-[9px] font-mono text-slate-500 uppercase font-semibold">{m.id}</span>
                        {m.biggestWin && (
                          <p className="text-xs font-bold text-white mt-1 flex items-center space-x-1.5 truncate">
                            <span className="text-amber-400">🏆 Win:</span>
                            <span>{m.biggestWin}</span>
                          </p>
                        )}
                        {m.reflectionWentWell && (
                          <p className="text-[10px] text-slate-300 mt-0.5 line-clamp-1">
                            {m.reflectionWentWell}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 2: HEALTH & REST LOGS */}
      {activeSubTab === 'health' && (
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* 1. Sleep Trackers UI */}
            <div className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-4 text-left">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#93C5FD] flex items-center space-x-2">
                  <Moon className="w-4 h-4" />
                  <span>1. Sleep & rest tracking</span>
                </h3>
                <span className="text-[10px] font-mono text-slate-500">Sleep Score: {activeMetric.sleepScore || 80}/100</span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">睡 Bedtime</label>
                  <input
                    type="time"
                    value={sleepBed}
                    onChange={(e) => setSleepBed(e.target.value)}
                    className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">醒 Wake time</label>
                  <input
                    type="time"
                    value={sleepWake}
                    onChange={(e) => setSleepWake(e.target.value)}
                    className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Hours</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="18"
                    value={sleepDuration}
                    onChange={(e) => setSleepDuration(Number(e.target.value))}
                    className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Qual (1-5)</label>
                  <select
                    value={sleepQuality}
                    onChange={(e) => setSleepQuality(Number(e.target.value))}
                    className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  >
                    <option value={1}>1 (Poor)</option>
                    <option value={2}>2 (Restless)</option>
                    <option value={3}>3 (Normal)</option>
                    <option value={4}>4 (Good)</option>
                    <option value={5}>5 (Deep)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">Energy (1-5)</label>
                  <select
                    value={wakeEnergy}
                    onChange={(e) => setWakeEnergy(Number(e.target.value))}
                    className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                  >
                    <option value={1}>1 (Exhausted)</option>
                    <option value={2}>2 (Sluggish)</option>
                    <option value={3}>3 (Balanced)</option>
                    <option value={4}>4 (Active)</option>
                    <option value={5}>5 (Sublime)</option>
                  </select>
                </div>
              </div>

              <button
                onClick={handleUpdateSleep}
                className="w-full py-2 bg-blue-500/10 hover:bg-blue-500/20 text-[#93C5FD] border border-blue-500/20 hover:border-blue-500/35 text-xs font-bold uppercase rounded-xl transition-all"
              >
                Log Sleep Session
              </button>
            </div>

            {/* 2. Water / Hydration logs UI */}
            <div className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-4 text-left">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#38BDF8] flex items-center space-x-2">
                  <Droplet className="w-4 h-4 text-brand-blue" />
                  <span>2. Hydration engine</span>
                </h3>
                <span className="text-[10px] font-mono text-slate-500">Streak: {activeMetric.hydrationStreak ?? 0}d</span>
              </div>

              {/* Animated Bottle layout */}
              <div className="flex items-center justify-around space-x-6 p-4 bg-white/[0.005] rounded-xl border border-white/5">
                
                {/* Visual bottle representation */}
                <div className="relative w-16 h-32 border-2 border-white/20 rounded-t-lg rounded-b-2xl overflow-hidden shrink-0 flex items-end">
                  {/* Cap */}
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-6 h-2 bg-slate-700 rounded-sm" />
                  
                  {/* Filled level */}
                  <div
                    className="w-full bg-brand-blue/50 transition-all duration-700 shadow-[0_0_15px_rgba(77,168,255,0.3)]"
                    style={{ height: `${Math.min(100, Math.round(((activeMetric.dietWaterIntakeMl ?? 0) / (activeMetric.hydrationGoalMl || 3000)) * 100))}%` }}
                  />

                  {/* Glass reflections */}
                  <div className="absolute inset-y-0 right-1 w-1 bg-white/10" />

                  {/* Inner text metric */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-[10px] font-mono font-black text-white bg-slate-900/60 px-1 rounded">
                      {activeMetric.dietWaterIntakeMl ?? 0} ml
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-2">
                  <span className="text-xs font-semibold text-white uppercase block">Quick incremental add</span>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => handleQuickAddWater(250)}
                      className="py-1.5 rounded-lg bg-brand-blue/15 hover:bg-brand-blue/30 border border-brand-blue/30 text-[10px] font-mono font-bold uppercase text-white"
                    >
                      +250 mL
                    </button>
                    <button
                      onClick={() => handleQuickAddWater(500)}
                      className="py-1.5 rounded-lg bg-brand-blue/15 hover:bg-brand-blue/30 border border-brand-blue/30 text-[10px] font-mono font-bold uppercase text-white"
                    >
                      +500 mL
                    </button>
                    <button
                      onClick={() => handleQuickAddWater(750)}
                      className="py-1.5 rounded-lg bg-brand-blue/15 hover:bg-brand-blue/30 border border-brand-blue/30 text-[10px] font-mono font-bold uppercase text-white"
                    >
                      +750 mL
                    </button>
                    <button
                      onClick={async () => {
                        synth.playTick();
                        await saveDailyMetric(selectedDate, { dietWaterIntakeMl: 0, hydrationLoggedMl: 0 });
                      }}
                      className="py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-[10px] font-mono font-bold uppercase text-red-400"
                    >
                      Clear
                    </button>
                  </div>

                  <p className="text-[9px] text-slate-500 font-mono text-left leading-tight">
                    Recommended daily hydration index is 3000 mL to sustain cognitive focus speed.
                  </p>
                </div>

              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* 3. Diet & Nutrition checklists */}
            <div className="lg:col-span-4 glass-panel rounded-2xl p-6 text-left space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-brand-lime flex items-center space-x-2 border-b border-white/5 pb-2">
                <ShieldCheck className="w-4 h-4 text-brand-lime" />
                <span>3. Diet Checkmarks</span>
              </h3>

              <div className="space-y-2.5">
                {[
                  { key: "dietAteBreakfast", label: "🍳 Breakfast consumed" },
                  { key: "dietFruits", label: "🍎 Fruit portion achieved" },
                  { key: "dietVegetables", label: "🥦 Veggie portion achieved" },
                  { key: "dietProtein", label: "🥩 High protein balance" },
                  { key: "dietAvoidedJunk", label: "🚫 Avoided Junk Food" },
                  { key: "dietAvoidedSugar", label: "🚫 Avoided Sugary Drinks" },
                ].map((d) => {
                  const checked = !!(activeMetric as any)[d.key];
                  return (
                    <button
                      key={d.key}
                      onClick={async () => {
                        synth.playTick();
                        await saveDailyMetric(selectedDate, {
                          [d.key]: !checked
                        });
                      }}
                      className="w-full flex items-center justify-between p-2 rounded-xl bg-white/[0.005] border border-white/5 hover:border-white/10 hover:bg-white/[0.015] transition-all text-left"
                    >
                      <span className="text-xs text-white">{d.label}</span>
                      {checked ? (
                        <CheckCircle2 className="w-4.5 h-4.5 text-brand-lime shrink-0" />
                      ) : (
                        <div className="w-4.5 h-4.5 rounded-full border border-white/20 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Workout / Steps / Activity logs */}
            <div className="lg:col-span-4 glass-panel rounded-2xl p-6 text-left space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#FF9E2C] flex items-center space-x-2 border-b border-white/5 pb-2">
                <Flame className="w-4 h-4 text-[#FF9E2C]" />
                <span>4. Workout & pedometer</span>
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[9px] font-mono text-slate-400 uppercase mb-1">Workout min</label>
                  <input
                    type="number"
                    value={workoutMin}
                    onChange={(e) => setWorkoutMin(Number(e.target.value))}
                    className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-mono text-slate-400 uppercase mb-1">Workout type</label>
                  <select
                    value={workoutType}
                    onChange={(e) => setWorkoutType(e.target.value)}
                    className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1 text-xs text-white"
                  >
                    <option value="Gym">Gym</option>
                    <option value="Running">Running</option>
                    <option value="Walking">Walking</option>
                    <option value="Cycling">Cycling</option>
                    <option value="Yoga">Yoga</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[9px] font-mono text-slate-400 uppercase mb-1">Steps logged today</label>
                <input
                  type="number"
                  value={stepsCount}
                  onChange={(e) => setStepsCount(Number(e.target.value))}
                  className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white"
                />
              </div>

              <button
                onClick={handleUpdateWorkout}
                className="w-full py-2 bg-amber-500/10 hover:bg-amber-500/20 text-[#FF9E2C] border border-amber-500/20 hover:border-amber-500/35 text-xs font-bold uppercase rounded-xl transition-all"
              >
                Log Physical Activity
              </button>
            </div>

            {/* 5. Screen Time tracker */}
            <div className="lg:col-span-4 glass-panel rounded-2xl p-6 text-left space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#F43F5E] flex items-center space-x-2 border-b border-white/5 pb-2">
                <ScreenShare className="w-4 h-4 text-[#F43F5E]" />
                <span>5. SCREEN TIME tracker</span>
              </h3>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[8px] font-mono text-slate-400 uppercase mb-1">Social m</label>
                  <input
                    type="number"
                    value={socialMin}
                    onChange={(e) => setSocialMin(Number(e.target.value))}
                    className="w-full bg-brand-bg border border-white/5 rounded-lg px-2 py-1 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[8px] font-mono text-slate-400 uppercase mb-1">Ent m</label>
                  <input
                    type="number"
                    value={entMin}
                    onChange={(e) => setEntMin(Number(e.target.value))}
                    className="w-full bg-brand-bg border border-white/5 rounded-lg px-2 py-1 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[8px] font-mono text-slate-400 uppercase mb-1">Prod m</label>
                  <input
                    type="number"
                    value={prodMin}
                    onChange={(e) => setProdMin(Number(e.target.value))}
                    className="w-full bg-brand-bg border border-white/5 rounded-lg px-2 py-1 text-xs text-white"
                  />
                </div>
              </div>

              <div className="space-y-1 p-2 bg-white/[0.005] border border-white/5 rounded-xl text-[9px] font-mono text-slate-400">
                <div className="flex justify-between">
                  <span>Social + Ent:</span>
                  <span>{socialMin + entMin} mins</span>
                </div>
                <div className="flex justify-between text-rose-400 font-bold">
                  <span>Focus Loss Estimate:</span>
                  <span>{Math.round((socialMin + entMin) * 0.4)} mins</span>
                </div>
              </div>

              <button
                onClick={handleUpdateScreenTime}
                className="w-full py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-[#FF8596] border border-rose-500/20 hover:border-rose-500/35 text-xs font-bold uppercase rounded-lg transition-all"
              >
                Log Screen usage
              </button>
            </div>

          </div>

          {/* Reflections and Biggest Win logs */}
          <div className="glass-panel rounded-2xl p-6 text-left space-y-4">
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#C084FC] flex items-center space-x-2 border-b border-white/5 pb-2">
              <Award className="w-4 h-4 text-[#C084FC]" />
              <span>6. Mental clarity - win journal & reflection</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">🏆 Biggest win of the day</label>
                <input
                  type="text"
                  placeholder="e.g. Solved 20 DSA questions / shipped compiler design"
                  value={biggestWinInput}
                  onChange={(e) => setBiggestWinInput(e.target.value)}
                  onBlur={handleUpdateReflections}
                  className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-purple"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">🌟 What did I learn today?</label>
                <input
                  type="text"
                  placeholder="e.g. Spaced active recall works flawlessly"
                  value={reflectionLearnedInput}
                  onChange={(e) => setReflectionLearnedInput(e.target.value)}
                  onBlur={handleUpdateReflections}
                  className="w-full bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-purple"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">💚 What went well today?</label>
                <textarea
                  rows={2}
                  placeholder="e.g. High focus energy bands in early morning sector"
                  value={reflectionWentWellInput}
                  onChange={(e) => setReflectionWentWellInput(e.target.value)}
                  onBlur={handleUpdateReflections}
                  className="w-full bg-brand-bg border border-white/5 rounded-xl p-2 text-xs text-white focus:outline-none focus:border-brand-purple"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase mb-1">💔 What didn't go well / to improve tomorrow?</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Digital screen notifications disrupted studies in afternoon"
                  value={reflectionImproveTomorrowInput}
                  onChange={(e) => setReflectionImproveTomorrowInput(e.target.value)}
                  onBlur={handleUpdateReflections}
                  className="w-full bg-brand-bg border border-white/5 rounded-xl p-2 text-xs text-white focus:outline-none focus:border-brand-purple"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={handleUpdateReflections}
                className="px-4 py-2 bg-purple-500/10 hover:bg-purple-500/20 text-[#D8B4FE] border border-purple-500/20 hover:border-purple-500/35 text-xs font-bold uppercase rounded-xl transition-all"
              >
                Save Reflections & Journal
              </button>
            </div>
          </div>

        </div>
      )}

      {/* TAB 3: HABITS CHECK-IN & QUESTS */}
      {activeSubTab === 'habits' && (
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
            
            {/* Habits management and checklists */}
            <div className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-4 text-left">
              <div className="flex justify-between items-center pb-2 border-b border-white/5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#2DD4BF] flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-brand-lime" />
                  <span>Daily Habit Matrix logs</span>
                </h3>
                <span className="text-[10px] font-mono text-[#2DD4BF] bg-[#2DD4BF]/10 px-2 py-0.5 rounded">
                  Habit Score: {activeMetric.habitsCompleted?.length ? Math.round((activeMetric.habitsCompleted.length / 5) * 100) : 0}%
                </span>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Check off habits to earn Health & Discipline experience points. Building consistency here directly feeds your digital companion pet!
              </p>

              {/* Grid selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-2">
                {HABIT_PRESETS.map((p) => {
                  const completed = activeMetric.habitsCompleted?.includes(p.id) || false;
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleToggleHabit(p.id)}
                      className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all pointer-events-auto ${
                        completed
                          ? "bg-brand-lime/10 border-brand-lime/40 shadow-[0_0_15px_rgba(206,255,77,0.05)]"
                          : "bg-white/[0.015] border-white/5 hover:bg-white/[0.025] hover:border-white/10"
                      }`}
                    >
                      <div className="flex items-center space-x-3 text-left">
                        <span className="text-xl shrink-0">{p.icon}</span>
                        <div>
                          <p className="text-xs font-bold text-white uppercase">{p.name}</p>
                          <span className="text-[9px] font-mono text-slate-500 uppercase">{p.category}</span>
                        </div>
                      </div>

                      {completed ? (
                        <CheckCircle2 className="w-5 h-5 text-brand-lime shrink-0" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-white/20 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* GitHub contribution log helper (Simulated historical habits checklist of last 14 days) */}
              <div className="pt-4 mt-4 border-t border-white/5 space-y-3">
                <h4 className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">
                  Last 15 days consistency graph
                </h4>
                
                <div className="flex items-center space-x-1 overflow-x-auto py-1">
                  {Array.from({ length: 15 }).map((_, i) => {
                    const daysAgo = 14 - i;
                    const date = new Date();
                    date.setDate(date.getDate() - daysAgo);
                    const dateStr = date.toISOString().split('T')[0];
                    const loggedDay = dailyMetrics.find(m => m.id === dateStr);
                    const completionCount = loggedDay?.habitsCompleted?.length || 0;
                    
                    let bg = "bg-white/5";
                    if (completionCount >= 4) bg = "bg-brand-[#CEFF4D]"; // High
                    else if (completionCount >= 2) bg = "bg-emerald-600"; // Mid
                    else if (completionCount > 0) bg = "bg-emerald-900"; // Low

                    return (
                      <div key={dateStr} className="relative group shrink-0">
                        <div className={`w-6 h-6 rounded-md ${bg} border border-white/5 transition-all hover:scale-110 cursor-pointer`} />
                        <span className="absolute bottom-7 left-1/2 -translate-x-1/2 scale-0 group-hover:scale-100 bg-slate-950 text-white font-mono text-[8px] px-1.5 py-0.5 rounded border border-white/10 z-50 whitespace-nowrap">
                          {dateStr}: {completionCount} habits logged
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[8px] font-mono text-slate-500">
                  <span>14 days ago</span>
                  <span>Today</span>
                </div>
              </div>

            </div>

            {/* AI Burnout prediction visualizers */}
            <div className="lg:col-span-4 glass-panel rounded-2xl p-6 text-left space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-rose-400 flex items-center space-x-2 border-b border-white/5 pb-2">
                <TrendingUp className="w-4 h-4 text-rose-400" />
                <span>Burnout risk analyzer</span>
              </h3>

              {/* Diagnostic Card */}
              <div className="p-3 bg-white/[0.01] border border-white/5 rounded-xl space-y-2.5">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase">AURA OF CLARITY</h4>
                    <p className="text-[9px] font-mono text-slate-500 leading-none">Risk rating: Exceptionally Low</p>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Your hydration records, sleep duratios, and study routines indicate positive alignment. Brain cells are fully recovered and processing memory optimally.
                </p>
              </div>

              {/* Screen Time analysis insights block */}
              <div className="p-3 bg-white/[0.01] border border-white/5 rounded-xl space-y-2 text-[10px] font-sans">
                <p className="font-semibold text-[#FF8596] uppercase flex items-center space-x-1.5">
                  <Info className="w-3.5 h-3.5" />
                  <span>Interactive insights</span>
                </p>
                <p className="text-slate-400 leading-relaxed">
                  "Reducing mindless social media scrolls by just 30 minutes tonight will retrieve an estimated 10% memory consolidation bandwidth during rest."
                </p>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* TAB 4: AI COACH AND COGNITIVE REPORTS */}
      {activeSubTab === 'coach' && (
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
            
            {/* AI Advisor Conversation space */}
            <div className="lg:col-span-7 glass-panel rounded-2xl p-6 text-left space-y-4 flex flex-col h-[520px]">
              
              <div className="pb-2 border-b border-white/5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#A78BFA] flex items-center space-x-2">
                  <Brain className="w-4 h-4 text-brand-purple" />
                  <span>Study & Life Performance AI Coach</span>
                </h3>
              </div>

              {/* Dialogue history context */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1 min-h-0 text-left">
                
                {/* Intro message */}
                <div className="p-3.5 rounded-2xl bg-[#A78BFA]/5 border border-[#A78BFA]/10 max-w-[90%] float-left text-left">
                  <p className="text-xs text-white leading-relaxed font-sans">
                    Hello! I am your <strong>Core Advisor Performance Coach</strong>. I analyze your daily sleep routines, study segment lengths, hydration intake logs, and focus streams to formulate deep, scientifically-validated recovery and energy advice.
                  </p>
                  <p className="text-[10px] font-mono text-brand-purple uppercase font-bold mt-2">
                    ⚡ Ask me: "How does my poor sleep affect focus scores?" or "Suggest burnout recover steps"
                  </p>
                </div>

                {coachResponse && (
                  <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 max-w-[98%] float-left text-left pr-3">
                    <div className="text-slate-200 mt-1 space-y-3 font-sans text-xs prose prose-invert overflow-x-auto">
                      {coachResponse.split("\n\n").map((para, idx) => (
                        <p key={idx} className="leading-relaxed whitespace-pre-wrap">{para}</p>
                      ))}
                    </div>
                  </div>
                )}

              </div>

              {/* Chat Input block */}
              <div className="pt-2 border-t border-white/5 space-y-2">
                <div className="flex space-x-2">
                  <input
                    type="text"
                    placeholder="Enter message for AI Performance Advisor..."
                    value={coachInput}
                    onChange={(e) => setCoachInput(e.target.value)}
                    className="flex-1 bg-brand-bg border border-white/5 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-brand-purple"
                    onKeyDown={(e) => e.key === 'Enter' && handleAskCoach()}
                  />
                  <button
                    onClick={handleAskCoach}
                    disabled={coachLoading}
                    className="px-4 py-2 bg-brand-purple text-white text-xs font-bold uppercase rounded-xl hover:bg-brand-purple-hover shrink-0 disabled:opacity-50"
                  >
                    {coachLoading ? "Coaching..." : "Ask Coach"}
                  </button>
                </div>
              </div>

            </div>

            {/* Wrapped Spotify performance report cards */}
            <div className="lg:col-span-5 glass-panel rounded-2xl p-6 text-left space-y-5">
              
              <div className="pb-2 border-b border-white/5">
                <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#CEFF4D] flex items-center space-x-2">
                  <Trophy className="w-4 h-4 text-brand-lime" />
                  <span>AI Weekly Report Card (Wrapped dashboard)</span>
                </h3>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Analyze sleep history, focus segment levels, streak durations, and diet ratings to prepare a Spotify-Wrapped style report card with recommendations.
              </p>

              {!weeklyReport ? (
                <div className="flex flex-col items-center justify-center py-12 text-center bg-white/[0.005] border border-dashed border-white/5 rounded-2xl">
                  <Crown className="w-10 h-10 text-slate-700 mb-2 animate-pulse" />
                  <p className="text-xs text-slate-400 font-sans uppercase">No report card generated for this week.</p>
                  
                  <button
                    onClick={handleTriggerWeeklyReport}
                    disabled={reportLoading}
                    className="mt-4 px-5 py-2.5 bg-brand-lime hover:bg-brand-lime/80 text-black text-xs font-sans font-bold uppercase rounded-xl transition-all"
                  >
                    {reportLoading ? "Processing performance metrics..." : "Generate Performance Wrapped Card"}
                  </button>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-brand-purple/20 via-brand-cyan/5 to-slate-900 border border-brand-purple/20 space-y-3 text-left relative overflow-hidden shadow-2xl">
                  {/* Glowing halo decoration */}
                  <div className="absolute top-[-20%] right-[-10%] w-40 h-40 bg-brand-purple/25 rounded-full blur-[40px] pointer-events-none" />

                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] bg-brand-purple text-white px-2 py-0.5 rounded-full font-mono uppercase font-bold text-[8px]">
                        Weekly Spotlight
                      </span>
                      <h4 className="text-sm font-black text-white mt-1 uppercase tracking-tight font-display">Performance Wrapped</h4>
                    </div>
                    <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest font-black leading-none pt-1">
                      {weeklyReport.weekRange}
                    </span>
                  </div>

                  <div className="space-y-2 mt-4 text-[11px] font-sans border-t border-white/5 pt-3">
                    <div className="flex justify-between">
                      <span className="text-slate-400">🔥 Overall Life Score:</span>
                      <span className="text-[#CEFF4D] font-bold">{weeklyReport.lifeScore}/100</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">📚 Total Study logged:</span>
                      <span className="text-white font-bold">{weeklyReport.studyHours} hours</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">💤 Sleep Average:</span>
                      <span className="text-white font-bold">{weeklyReport.sleepAverage} hrs / night</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">🥤 Hydration Rating:</span>
                      <span className="text-white font-bold">{weeklyReport.hydrationConsistency} logged</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">🏅 Habit completing rate:</span>
                      <span className="text-white font-bold">{weeklyReport.habitCompletion} completed</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">🧠 Core Mood:</span>
                      <span className="text-white font-bold">{weeklyReport.bestMood}</span>
                    </div>
                  </div>

                  <div className="p-3 bg-slate-950/60 rounded-xl border border-white/5 space-y-1.5 text-[10px] leading-relaxed text-left">
                    <span className="font-bold text-brand-purple uppercase flex items-center space-x-1">
                      <Award className="w-3.5 h-3.5 text-brand-purple" />
                      <span>Advisor recovery directive:</span>
                    </span>
                    <p className="text-slate-300">
                      {weeklyReport.improvementArea}
                    </p>
                  </div>

                  <button
                    onClick={() => { synth.playTick(); setWeeklyReport(null); }}
                    className="w-full py-1 text-center text-[9px] font-mono text-slate-500 uppercase hover:text-white mt-1"
                  >
                    Clear wrapped report
                  </button>
                </div>
              )}

            </div>

          </div>

        </div>
      )}

      {/* TAB 5: STUDY CLUBS AND SOCIAL PARTNER */}
      {activeSubTab === 'social' && (
        <div className="space-y-6">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-left">
            
            {/* Accountability Partner */}
            <div className="lg:col-span-5 glass-panel rounded-2xl p-6 text-left space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-brand-cyan flex items-center space-x-2 border-b border-white/5 pb-2">
                <Users className="w-4 h-4 text-brand-cyan" />
                <span>Accountability Partner</span>
              </h3>

              {!accPartner ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Assign an accountability partner to share streaks, view progress, send nudge encouragements and receive mutual focus alerts!
                  </p>

                  <div className="flex space-x-2.5">
                    <input
                      type="text"
                      placeholder="Partner Username (e.g. Rachel)"
                      value={accNameInput}
                      onChange={(e) => setAccNameInput(e.target.value)}
                      className="flex-1 bg-brand-bg border border-white/5 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-brand-cyan"
                    />
                    <button
                      onClick={() => {
                        if (accNameInput.trim()) {
                          synth.playAchievement();
                          updateAccountability(accNameInput);
                          setAccNameInput("");
                        }
                      }}
                      className="px-4 py-1.5 bg-brand-cyan text-slate-950 font-sans font-bold uppercase text-xs rounded-xl hover:bg-brand-cyan-hover"
                    >
                      Assign
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-brand-cyan/10 border border-brand-cyan/20">
                    <div className="flex items-center space-x-3 text-left">
                      <div className="w-9 h-9 rounded-full bg-slate-900 border border-brand-cyan/30 flex items-center justify-center">
                        <span className="text-xl">🤝</span>
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-white uppercase">{accPartner.name}</h4>
                        <p className="text-[9px] font-mono text-slate-500 uppercase">Streak: {accPartner.streak || 1}d Mutual</p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-brand-cyan font-semibold uppercase bg-brand-cyan/20 px-2 py-0.5 rounded border border-brand-cyan/30">
                      Active Partner
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => sendEncouragement('buddy', 'Keep study segments intact! You are studying beautifully today! 🚀')}
                      className="py-1.5 bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 hover:border-white/10 text-[10px] font-bold text-white uppercase rounded-lg transition-all"
                    >
                      🔥 Send Fire
                    </button>
                    <button
                      onClick={() => sendEncouragement('buddy', "Make sure you log sleep by 11 PM tonight to recover memory bands! 💤")}
                      className="py-1.5 bg-white/[0.01] hover:bg-white/[0.03] border border-white/5 hover:border-white/10 text-[10px] font-bold text-white uppercase rounded-lg transition-all"
                    >
                      💤 Sleep Alert
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* Study groups, club entries */}
            <div className="lg:col-span-7 glass-panel rounded-2xl p-6 text-left space-y-4">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-[#CEFF4D] flex items-center space-x-2 border-b border-white/5 pb-2">
                <Trophy className="w-4 h-4 text-brand-lime" />
                <span>RPG study Clubs & teams</span>
              </h3>

              <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
                {STUDY_CLUBS.map((club) => {
                  const joined = userGroups.includes(club.name);
                  return (
                    <div key={club.id} className="flex justify-between items-center p-3 rounded-2xl bg-white/[0.01] border border-white/5 hover:border-white/10 transition-all">
                      <div className="text-left min-w-0 pr-3 flex-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="text-xs font-bold text-white uppercase truncate">{club.name}</h4>
                          <span className="text-[8px] font-mono text-slate-500">({club.defaultMembers + (joined ? 1 : 0)} participants)</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 lines-clamp-1">{club.desc}</p>
                        <p className="text-[9px] font-mono text-brand-lime uppercase mt-1">Shared Weekly: {club.goal}</p>
                      </div>

                      <button
                        onClick={() => {
                          synth.playTick();
                          if (joined) leaveGroup(club.name);
                          else joinGroup(club.name);
                        }}
                        className={`px-3.5 py-1.5 rounded-xl text-[10px] font-sans font-black uppercase shrink-0 transition-all ${
                          joined
                            ? "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
                            : "bg-brand-lime text-slate-950 hover:bg-brand-lime/80"
                        }`}
                      >
                        {joined ? "Leave Club" : "Join Club"}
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
