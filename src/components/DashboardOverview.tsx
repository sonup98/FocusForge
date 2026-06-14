/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "./AppContext";
import { Flame, Clock, Target, Gauge, Sparkles, Trophy, Zap, AlertCircle, Users } from "lucide-react";
import { formatHours, synth, getLevelAndProgress } from "../utils";

interface DashboardOverviewProps {
  onNavigateToTab: (tab: string) => void;
}

export default function DashboardOverview({ onNavigateToTab }: DashboardOverviewProps) {
  const { user, stats, liveSessions, feedItems, achievements, goals, friendships } = useApp();
  const [rightPanelTab, setRightPanelTab] = useState<'friends' | 'badges'>('friends');

  const handleQuickTabSelect = (tab: string) => {
    synth.playTick();
    onNavigateToTab(tab);
  };

  const activeGoals = goals.filter((g) => g.status === "active");

  const activeFriends = friendships.filter(f => f.status === 'accepted');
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
    ...activeFriends.map(f => {
      // Calculate active study hours dynamically from XP if not explicitly present on the document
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

  return (
    <div className="space-y-6">
      
      {/* Dynamic Scrolling Peer Ticker Indicator */}
      {liveSessions.length > 0 && (
        <div className="bg-brand-blue/5 border border-brand-blue/15 rounded-xl px-4 py-2 flex items-center justify-between text-xs overflow-hidden">
          <div className="flex items-center space-x-2 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-cyan animate-ping shrink-0" />
            <span className="font-sans text-slate-400 font-semibold font-mono">Friends studying now:</span>
          </div>
          <div className="flex items-center space-x-6 overflow-x-auto no-scrollbar scroll-smooth pl-4">
            {liveSessions.map((session, index) => (
              <div key={index} className="flex items-center space-x-1.5 whitespace-nowrap">
                <img src={session.avatar} alt="avatar" className="w-5 h-5 rounded-full border border-brand-cyan/40" />
                <span className="text-white font-semibold text-[11px]">{session.username}</span>
                <span className="text-slate-400 text-[10px]">is studying</span>
                <span className="text-brand-cyan font-semibold text-[10px] uppercase font-mono">{session.subject}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Hero Welcome Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center p-6 glass-panel-glow rounded-3xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-px bg-gradient-to-r from-transparent to-brand-blue/30" />
        <div className="absolute bottom-0 left-0 h-32 w-px bg-gradient-to-b from-brand-blue/30 to-transparent" />
        
        <div>
          <h1 className="font-display font-bold text-2xl text-white tracking-tight flex items-center space-x-2">
            <span>Welcome back, <span className="text-[#4DA8FF]">{user?.username || "Forge Mate"}</span></span>
            <Sparkles className="w-5 h-5 text-brand-lime animate-pulse" />
          </h1>
          <p className="text-[#94A3B8] text-xs mt-1.5 max-w-xl">
            You're outperforming {stats.productivityScore}% of your friends today. Keep up the amazing work!
          </p>
        </div>

        <div className="flex space-x-4 mt-4 md:mt-0 z-10 shrink-0">
          <div className="px-4 py-2 bg-[#121A2B]/60 backdrop-blur-md rounded-lg border border-white/5 flex items-center space-x-2">
            <span className="text-[#A3E635] font-bold font-mono text-xs">🔥 {stats.streak || 1} DAY STREAK</span>
          </div>
          <button
            onClick={() => handleQuickTabSelect("timer")}
            id="overview_ignite_btn"
            className="px-6 py-2 bg-[#4DA8FF] text-white rounded-lg font-semibold hover:brightness-110 shadow-lg shadow-[#4DA8FF]/20 active:scale-95 transition-all text-xs flex items-center space-x-1.5"
          >
            <Zap className="w-3.5 h-3.5 fill-white text-white" />
            <span>Start Session</span>
          </button>
        </div>
      </div>

      {/* RPG LEVEL & XP PROGRESSION HUDS */}
      {(() => {
        const studyProg = getLevelAndProgress(user?.studyXp !== undefined ? user.studyXp : (user?.xp || 150));
        const growthProg = getLevelAndProgress(user?.growthXp !== undefined ? user.growthXp : 100);
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Study Progression Card */}
            <div className="p-5 rounded-2xl bg-[#0F0A1E]/80 border border-purple-500/20 shadow-[0_0_20px_rgba(139,92,246,0.05)] relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl" />
              <div className="flex justify-between items-start mb-3 relative z-10">
                <div>
                  <span className="text-[10px] font-mono tracking-widest text-[#B794F4] uppercase font-bold">Learning Level</span>
                  <h2 className="text-white font-display font-medium text-sm flex items-center space-x-2 mt-0.5">
                    <span className="text-purple-400 font-bold font-mono">LEVEL {studyProg.level}</span>
                    <span className="text-[10px] text-slate-400">({studyProg.level >= 5 ? "Forge Sovereign 👑" : studyProg.level >= 3 ? "Elite Sage 🧠" : "Active Novice ⚔️"})</span>
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-[#D6BCFA]">{user?.studyXp || 150} Study XP</span>
                </div>
              </div>

              {/* Level progress bar */}
              <div className="w-full bg-slate-900/60 h-2.5 rounded-full overflow-hidden border border-white/5 p-[1px] relative z-10">
                <div 
                  className="bg-gradient-to-r from-purple-500 via-indigo-500 to-pink-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(168,85,247,0.5)]"
                  style={{ width: `${studyProg.progress}%` }}
                />
              </div>

              <div className="flex justify-between items-center mt-2 relative z-10">
                <span className="text-[9px] text-slate-500 font-sans">Level Progress</span>
                <span className="text-[9px] text-purple-300 font-mono font-bold">
                  {Math.floor(studyProg.currentLevelXP)}/{studyProg.nextLevelXP} XP ({Math.floor(studyProg.progress)}%) to next level
                </span>
              </div>
            </div>

            {/* Growth OS Progression Card */}
            <div className="p-5 rounded-2xl bg-[#0A1612]/80 border border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.05)] relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl" />
              <div className="flex justify-between items-start mb-3 relative z-10">
                <div>
                  <span className="text-[10px] font-mono tracking-widest text-[#51CF66] uppercase font-bold">Growth Oswald</span>
                  <h2 className="text-white font-display font-medium text-sm flex items-center space-x-2 mt-0.5">
                    <span className="text-emerald-400 font-bold font-mono">LEVEL {growthProg.level}</span>
                    <span className="text-[10px] text-slate-400">({growthProg.level >= 5 ? "Pathfinder Master 💎" : growthProg.level >= 3 ? "Aesthetic Adept 🧘" : "Daily Explorer 🧭"})</span>
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-[#B1F2C9]">{user?.growthXp || 100} Growth XP</span>
                </div>
              </div>

              {/* Level progress bar */}
              <div className="w-full bg-slate-900/60 h-2.5 rounded-full overflow-hidden border border-white/5 p-[1px] relative z-10">
                <div 
                  className="bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 h-full rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                  style={{ width: `${growthProg.progress}%` }}
                />
              </div>

              <div className="flex justify-between items-center mt-2 relative z-10">
                <span className="text-[9px] text-slate-500 font-sans">Level Progress</span>
                <span className="text-[9px] text-emerald-300 font-mono font-bold">
                  {Math.floor(growthProg.currentLevelXP)}/{growthProg.nextLevelXP} XP ({Math.floor(growthProg.progress)}%) to next level
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Primary Statistics Bento Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        
        {/* Core hours Card */}
        <div className="glass-panel p-5 rounded-xl hover:border-brand-blue/20 transition-colors flex flex-col justify-between h-32">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-mono text-slate-500 uppercase">Focus Hours</span>
            <Clock className="w-4 h-4 text-brand-blue" />
          </div>
          <div>
            <div className="text-2xl font-display font-bold text-white glow-text-blue">{stats.totalHours}h</div>
            <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-wider">Accumulated Hours</p>
          </div>
        </div>

        {/* Streak Multiplying Card */}
        <div className="glass-panel p-5 rounded-xl hover:border-rose-500/20 transition-colors flex flex-col justify-between h-32">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-sans font-semibold text-slate-500 uppercase">Daily Streak</span>
            <Flame className="w-4 h-4 text-rose-400" />
          </div>
          <div>
            <div className="text-2xl font-display font-bold text-white text-rose-400">{stats.streak}d</div>
            <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-wider">Consecutive days</p>
          </div>
        </div>

        {/* Goals Meter Card */}
        <div className="glass-panel p-5 rounded-xl hover:border-brand-purple/20 transition-colors flex flex-col justify-between h-32" onClick={() => handleQuickTabSelect("planner")}>
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-sans font-semibold text-slate-500 uppercase">Active Goals</span>
            <Target className="w-4 h-4 text-brand-purple" />
          </div>
          <div>
            <div className="text-2xl font-display font-bold text-white text-brand-purple">{activeGoals.length} Goals</div>
            <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-wider">In progress</p>
          </div>
        </div>

        {/* Cognitive Index Score */}
        <div className="glass-panel p-5 rounded-xl hover:border-brand-cyan/20 transition-colors flex flex-col justify-between h-32">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-sans font-semibold text-slate-500 uppercase">Focus Score</span>
            <Gauge className="w-4 h-4 text-brand-cyan" />
          </div>
          <div>
            <div className="text-2xl font-display font-bold text-white text-brand-cyan">{stats.focusScore}%</div>
            <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-wider">Session efficiency</p>
          </div>
        </div>

        {/* Productivity Multiplier */}
        <div className="glass-panel p-5 rounded-xl hover:border-brand-lime/20 col-span-2 md:col-span-1 transition-colors flex flex-col justify-between h-32">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-sans font-semibold text-slate-500 uppercase">Success Rate</span>
            <Sparkles className="w-4 h-4 text-brand-lime" />
          </div>
          <div>
            <div className="text-2xl font-display font-bold text-white text-brand-lime">{stats.productivityScore}%</div>
            <p className="text-[9px] text-slate-400 mt-1 uppercase tracking-wider">Fulfillment</p>
          </div>
        </div>

      </div>

      {/* Main split grid: Activity feed & Friend standings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Left Side: Real-time scrolling Activity Feed log */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 flex flex-col h-[400px]">
          <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-4 mb-auto">
            <h3 className="font-display font-semibold text-sm tracking-wide text-white uppercase flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-brand-blue animate-pulse" />
              <span>Activity Stream</span>
            </h3>
            <span className="text-[9px] font-sans text-slate-500 uppercase font-semibold">Recent Study Activity</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1 mt-2">
            {feedItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <AlertCircle className="w-7 h-7 text-slate-600 mb-2" />
                <p className="text-xs text-slate-400 uppercase font-sans">No activity logged in this section yet.</p>
              </div>
            ) : (
              feedItems.map((item, idx) => (
                <div key={item.id} className="flex items-start space-x-3.5 text-xs">
                  <img src={item.avatar} alt="logo avatar" className="w-7 h-7 rounded-full border border-white/5 shrink-0 object-cover" />
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-300 leading-normal">
                      <span className="font-semibold text-white whitespace-nowrap">{item.username}</span>{" "}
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

        {/* Right Side: Badges & active challenges view */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 flex flex-col h-[400px]">
          <div className="flex justify-between items-center pb-3 border-b border-white/5 mb-4 shrink-0">
            <div className="flex space-x-1.5 p-0.5 bg-brand-bg/60 rounded-xl border border-white/5">
              <button
                onClick={() => { synth.playTick(); setRightPanelTab('friends'); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold font-sans tracking-wide transition-all uppercase flex items-center space-x-1 ${
                  rightPanelTab === 'friends'
                    ? 'bg-brand-blue text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Friends</span>
              </button>
              <button
                onClick={() => { synth.playTick(); setRightPanelTab('badges'); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold font-sans tracking-wide transition-all uppercase flex items-center space-x-1 ${
                  rightPanelTab === 'badges'
                    ? 'bg-brand-blue text-white shadow-lg'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Badges</span>
              </button>
            </div>
            <span className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-wider">
              {rightPanelTab === 'friends' ? `${standings.length} Ranked` : `${achievements.length} Earned`}
            </span>
          </div>

          {/* Tab content switcher container */}
          <div className="flex-1 overflow-y-auto min-h-0">
            {rightPanelTab === 'friends' ? (
              <div className="space-y-3.5 pr-0.5">
                {standings.length <= 1 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center h-full">
                    <Users className="w-8 h-8 text-slate-700 mb-2" />
                    <p className="text-xs text-slate-400 uppercase font-sans">No study partners added yet.</p>
                    <button
                      onClick={() => handleQuickTabSelect("friends")}
                      className="mt-3 px-4 py-1.5 bg-brand-blue/20 hover:bg-brand-blue/35 text-brand-blue border border-brand-blue/30 text-[10px] font-bold uppercase rounded-lg transition-all"
                    >
                      Find friends
                    </button>
                  </div>
                ) : (
                  standings.map((person, index) => {
                    const rankMedals = ["🥇", "🥈", "🥉"];
                    return (
                      <div
                        key={person.id}
                        className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                          person.isSelf
                            ? "bg-brand-blue/10 border-brand-blue/30 shadow-[0_0_15px_rgba(77,168,255,0.05)]"
                            : "bg-white/[0.015] border-white/5 hover:border-white/10"
                        }`}
                      >
                        <div className="flex items-center space-x-3.5">
                          {/* Rank Badge */}
                          <span className="w-5 font-mono text-xs font-bold text-slate-400 text-center shrink-0">
                            {index < 3 ? rankMedals[index] : `#${index + 1}`}
                          </span>

                          <div className="relative shrink-0">
                            <img src={person.avatar} alt={person.username} className="w-8 h-8 rounded-full border border-white/10 object-cover" />
                            {person.isSelf && (
                              <span className="absolute -top-1 -right-1 bg-brand-cyan text-slate-950 font-sans font-bold text-[8px] px-1 rounded-full border border-slate-900">
                                YOU
                              </span>
                            )}
                          </div>
                          
                          <div className="text-left min-w-0">
                            <div className="text-xs font-semibold text-white truncate max-w-[124px] flex items-center space-x-1">
                              <span>{person.username}</span>
                            </div>
                            <div className="text-[10px]/none text-slate-400 font-sans mt-1">
                              Level {person.level} • {person.streak}d streak
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs font-mono font-bold text-white">{person.totalHours} hrs</div>
                          <div className="text-[9px] text-[#A699CC] font-mono mt-0.5">{person.xp} XP</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="space-y-3.5 pr-0.5">
                {achievements.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center h-full">
                    <Trophy className="w-8 h-8 text-slate-700 mb-2" />
                    <p className="text-xs text-slate-400 uppercase font-sans">Complete study sessions to earn badges!</p>
                  </div>
                ) : (
                  achievements.map((item) => (
                    <div key={item.id} className="flex items-center space-x-3.5 p-3 rounded-xl bg-white/[0.01] border border-white/5">
                      <div className="w-10 h-10 rounded-xl bg-brand-purple/10 flex items-center justify-center shrink-0 border border-brand-purple/15">
                        <Trophy className="w-5 h-5 text-brand-purple" />
                      </div>
                      <div className="flex-1 min-w-0 text-left">
                        <div className="flex justify-between items-center">
                          <h4 className="text-xs font-semibold text-white truncate">{item.title}</h4>
                          <span className="text-[8px] font-mono bg-brand-purple/10 text-brand-purple px-1.5 py-0.5 rounded">EARNED</span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-tight">{item.description}</p>
                      </div>
                    </div>
                  ))
                )}

                {/* Simulated locked achievement showing what to challenge next */}
                {achievements.length < 3 && (
                  <div className="flex items-center space-x-3.5 p-3 rounded-xl bg-white/[0.005] border border-dashed border-white/5 opacity-50 select-none">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-white/5 flex items-center justify-center shrink-0">
                      <Zap className="w-5 h-5 text-slate-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <h4 className="text-xs font-semibold text-slate-500">Marathoner Focus</h4>
                      <p className="text-[10px] text-slate-600 mt-0.5 leading-tight">Log a single continuous focus session exceeding 1 hour.</p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
