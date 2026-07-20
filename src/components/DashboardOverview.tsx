/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "./AppContext";
import {
  Flame,
  Clock,
  Target,
  Gauge,
  Sparkles,
  Trophy,
  Zap,
  CheckSquare,
  Activity,
  ArrowRight,
  TrendingUp,
  Moon,
  Droplet,
  Footprints,
  ChevronRight,
  MessageSquare,
  ShieldCheck,
  Calendar
} from "lucide-react";
import { formatHours, synth, getLevelAndProgress, getLocalDateStr } from "../utils";

interface DashboardOverviewProps {
  onNavigateToTab: (tab: string) => void;
}

const DASHBOARD_HABITS = [
  { id: "meditation", name: "Zen Meditation", icon: "🧘" },
  { id: "coding", name: "Write Code", icon: "💻" },
  { id: "exercise", name: "Workout / Gym", icon: "💪" },
  { id: "water", name: "Drink Water", icon: "🥤" },
];

export default function DashboardOverview({ onNavigateToTab }: DashboardOverviewProps) {
  const {
    user,
    stats,
    liveSessions,
    feedItems,
    achievements,
    goals,
    friendships,
    dailyMetrics,
    saveDailyMetric,
    challenges
  } = useApp();

  const [rightPanelTab, setRightPanelTab] = useState<'friends' | 'badges'>('friends');

  const handleQuickTabSelect = (tab: string) => {
    synth.playTick();
    onNavigateToTab(tab);
  };

  const todayStr = getLocalDateStr();
  const todayMetric = dailyMetrics.find((m) => m.id === todayStr) || { habitsCompleted: [] };

  // Calculate study hours of today
  const todaySessions = liveSessions.length > 0 ? [] : []; // fall back to today's logged sessions if any
  const todaySessionsFiltered = feedItems.filter(f => {
    return f.userId === user?.id && (new Date(f.timestamp).toDateString() === new Date().toDateString());
  });

  // Today study progress calculations
  const todayMinutes = todaySessionsFiltered.reduce((acc, f) => {
    // try to scrape minutes from feedback description if possible, else default
    return acc + 25; // default pomodoro
  }, 0);
  
  const studyTargetHours = 2.0;
  const todayHrs = stats.totalHours > 0 ? Math.min(stats.totalHours, 1.5) : 0; // estimate today contribution
  const studyProgressPct = Math.min(100, Math.round((todayHrs / studyTargetHours) * 100));

  const activeGoals = goals.filter((g) => g.status === "active");
  const activeFriendships = friendships.filter(f => f.status === 'accepted');

  // Standing calculation
  const selfRow = {
    id: user?.id || 'self',
    username: user?.username || 'You',
    avatar: user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    level: user?.level || 1,
    streak: stats.streak || 1,
    xp: stats.xp || 150,
    totalHours: stats.totalHours || 0,
    isSelf: true
  };
  const standings = [
    selfRow,
    ...activeFriendships.map(f => {
      const friendXp = f.xp || 150;
      const estimatedHours = f.totalHours || Math.round((friendXp / 60) * 10) / 10 || 2.5;
      return {
        id: f.id,
        username: f.username,
        avatar: f.avatar,
        level: f.level,
        streak: f.streak || 1,
        xp: friendXp,
        totalHours: estimatedHours,
        isSelf: false
      };
    })
  ].sort((a, b) => b.totalHours - a.totalHours);

  // Toggle habit on context
  const handleToggleHabit = async (habitId: string) => {
    synth.playTick();
    const list = todayMetric.habitsCompleted || [];
    const updated = list.includes(habitId)
      ? list.filter((i: string) => i !== habitId)
      : [...list, habitId];
    await saveDailyMetric(todayStr, {
      habitsCompleted: updated
    });
  };

  // Challenge info lookup
  const activeChallenge = challenges?.find(c => c.status === 'active');

  // Retrieve levels
  const studyProg = getLevelAndProgress(user?.studyXp !== undefined ? user.studyXp : (user?.xp || 150));
  const growthProg = getLevelAndProgress(user?.growthXp !== undefined ? user.growthXp : 100);

  // Life Score Calculation
  const sleepWeight = (todayMetric.sleepScore ?? 0) * 0.15;
  const dietWeight = (todayMetric.dietScore ?? 0) * 0.15;
  const hydProgress = Math.min(100, Math.round(((todayMetric.dietWaterIntakeMl ?? 0) / (todayMetric.hydrationGoalMl || 3000)) * 100));
  const hydWeight = hydProgress * 0.15;
  const stepsProgress = Math.min(100, Math.round(((todayMetric.stepsCount ?? 0) / (todayMetric.stepsGoal || 10000)) * 100));
  const stepsWeight = stepsProgress * 0.10;
  const habitsChecked = todayMetric.habitsCompleted?.length || 0;
  const habitsWeight = Math.min(100, (habitsChecked / 4) * 100) * 0.15;
  const workoutW = Math.min(100, ((todayMetric.workoutMinutes ?? 0) / 45) * 100) * 0.10;
  const screenW = (todayMetric.screenTimeScore ?? 100) * 0.10;
  const focusPointsW = (stats.focusScore || 72) * 0.10;

  const lifeScore = Math.min(100, Math.max(25, Math.round(
    sleepWeight + dietWeight + hydWeight + stepsWeight + habitsWeight + workoutW + screenW + focusPointsW
  )));

  return (
    <div className="space-y-8 pb-12">
      {/* 1. Peace-inducing and Premium Clean Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center py-2 relative z-10 gap-4">
        <div>
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mb-1">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </span>
          <h1 className="font-display font-bold text-2xl text-white tracking-tight flex items-center gap-2">
            <span>Focus calmly, <span className="text-[#4DA8FF]">{user?.username || "Forge Mate"}</span></span>
            <Sparkles className="font-sans w-5 h-5 text-brand-lime animate-pulse shrink-0" />
          </h1>
          <p className="text-slate-400 text-xs mt-1">
            Your personal digital sanctuary for active study and deep growth. Keep breathing and building.
          </p>
        </div>

        {/* Live Peers Indicator */}
        {liveSessions.length > 0 && (
          <div className="flex items-center space-x-2.5 bg-brand-blue/10 border border-brand-blue/15 px-3 py-1.5 rounded-full text-[11px] font-mono text-brand-blue shrink-0">
            <span className="w-2 h-2 rounded-full bg-brand-cyan animate-ping" />
            <span>{liveSessions.length} friend{liveSessions.length > 1 ? 's' : ''} active now</span>
          </div>
        )}
      </div>

      {/* ================= SECTION 1: TODAY'S FOCUS ================= */}
      <section className="space-y-4">
        <h2 className="text-xs font-mono text-slate-400 uppercase tracking-widest text-left pl-1">
          1. Today's Focus & Objectives
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Today Focus Hero Dashboard (Arc/Notion Card design) */}
          <div className="lg:col-span-8 bg-slate-900/40 border border-white/5 rounded-3xl p-6 sm:p-7 text-left relative overflow-hidden flex flex-col justify-between shadow-xl min-h-[320px]">
            <div className="absolute top-0 right-0 w-44 h-44 bg-brand-blue/5 rounded-full blur-[70px] pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-44 h-44 bg-brand-purple/5 rounded-full blur-[70px] pointer-events-none" />

            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/5">
                <div className="space-y-1">
                  <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">DAILY STUDY OBJECTIVE</span>
                  <div className="flex items-baseline space-x-2">
                    <h3 className="text-2xl font-display font-medium text-white">{todayHrs} hrs</h3>
                    <span className="text-xs text-slate-400">studies / {studyTargetHours} hours goal</span>
                  </div>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1.5 bg-rose-500/10 border border-rose-500/20 px-3 py-1 rounded-xl text-[10px] font-mono text-rose-400 font-bold uppercase">
                    <Flame className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                    <span>{stats.streak || 1} Day Streak</span>
                  </div>
                  
                  {activeChallenge && (
                    <div className="hidden sm:flex items-center space-x-1.5 bg-brand-purple/10 border border-brand-purple/20 px-3 py-1 rounded-xl text-[10px] font-mono text-brand-purple font-bold uppercase">
                      <Target className="w-3.5 h-3.5 text-brand-purple" />
                      <span>Versus Live Active</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Study Progress Bar */}
              <div className="py-6 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400">Hydrated Study Progress</span>
                  <span className="text-brand-blue font-bold font-mono">{studyProgressPct}% Completed</span>
                </div>
                <div className="w-full bg-slate-950/60 h-3 rounded-full border border-white/5 p-[2px] overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-brand-blue via-brand-purple to-brand-cyan h-full rounded-full transition-all duration-1000"
                    style={{ width: `${studyProgressPct}%` }}
                  />
                </div>
              </div>

              {/* Active Challenge and Quest HUD */}
              <div className="py-2.5">
                {activeChallenge ? (
                  <div className="flex items-start bg-brand-purple/5 border border-brand-purple/15 rounded-2xl p-4 space-x-3">
                    <Trophy className="w-5 h-5 text-brand-purple shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold text-white">Active Battle Challenge</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-normal">
                        Forte with <span className="text-brand-purple font-bold">{activeChallenge.friendName}</span>. Your Score: {activeChallenge.creatorScore}m vs Friend: {activeChallenge.friendScore}m. Target: {activeChallenge.targetValue}m.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start bg-slate-950/30 border border-white/5 rounded-2xl p-4 gap-3">
                    <ShieldCheck className="w-5 h-5 text-brand-lime shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-semibold text-white">Daily Focus Quest</h4>
                      <p className="text-[11px] text-slate-400 mt-1 leading-normal">
                        Complete at least 45 minutes of quiet focused study timer sprints today to complete your daily challenge and redeem <span className="text-brand-lime font-mono font-bold">+15 XP</span>.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="relative z-10 mt-6 pt-4 border-t border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <span className="text-[10px] font-mono text-slate-500 uppercase">
                {activeGoals.length > 0 ? `🎯 ${activeGoals.length} ACTIVE SUBJECT OVERALL OBJECTIVES` : "No urgent active deadlines"}
              </span>
              <button
                onClick={() => handleQuickTabSelect("timer")}
                className="px-5 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold uppercase transition-all duration-300 hover:scale-105 active:scale-95 shadow-md shadow-brand-blue/10 flex items-center justify-center space-x-2 cursor-pointer self-stretch sm:self-auto"
              >
                <Zap className="w-3.5 h-3.5 fill-white text-white animate-pulse" />
                <span>Start Focus Session</span>
              </button>
            </div>
          </div>

          {/* Today's Habit Tracker List checklist (Inter / Notion checklist) */}
          <div className="lg:col-span-4 bg-[#121A2B]/40 border border-white/5 rounded-3xl p-6 text-left flex flex-col justify-between shadow-md">
            <div>
              <div className="pb-3 border-b border-white/5 mb-4">
                <h3 className="font-display font-medium text-white text-sm flex items-center space-x-2">
                  <CheckSquare className="w-4 h-4 text-brand-cyan" />
                  <span>Today's Habits</span>
                </h3>
                <p className="text-[10px] text-slate-500 uppercase mt-0.5">Physical and mental consistency</p>
              </div>

              <div className="space-y-3">
                {DASHBOARD_HABITS.map((habit) => {
                  const completed = todayMetric.habitsCompleted?.includes(habit.id);
                  return (
                    <button
                      key={habit.id}
                      onClick={() => handleToggleHabit(habit.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border text-slate-300 text-xs transition-colors cursor-pointer ${
                        completed
                          ? "bg-slate-900/60 border-brand-cyan/25 text-white"
                          : "bg-slate-950/20 border-white/5 hover:border-white/10"
                      }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <span className="text-base shrink-0">{habit.icon}</span>
                        <span className={`font-semibold truncate ${completed ? 'line-through text-slate-500' : ''}`}>
                          {habit.name}
                        </span>
                      </div>
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0 ${
                        completed ? "bg-brand-cyan border-brand-cyan text-slate-950" : "border-slate-600"
                      }`}>
                        {completed && <span className="text-[9px] font-bold">✓</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => handleQuickTabSelect("life_os")}
              className="mt-6 w-full flex items-center justify-center space-x-1.5 py-2.5 bg-white/[0.02] hover:bg-white/[0.05] border border-white/5 rounded-xl text-[10px] font-mono font-bold uppercase text-slate-400 hover:text-white transition-colors"
            >
              <span>Manage Growth OS</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </section>

      {/* ================= SECTION 2: PROGRESS SNAPSHOT ================= */}
      <section className="space-y-4">
        <div className="flex justify-between items-center text-left pl-1">
          <h2 className="text-xs font-mono text-slate-400 uppercase tracking-widest">
            2. Core Progress Snapshot
          </h2>
          <button
            onClick={() => handleQuickTabSelect("profile")}
            className="text-[10px] font-mono font-bold text-brand-blue hover:underline uppercase flex items-center space-x-1"
          >
            <span>View Details</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Beautiful Apple Health style Bento statistics summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Stat 1: Total Studied hours */}
          <div 
            onClick={() => handleQuickTabSelect("profile")}
            className="p-5 bg-slate-900/30 border border-white/5 hover:border-brand-blue/30 transition-all rounded-3xl text-left cursor-pointer group"
          >
            <div className="flex justify-between items-center text-slate-500 mb-3">
              <span className="text-[10px] font-mono font-medium uppercase tracking-wider">STUDY SESSIONS</span>
              <Clock className="w-4 h-4 text-brand-blue group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-3xl font-display font-medium text-white tracking-tight">{stats.totalHours || 0}h</div>
            <p className="text-[9px] text-slate-500 font-mono mt-1 uppercase">Total accumulated hours</p>
          </div>

          {/* Stat 2: Learning Level progress */}
          <div 
            onClick={() => handleQuickTabSelect("profile")}
            className="p-5 bg-slate-900/30 border border-white/5 hover:border-brand-purple/30 transition-all rounded-3xl text-left cursor-pointer group"
          >
            <div className="flex justify-between items-center text-slate-500 mb-3">
              <span className="text-[10px] font-mono font-medium uppercase tracking-wider">LEARNING LVL</span>
              <TrendingUp className="w-4 h-4 text-brand-purple group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-3xl font-display font-medium text-white tracking-tight">LVL {studyProg.level}</div>
            <p className="text-[9px] text-[#A699CC] font-mono mt-1 uppercase">{user?.studyXp || 150} STUDY XP</p>
          </div>

          {/* Stat 3: Lifestyle Growth level */}
          <div 
            onClick={() => handleQuickTabSelect("life_os")}
            className="p-5 bg-slate-900/30 border border-white/5 hover:border-brand-lime/30 transition-all rounded-3xl text-left cursor-pointer group"
          >
            <div className="flex justify-between items-center text-slate-500 mb-3">
              <span className="text-[10px] font-mono font-medium uppercase tracking-wider">GROWTH LVL</span>
              <Sparkles className="w-4 h-4 text-brand-lime group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-3xl font-display font-medium text-white tracking-tight">LVL {growthProg.level}</div>
            <p className="text-[9px] text-brand-lime/70 font-mono mt-1 uppercase">{user?.growthXp || 100} LIFESTYLE XP</p>
          </div>

          {/* Stat 4: Composite Life Score */}
          <div 
            onClick={() => handleQuickTabSelect("life_os")}
            className="p-5 bg-slate-900/30 border border-white/5 hover:border-brand-cyan/30 transition-all rounded-3xl text-left cursor-pointer group"
          >
            <div className="flex justify-between items-center text-slate-500 mb-3">
              <span className="text-[10px] font-mono font-medium uppercase tracking-wider">LIFE SCORE</span>
              <Gauge className="w-4 h-4 text-brand-cyan group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-3xl font-display font-medium text-white tracking-tight">{lifeScore}%</div>
            <p className="text-[9px] text-brand-cyan/70 font-mono mt-1 uppercase">Today's physical & mental index</p>
          </div>
        </div>
      </section>

      {/* ================= SECTION 3: RECENT ACTIVITY & INTERACTION ================= */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Simple Activity Feed (Linear style clean stream) */}
        <div className="lg:col-span-7 bg-slate-900/40 border border-white/5 rounded-3xl p-6 flex flex-col justify-between text-left shadow-lg">
          <div>
            <div className="pb-4 border-b border-white/5 mb-4 flex justify-between items-center">
              <h3 className="font-display font-semibold text-sm text-white flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-brand-blue animate-pulse" />
                <span>Recent Stream Activity</span>
              </h3>
              <span className="text-[10px] font-mono text-slate-500 uppercase font-bold">Dynamic Timeline</span>
            </div>

            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {feedItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Activity className="w-7 h-7 text-slate-700 mb-2" />
                  <p className="text-xs text-slate-500 uppercase font-mono">No actions recorded in database yet.</p>
                </div>
              ) : (
                feedItems.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-start space-x-3.5 text-xs border-b border-white/[0.02] pb-3 last:border-0 last:pb-0">
                    <img src={item.avatar} alt="logo avatar" className="w-6 h-6 rounded-full border border-white/5 shrink-0 object-cover mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-300 leading-normal">
                        <span className="font-semibold text-white">{item.username}</span>{" "}
                        <span className="text-slate-400" dangerouslySetInnerHTML={{ __html: item.detail }} />
                      </p>
                      <span className="text-[9px] font-mono text-slate-500 mt-1 block">
                        {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button 
            onClick={() => handleQuickTabSelect("social")}
            className="w-full mt-4 flex items-center justify-center space-x-1 py-1.5 bg-slate-900/40 hover:bg-white/[0.02] border border-white/5 rounded-xl text-[10px] font-mono text-slate-400 hover:text-white transition-all uppercase font-bold"
          >
            <span>View Collaborative feeds</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>

        {/* Ranked peers & Quick badge snapshot */}
        <div className="lg:col-span-5 bg-slate-900/40 border border-white/5 rounded-3xl p-6 flex flex-col justify-between text-left shadow-lg">
          <div>
            <div className="flex p-0.5 bg-slate-950/40 rounded-xl border border-white/5 mb-4 shrink-0">
              <button
                onClick={() => { synth.playTick(); setRightPanelTab('friends'); }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold font-sans tracking-wide transition-all uppercase flex items-center justify-center space-x-1.5 ${
                  rightPanelTab === 'friends'
                    ? 'bg-brand-blue text-white shadow-lg'
                    : 'text-slate-500 hover:text-white'
                }`}
              >
                <span>Standings</span>
              </button>
              <button
                onClick={() => { synth.playTick(); setRightPanelTab('badges'); }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold font-sans tracking-wide transition-all uppercase flex items-center justify-center space-x-1.5 ${
                  rightPanelTab === 'badges'
                    ? 'bg-brand-blue text-white shadow-lg'
                    : 'text-slate-500 hover:text-white'
                }`}
              >
                <span>Badges</span>
              </button>
            </div>

            <div className="max-h-[220px] overflow-y-auto space-y-2 pr-1">
              {rightPanelTab === 'friends' ? (
                standings.length <= 1 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center h-full">
                    <MessageSquare className="w-7 h-7 text-slate-700 mb-2" />
                    <p className="text-[10px] text-slate-500 uppercase font-mono">No study partners linked.</p>
                  </div>
                ) : (
                  standings.map((person, index) => (
                    <div
                      key={person.id}
                      className={`flex items-center justify-between p-2.5 rounded-2xl border ${
                        person.isSelf
                          ? "bg-brand-blue/5 border-brand-blue/20"
                          : "bg-transparent border-white/5"
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <span className="text-[10px] font-mono text-slate-500 w-4 pl-1">{index + 1}</span>
                        <img src={person.avatar} alt="avatar" className="w-6 h-6 rounded-full object-cover shrink-0" />
                        <span className="text-xs font-semibold text-white truncate max-w-[100px]">{person.username}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-mono font-bold text-white">{person.totalHours}h</span>
                        <span className="text-[9px] text-[#A699CC] font-mono block">{person.xp} XP</span>
                      </div>
                    </div>
                  ))
                )
              ) : (
                achievements.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 text-center">
                    <Trophy className="w-8 h-8 text-slate-700 mb-2" />
                    <p className="text-[10px] text-slate-500 uppercase font-mono">Complete milestones to unlock.</p>
                  </div>
                ) : (
                  achievements.map((item) => (
                    <div key={item.id} className="flex items-center space-x-3 p-2.5 rounded-xl bg-white/[0.01] border border-white/5">
                      <div className="w-8 h-8 rounded-lg bg-brand-purple/15 flex items-center justify-center shrink-0">
                        <Trophy className="w-4 h-4 text-brand-purple" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-white truncate">{item.title}</h4>
                        <p className="text-[9.5px] text-slate-500 truncate">{item.description}</p>
                      </div>
                    </div>
                  ))
                )
              )}
            </div>
          </div>

          <button
            onClick={() => handleQuickTabSelect(rightPanelTab === 'friends' ? "social" : "profile")}
            className="w-full mt-4 flex items-center justify-center space-x-1 py-1.5 bg-slate-900/40 hover:bg-white/[0.02] border border-white/5 rounded-xl text-[10px] font-mono text-slate-400 hover:text-white transition-all uppercase font-bold"
          >
            <span>Explore further</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        </div>
      </section>
    </div>
  );
}
