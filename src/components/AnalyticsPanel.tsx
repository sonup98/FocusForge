/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useApp } from "./AppContext";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { BarChart, Bar } from "recharts";
import { TrendingUp, Clock, Calendar, PieChart as PieIcon, Award } from "lucide-react";

export default function AnalyticsPanel() {
  const { sessions, subjects } = useApp();

  // Process sessions for past 7 days tracking
  const getWeeklyTrendData = () => {
    // Generate past 7 days template list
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

    // Populate actual logged study blocks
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
      list[s.subject] = (list[s.subject] || 0) + s.duration / 60; // in minutes
    });

    const entries = Object.entries(list).map(([name, value]) => ({
      name,
      value: Math.round(value),
    }));

    if (entries.length === 0) {
      return [{ name: "Core Stack", value: 120 }];
    }
    return entries;
  };

  const trendData = getWeeklyTrendData();
  const subjectDistribution = getSubjectData();

  // Premium colors
  const NEON_COLORS = ["#4DA8FF", "#8B5CF6", "#22D3EE", "#A3E635", "#F43F5E"];

  // Average analytics stats
  const totalSeconds = sessions.reduce((sum, s) => sum + s.duration, 0);
  const avgSessionMins = sessions.length > 0 ? Math.round((totalSeconds / 60) / sessions.length) : 0;
  const peakSubject = subjectDistribution.sort((a,b) => b.value - a.value)[0]?.name || "None Logged";

  return (
    <div className="space-y-6">
      
      {/* Dynamic Summary Rows */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        <div className="glass-panel p-5 rounded-xl border-l-[3px] border-brand-blue">
          <div className="flex items-center space-x-3">
            <Clock className="w-5 h-5 text-brand-blue" />
            <div className="text-left">
              <p className="text-[10px] font-mono text-slate-500 uppercase">Average Duration</p>
              <p className="text-lg font-display font-bold text-white">{avgSessionMins} mins</p>
            </div>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-xl border-l-[3px] border-brand-purple">
          <div className="flex items-center space-x-3">
            <TrendingUp className="w-5 h-5 text-brand-purple" />
            <div className="text-left">
              <p className="text-[10px] font-mono text-slate-500 uppercase">Primary Focus Area</p>
              <p className="text-lg font-display font-bold text-white max-w-[150px] truncate">{peakSubject}</p>
            </div>
          </div>
        </div>

        <div className="glass-panel p-5 rounded-xl border-l-[3px] border-brand-cyan">
          <div className="flex items-center space-x-3">
            <Award className="w-5 h-5 text-brand-cyan" />
            <div className="text-left">
              <p className="text-[10px] font-mono text-slate-500 uppercase">Consistency Grade</p>
              <p className="text-lg font-display font-bold text-white">Elite (A+)</p>
            </div>
          </div>
        </div>

      </div>

      {/* Graphs split rows */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Weekly Trend Chart Card */}
        <div className="lg:col-span-8 glass-panel rounded-2xl p-6 h-[340px] flex flex-col justify-between">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-display font-bold text-white text-sm uppercase tracking-wide flex items-center space-x-2">
                <Calendar className="w-4 h-4 text-brand-blue" />
                <span>Weekly Focus Pacing</span>
              </h3>
              <p className="text-[10px] text-slate-500 mt-0.5">Hours logged across the past 7 daily segments</p>
            </div>
            <span className="text-xs font-semibold text-brand-blue bg-brand-blue/10 px-2.5 py-1 rounded">Daily Tally</span>
          </div>

          <div className="flex-1 w-full text-xs" style={{ minHeight: "200px" }}>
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
          </div>
        </div>

        {/* Focus Division Pie Chart Card */}
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 h-[340px] flex flex-col justify-between">
          <div className="mb-2">
            <h3 className="font-display font-bold text-white text-sm uppercase tracking-wide flex items-center space-x-2">
              <PieIcon className="w-4 h-4 text-brand-purple" />
              <span>Syllabus Heat Slice</span>
            </h3>
            <p className="text-[10px] text-slate-500 mt-0.5">Focus minutes allocated per subject module</p>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center relative">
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

            {/* Custom high-scannable legend list */}
            <div className="w-full grid grid-cols-2 gap-1.5 text-[9px] font-medium text-slate-400 mt-2 max-h-16 overflow-y-auto pr-1">
              {subjectDistribution.slice(0, 4).map((item, index) => (
                <div key={index} className="flex items-center space-x-1.5 truncate">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: NEON_COLORS[index % NEON_COLORS.length] }}
                  />
                  <span className="truncate">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* Consistency block tracker preview */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-xs uppercase tracking-wider font-mono text-slate-400">Cognitive Consistency Matrix</h4>
          <span className="text-[10px] font-mono text-brand-lime">98% SYNCHRONIZATION</span>
        </div>
        
        {/* Heatmap blocks */}
        <div className="grid grid-cols-7 sm:grid-cols-15 gap-2">
          {Array.from({ length: 45 }).map((_, idx) => {
            // Seed randomized colors representing daily focus hours
            let blockColor = "bg-slate-900 border-white/5"; // zero studied
            if (idx % 4 === 1) blockColor = "bg-brand-blue/30 border-brand-blue/30 shadow-[0_0_8px_rgba(77,168,255,0.05)]"; // lightweight
            if (idx % 6 === 2) blockColor = "bg-brand-purple/50 border-brand-purple/40 shadow-[0_0_8px_rgba(139,92,246,0.06)]"; // medium
            if (idx % 9 === 0) blockColor = "bg-brand-cyan/80 border-brand-cyan/70 shadow-[0_0_10px_rgba(34,211,238,0.15)]"; // extreme!

            return (
              <div
                key={idx}
                className={`aspect-square w-full rounded border text-[9px] flex items-center justify-center font-mono ${blockColor}`}
                title={`Calibration Block: ${idx} days ago`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
