/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "./AppContext";
import { getLevelAndProgress } from "../utils";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { 
  TrendingUp, 
  Clock, 
  Calendar, 
  PieChart as PieIcon, 
  Award, 
  Search, 
  BookOpen, 
  User, 
  Flame, 
  Zap, 
  ChevronRight, 
  Sparkles, 
  BookOpenCheck,
  History,
  Timer,
  Trash2,
  Droplet,
  Footprints,
  Moon,
  CheckSquare,
  Activity,
  Check,
  X
} from "lucide-react";

interface TopicStat {
  topic: string;
  subject: string;
  totalDuration: number; // seconds
  sessionCount: number;
  lastStudied: string; // ISO string
}

export default function AnalyticsPanel() {
  const { user, sessions, subjects, deleteSession, dailyMetrics } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Format seconds into elegant text representation
  const formatSecondsToReadable = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    
    if (hrs > 0) {
      return `${hrs}h ${mins}m`;
    }
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  // Convert ISO timestamp to human friendly relative/absolute label
  const formatLastStudied = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return "Yesterday";
      if (diffDays < 7) return `${diffDays} days ago`;
      
      return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
      return "Recently";
    }
  };

  // Process sessions for past 7 days tracking
  const getWeeklyTrendData = () => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 3600 * 1000);
      days.push({
        dateStr: d.toLocaleDateString([], { weekday: 'short' }),
        rawDate: d.toDateString(),
        hours: 0,
      });
    }

    sessions.forEach((s) => {
      const sessionDate = new Date(s.createdAt).toDateString();
      const matched = days.find((day) => day.rawDate === sessionDate);
      if (matched) {
        matched.hours += s.duration / 3600;
      }
    });

    return days.map((d) => ({
      name: d.dateStr,
      Hours: Number(d.hours.toFixed(1)),
    }));
  };

  // Process subject-wise distribution
  const getSubjectData = () => {
    const list: Record<string, number> = {};
    
    sessions.forEach((s) => {
      const subj = s.subject || "General Study";
      list[subj] = (list[subj] || 0) + s.duration / 60; // in minutes
    });

    const entries = Object.entries(list).map(([name, value]) => ({
      name,
      value: Math.round(value),
    }));

    if (entries.length === 0) {
      return [{ name: "General Study", value: 0 }];
    }
    return entries;
  };

  // Aggregate and analyze unique studied topics
  const getTopicStats = (): TopicStat[] => {
    const map: Record<string, TopicStat> = {};
    
    sessions.forEach((s) => {
      const topicKey = (s.topic || "Untitled Topic").trim();
      const subjectKey = (s.subject || "General Study").trim();
      
      if (!map[topicKey]) {
        map[topicKey] = {
          topic: topicKey,
          subject: subjectKey,
          totalDuration: 0,
          sessionCount: 0,
          lastStudied: s.createdAt,
        };
      }
      
      map[topicKey].totalDuration += s.duration;
      map[topicKey].sessionCount += 1;
      
      if (new Date(s.createdAt) > new Date(map[topicKey].lastStudied)) {
        map[topicKey].lastStudied = s.createdAt;
      }
    });

    return Object.values(map).sort((a, b) => b.totalDuration - a.totalDuration);
  };

  const trendData = getWeeklyTrendData();
  const subjectDistribution = getSubjectData();
  const allTopicStats = getTopicStats();

  // Process averages for Life OS panel
  const getLifeAverages = () => {
    if (!dailyMetrics || dailyMetrics.length === 0) {
      return { avgSleep: 0, avgHydration: 0, avgSteps: 0, totalHabits: 0, topHabit: "None" };
    }

    let sleepSum = 0;
    let sleepCount = 0;
    let hydrationSum = 0;
    let hydrationCount = 0;
    let stepsSum = 0;
    let stepsCount = 0;
    let habitsTotal = 0;
    const habitFreq: Record<string, number> = {};

    dailyMetrics.forEach((m) => {
      if (typeof m.sleepDuration === 'number' && m.sleepDuration > 0) {
        sleepSum += m.sleepDuration;
        sleepCount++;
      }
      if (typeof m.dietWaterIntakeMl === 'number') {
        hydrationSum += m.dietWaterIntakeMl;
        hydrationCount++;
      }
      if (typeof m.stepsCount === 'number') {
        stepsSum += m.stepsCount;
        stepsCount++;
      }
      if (Array.isArray(m.habitsCompleted)) {
        habitsTotal += m.habitsCompleted.length;
        m.habitsCompleted.forEach((hId: string) => {
          habitFreq[hId] = (habitFreq[hId] || 0) + 1;
        });
      }
    });

    const topHabit = Object.entries(habitFreq).sort((a, b) => b[1] - a[1])[0]?.[0]?.replace(/_/g, " ") || "No habits logged yet";

    return {
      avgSleep: sleepCount > 0 ? Number((sleepSum / sleepCount).toFixed(1)) : 0,
      avgHydration: hydrationCount > 0 ? Math.round(hydrationSum / hydrationCount) : 0,
      avgSteps: stepsCount > 0 ? Math.round(stepsSum / stepsCount) : 0,
      totalHabits: habitsTotal,
      topHabit,
    };
  };

  const lifeAverages = getLifeAverages();

  // Filter topics based on search criteria and subject selection
  const filteredTopicStats = allTopicStats.filter((t) => {
    const matchesSearch = t.topic.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          t.subject.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = selectedSubjectFilter === "all" || t.subject === selectedSubjectFilter;
    return matchesSearch && matchesSubject;
  });

  // Calculate high priority profiles stats
  const totalSeconds = sessions.reduce((sum, s) => sum + s.duration, 0);
  const averageSessionSecs = sessions.length > 0 ? Math.round(totalSeconds / sessions.length) : 0;
  
  // Find top topic
  const topTopicObj = allTopicStats[0];
  const topTopicName = topTopicObj?.topic || "No topics logged yet";
  const topTopicTimeSpent = topTopicObj ? formatSecondsToReadable(topTopicObj.totalDuration) : "0m";

  // Premium neon colors
  const NEON_COLORS = ["#4DA8FF", "#8B5CF6", "#22D3EE", "#A3E635", "#F43F5E", "#E11D48", "#F59E0B"];

  // Unique subjects list for filtered selection
  const uniqueSubjects = Array.from(new Set(allTopicStats.map((t) => t.subject)));

  return (
    <div className="space-y-6">
      
      {/* Premium Profile Header Card */}
      {user && (
        <div className="glass-panel rounded-2xl p-6 relative overflow-hiddenborder border-white/5 shadow-2xl">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-blue/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 w-28 h-28 bg-brand-purple/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            {/* User credentials */}
            {(() => {
              const studyProg = getLevelAndProgress(user?.studyXp !== undefined ? user.studyXp : (user?.xp || 150));
              const growthProg = getLevelAndProgress(user?.growthXp !== undefined ? user.growthXp : 100);
              return (
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="relative shrink-0">
                    <img
                      src={user.avatar}
                      alt={user.username}
                      className="w-16 h-16 rounded-full border-2 border-brand-blue/50 object-cover shadow-[0_0_20px_rgba(77,168,255,0.2)]"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-gradient-to-tr from-purple-500 to-emerald-500 text-white pb-0.5 rounded-full text-[9px] w-6 h-6 flex items-center justify-center font-bold border border-brand-bg uppercase">
                      ⚓
                    </div>
                  </div>
                  
                  <div className="text-left">
                    <div className="flex items-center space-x-2">
                      <h2 className="font-display font-bold text-xl text-white tracking-tight">{user.username}</h2>
                      <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-brand-blue/10 border border-brand-blue/20 text-brand-blue flex items-center space-x-1 font-semibold">
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>Focus Scholar</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Ready to forge deep learning sessions today</p>
                    
                    {/* Separate mini level representations */}
                    <div className="mt-3 flex flex-col gap-1.5 font-mono text-[10px] w-64">
                      {/* Study Progress */}
                      <div className="flex items-center justify-between text-purple-300">
                        <span className="font-bold">STUDY Lvl {studyProg.level}</span>
                        <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden mx-2">
                          <div className="bg-purple-400 h-full rounded-full" style={{ width: `${studyProg.progress}%` }} />
                        </div>
                        <span className="text-slate-500 text-[9px]">{Math.floor(studyProg.progress)}%</span>
                      </div>
                      
                      {/* Growth Progress */}
                      <div className="flex items-center justify-between text-emerald-300">
                        <span className="font-bold">GROWTH Lvl {growthProg.level}</span>
                        <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden mx-2">
                          <div className="bg-emerald-400 h-full rounded-full" style={{ width: `${growthProg.progress}%` }} />
                        </div>
                        <span className="text-slate-500 text-[9px]">{Math.floor(growthProg.progress)}%</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Micro stats summary rails */}
            <div className="flex flex-wrap items-center gap-3.5">
              <div className="bg-rose-500/10 border border-rose-500/15 rounded-xl px-4 py-2 text-left shrink-0">
                <div className="flex items-center space-x-1.5 text-rose-400">
                  <Flame className="w-4 h-4 fill-rose-500 text-rose-500" />
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider">Active Run</span>
                </div>
                <p className="text-lg font-display font-bold text-white mt-0.5">{user.streak} Days</p>
              </div>

              <div className="bg-brand-purple/10 border border-brand-purple/15 rounded-xl px-4 py-2 text-left shrink-0">
                <div className="flex items-center space-x-1.5 text-brand-purple">
                  <Clock className="w-4 h-4 text-brand-purple" />
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider">Total Sessions</span>
                </div>
                <p className="text-lg font-display font-bold text-white mt-0.5">{sessions.length} Times</p>
              </div>

              <div className="bg-brand-cyan/10 border border-brand-cyan/15 rounded-xl px-4 py-2 text-left shrink-0">
                <div className="flex items-center space-x-1.5 text-brand-cyan">
                  <Award className="w-4 h-4 text-brand-cyan" />
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider">Scholar rank</span>
                </div>
                <p className="text-lg font-display font-bold text-white mt-0.5">Master IV</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Primary Key Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="glass-panel p-5 rounded-xl border-l-[3px] border-brand-blue text-left flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Total Study Time</p>
              <h3 className="text-xl font-display font-bold text-white mt-1">
                {formatSecondsToReadable(totalSeconds)}
              </h3>
            </div>
            <Clock className="w-5 h-5 text-brand-blue" />
          </div>
          <p className="text-[9px] text-slate-500 mt-2">Aggregated reading across all topics</p>
        </div>

        <div className="glass-panel p-5 rounded-xl border-l-[3px] border-brand-purple text-left flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Most Studied Topic</p>
              <h3 className="text-sm font-semibold text-white mt-1 truncate max-w-[150px]" title={topTopicName}>
                {topTopicName}
              </h3>
            </div>
            <TrendingUp className="w-5 h-5 text-brand-purple" />
          </div>
          <p className="text-[9px] text-slate-400 mt-2 truncate">
            Time Spent: <span className="text-brand-purple font-semibold">{topTopicTimeSpent}</span>
          </p>
        </div>

        <div className="glass-panel p-5 rounded-xl border-l-[3px] border-brand-cyan text-left flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Average Session</p>
              <h3 className="text-xl font-display font-bold text-white mt-1">
                {formatSecondsToReadable(averageSessionSecs)}
              </h3>
            </div>
            <Timer className="w-5 h-5 text-brand-cyan" />
          </div>
          <p className="text-[9px] text-slate-500 mt-2">Average time sustained per interval</p>
        </div>

        <div className="glass-panel p-5 rounded-xl border-l-[3px] border-brand-lime text-left flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-mono text-slate-500 uppercase font-semibold">Distinct Topics</p>
              <h3 className="text-xl font-display font-bold text-white mt-1">
                {allTopicStats.length} Unique
              </h3>
            </div>
            <BookOpenCheck className="w-5 h-5 text-brand-lime" />
          </div>
          <p className="text-[9px] text-slate-500 mt-2">Subjects and research subtopics analyzed</p>
        </div>

      </div>

      {/* Visual Analytics Splits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Weekly Trend Chart */}
        <div className="lg:col-span-8 glass-panel rounded-2xl p-6 h-[340px] flex flex-col justify-between border border-white/5">
          <div className="flex justify-between items-center mb-4">
            <div className="text-left">
              <h3 className="font-display font-bold text-white text-sm uppercase tracking-wide flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-brand-blue" />
                <span>Weekly Focus Pacing</span>
              </h3>
              <p className="text-[10px] text-slate-500 mt-0.5">Focus hours logged across fast intervals week segments</p>
            </div>
            <span className="text-xs font-semibold text-brand-blue bg-brand-blue/10 px-2.5 py-1 rounded">Daily Study Tracking</span>
          </div>

          <div className="flex-1 w-full text-xs" style={{ minHeight: "200px" }}>
            {sessions.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 space-y-2">
                <History className="w-8 h-8 opacity-30" />
                <p className="text-xs font-mono">No weekly data compiled. Log some study time!</p>
              </div>
            ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorHours" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4DA8FF" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#4DA8FF" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" stroke="#52607A" tickLine={false} />
                    <YAxis stroke="#52607A" tickLine={false} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#121A2B", borderColor: "rgba(255,255,255,0.08)", color: "#fff" }}
                      labelStyle={{ fontWeight: "bold" }}
                    />
                    <Area type="monotone" dataKey="Hours" stroke="#4DA8FF" strokeWidth={2} fillOpacity={1} fill="url(#colorHours)" />
                  </AreaChart>
                </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Focus Division Pie Chart */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 h-[340px] flex flex-col justify-between border border-white/5">
          <div className="mb-2 text-left">
            <h3 className="font-display font-bold text-white text-sm uppercase tracking-wide flex items-center space-x-2">
              <PieIcon className="w-4 h-4 text-brand-purple" />
              <span>Subject Division</span>
            </h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Syllabus category distribution profile</p>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center relative">
            {sessions.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 space-y-1">
                <PieIcon className="w-8 h-8 opacity-30" />
                <p className="text-xs font-mono">No allocation data</p>
              </div>
            ) : (
              <>
                <div className="w-full h-40">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={subjectDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={65}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {subjectDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={NEON_COLORS[index % NEON_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                         contentStyle={{ backgroundColor: "#121A2B", borderColor: "rgba(255,255,255,0.08)", color: "#fff" }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="w-full grid grid-cols-2 gap-1.5 text-[9px] font-medium text-slate-400 mt-2 max-h-16 overflow-y-auto pr-1">
                  {subjectDistribution.slice(0, 4).map((item, index) => (
                    <div key={index} className="flex items-center space-x-1.5 truncate">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: NEON_COLORS[index % NEON_COLORS.length] }}
                      />
                      <span className="truncate">{item.name} ({item.value}m)</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

      </div>

      {/* CORE FEATURE: Spent Time & Studied Topics Catalog */}
      <div className="glass-panel rounded-2xl p-6 border border-white/5 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
          <div className="text-left">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white flex items-center space-x-2">
              <BookOpen className="w-4.5 h-4.5 text-brand-blue" />
              <span>Studied Topics Directory</span>
            </h3>
            <p className="text-[10px] text-slate-500 mt-1">
              Analyzing topic reading duration, intensity, and subject allocation
            </p>
          </div>

          {/* Search and filters controls */}
          <div className="flex flex-col sm:flex-row items-stretch gap-3 sm:max-w-md w-full">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search topics or subjects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-brand-bg/60 border border-white/15 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-brand-blue transition-all"
              />
            </div>
            
            <select
              value={selectedSubjectFilter}
              onChange={(e) => setSelectedSubjectFilter(e.target.value)}
              className="bg-brand-bg/60 border border-white/15 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-brand-blue cursor-pointer transition-all"
            >
              <option value="all">📁 All Subjects</option>
              {uniqueSubjects.map((sub, idx) => (
                <option key={idx} value={sub}>{sub}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Directory Listings */}
        {filteredTopicStats.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-500 space-y-3">
            <BookOpen className="w-12 h-12 opacity-20 text-brand-blue" />
            <div className="text-center">
              <p className="text-xs font-semibold text-white">No studied topics listed</p>
              <p className="text-[10px] text-slate-500 mt-1">
                {allTopicStats.length === 0 
                  ? "Start reading or studying using the Focus Timer to see topics listed here!" 
                  : "Try clearing your search query or subject filters."}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTopicStats.map((item, idx) => {
              // Calculate width percentage relative to largest session's duration
              const maxDuration = allTopicStats[0]?.totalDuration || 1;
              const ratioWidth = (item.totalDuration / maxDuration) * 100;
              
              // Find color based on index
              const colorTheme = NEON_COLORS[idx % NEON_COLORS.length];

              return (
                <div 
                  key={idx}
                  className="bg-[#121A2B]/40 hover:bg-[#121A2B]/80 transition-all border border-white/[0.03] p-4 rounded-xl flex flex-col justify-between space-y-3.5 shadow-md relative group overflow-hidden"
                >
                  {/* Hover background highlight */}
                  <div 
                    className="absolute inset-y-0 left-0 w-1 opacity-60 group-hover:opacity-100 transition-all"
                    style={{ backgroundColor: colorTheme }}
                  />

                  <div className="flex items-start justify-between gap-2.5">
                    <div className="text-left space-y-1">
                      <h4 className="font-display font-medium text-xs text-slate-100 tracking-tight leading-relaxed font-semibold pr-4">
                        {item.topic}
                      </h4>
                      <span className="inline-block text-[9px] uppercase font-mono tracking-wide px-2 py-0.5 rounded-md bg-white/[0.04] text-slate-400 font-semibold">
                        {item.subject}
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-mono text-sm font-bold text-white tracking-wide">
                        {formatSecondsToReadable(item.totalDuration)}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {item.sessionCount} {item.sessionCount === 1 ? 'session' : 'sessions'}
                      </p>
                    </div>
                  </div>

                  {/* Relative progress bar showing study proportion */}
                  <div className="space-y-1 shadow-inner rounded-full py-0.5">
                    <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono">
                      <span>Proportional focus weight</span>
                      <span>{Math.round((item.totalDuration / totalSeconds) * 100) || 1}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800/80 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500"
                        style={{ 
                          width: `${ratioWidth}%`,
                          backgroundColor: colorTheme
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[9px] text-slate-500 pt-1 border-t border-white/[0.02]">
                    <span className="font-mono uppercase tracking-wider">last read / study block</span>
                    <span className="font-semibold text-slate-300">
                      {formatLastStudied(item.lastStudied)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 🌱 PREMIUM LIFE OS GROWTH HIGHLIGHTS */}
      <div className="glass-panel rounded-2xl p-6 border border-white/5 space-y-4 shadow-xl text-left bg-gradient-to-br from-[#0c1322] via-[#0d1424] to-[#0e1628]">
        <div>
          <h3 className="text-sm font-display font-bold uppercase tracking-wider text-brand-cyan flex items-center space-x-2">
            <Activity className="w-5 h-5 text-brand-cyan animate-pulse" />
            <span>Aggregate Growth & Life OS Metrics</span>
          </h3>
          <p className="text-[10px] text-slate-500 mt-1">
            Historical aggregate data computed across your archived daily lifestyle tracker logs retrieved in real-time from Google Firebase Firestore.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Average sleep */}
          <div className="bg-[#121A2B]/40 border border-white/[0.03] p-4 rounded-xl flex flex-col justify-between space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Avg Sleep Rest</p>
                <h4 className="text-xl font-display font-bold text-white mt-1">{lifeAverages.avgSleep} hrs</h4>
              </div>
              <Moon className="w-4 h-4 text-indigo-400" />
            </div>
            <p className="text-[8px] font-mono text-slate-500 uppercase">Sleep average duration</p>
          </div>

          {/* Average daily hydration */}
          <div className="bg-[#121A2B]/40 border border-white/[0.03] p-4 rounded-xl flex flex-col justify-between space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Avg daily hydration</p>
                <h4 className="text-xl font-display font-bold text-white mt-1">{lifeAverages.avgHydration} ml</h4>
              </div>
              <Droplet className="w-4 h-4 text-brand-blue" />
            </div>
            <p className="text-[8px] font-mono text-slate-500 uppercase">Water logged daily</p>
          </div>

          {/* Average steps */}
          <div className="bg-[#121A2B]/40 border border-white/[0.03] p-4 rounded-xl flex flex-col justify-between space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Avg daily steps</p>
                <h4 className="text-xl font-display font-bold text-white mt-1">{lifeAverages.avgSteps.toLocaleString()} steps</h4>
              </div>
              <Footprints className="w-4 h-4 text-[#A3E635]" />
            </div>
            <p className="text-[8px] font-mono text-slate-500 uppercase">Movement step levels</p>
          </div>

          {/* Top Habit and Total complete */}
          <div className="bg-[#121A2B]/40 border border-[#A3E635]/10 p-4 rounded-xl flex flex-col justify-between space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Habit Mastery</p>
                <h4 className="text-xs font-bold text-white mt-1 uppercase max-h-8 overflow-hidden truncate" title={lifeAverages.topHabit}>{lifeAverages.topHabit}</h4>
              </div>
              <CheckSquare className="w-4 h-4 text-emerald-400" />
            </div>
            <p className="text-[8px] font-mono text-slate-500 uppercase">Total Completed: <span className="text-emerald-400 font-bold">{lifeAverages.totalHabits} times</span></p>
          </div>

        </div>
      </div>

      {/* PERSISTENT FOCUS SPRINT LEDGER */}
      <div className="glass-panel rounded-2xl p-6 border border-white/5 space-y-4 shadow-xl text-left">
        <div>
          <h3 className="text-sm font-display font-bold uppercase tracking-wider text-white flex items-center space-x-2">
            <History className="w-4.5 h-4.5 text-rose-500" />
            <span>Aesthetic Focus Logging Ledger</span>
          </h3>
          <p className="text-[10px] text-slate-500 mt-1">
            Browse and prune individual historic study blocks. Instantly adjust your accumulated levels and focus hours.
          </p>
        </div>

        {sessions.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-xs font-mono">
            No focus blocks recorded on record ledger.
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto pr-1 space-y-2 border border-white/5 rounded-xl p-3 bg-brand-bg/40">
            {sessions.slice().sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).map((sess) => {
              return (
                <div 
                  key={sess.id} 
                  className="p-3 bg-white/[0.01] hover:bg-white/[0.03] rounded-lg border border-white/5 transition-colors flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex flex-col space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-display font-medium text-white">{sess.topic || "Untitled Focus session"}</span>
                      <span 
                        className="text-[8px] font-mono px-1.5 py-0.5 rounded uppercase font-semibold text-slate-300"
                        style={{ backgroundColor: 'rgba(255,255,255,0.06)' }}
                      >
                        {sess.subject}
                      </span>
                    </div>
                    <span className="text-[9px] text-slate-500 font-mono">
                      {new Date(sess.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <span className="font-mono text-xs font-bold text-brand-cyan">
                        {formatSecondsToReadable(sess.duration)}
                      </span>
                      <p className="text-[8px] font-mono text-slate-500 uppercase tracking-wider">{sess.type || 'study'}</p>
                    </div>

                    {confirmDeleteId === sess.id ? (
                      <div className="flex items-center space-x-1.5 bg-red-950/40 border border-red-500/30 px-2 py-0.5 rounded-lg animate-fadeIn">
                        <span className="text-[9px] text-red-400 font-mono font-bold uppercase tracking-wider whitespace-nowrap mr-1">Confirm?</span>
                        <button
                          onClick={() => {
                            deleteSession(sess.id);
                            setConfirmDeleteId(null);
                          }}
                          className="p-1 rounded bg-red-600 hover:bg-red-500 text-white transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95"
                          title="Confirm Delete"
                        >
                          <Check className="w-2.5 h-2.5" />
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all cursor-pointer shadow-sm hover:scale-105 active:scale-95"
                          title="Cancel"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setConfirmDeleteId(sess.id);
                        }}
                        className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                        title="Delete log record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
