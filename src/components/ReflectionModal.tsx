import React, { useState } from "react";
import { Sparkles, Smile, MessageSquare, Trophy, Heart, Frown, Coffee } from "lucide-react";
import { synth } from "../utils";

interface ReflectionModalProps {
  isOpen: boolean;
  subject: string;
  topic: string;
  durationSeconds: number;
  timerType: 'pomodoro' | 'stopwatch';
  moodBefore: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm';
  onSave: (
    moodAfter: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm',
    reflection: { learned: string; wins: string; struggles: string }
  ) => void;
  onCancel: () => void;
}

const moods = [
  { val: "calm" as const, label: "Calm", icon: "🧘" },
  { val: "energetic" as const, label: "Energetic", icon: "⚡" },
  { val: "okay" as const, label: "Okay", icon: "✨" },
  { val: "tired" as const, label: "Tired", icon: "🥱" },
  { val: "distracted" as const, label: "Distracted", icon: "🌀" },
];

export default function ReflectionModal({
  isOpen,
  subject,
  topic,
  durationSeconds,
  onSave,
  onCancel,
}: ReflectionModalProps) {
  const [moodAfter, setMoodAfter] = useState<'tired' | 'okay' | 'energetic' | 'distracted' | 'calm'>("calm");
  const [learned, setLearned] = useState("");
  const [wins, setWins] = useState("");
  const [struggles, setStruggles] = useState("");

  if (!isOpen) return null;

  const handleFinish = () => {
    synth.playAchievement();
    onSave(moodAfter, {
      learned: learned.trim() || "Consolidated class subjects.",
      wins: wins.trim() || "Maintained stable attention spans.",
      struggles: struggles.trim() || "Fought off visual distractions."
    });
  };

  const minutesStudied = Math.ceil(durationSeconds / 60);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/95 backdrop-blur-xl">
      <div className="w-full max-w-lg glass-panel-glow p-8 rounded-3xl border border-white/10 relative overflow-hidden text-left">
        <div className="absolute top-0 right-0 w-32 h-px bg-gradient-to-r from-transparent to-brand-green/35" />
        
        {/* Header */}
        <div className="flex items-start justify-between border-b border-white/5 pb-4 mb-6">
          <div>
            <span className="text-[10px] font-mono text-brand-lime uppercase tracking-widest font-bold">Session Cleared</span>
            <h2 className="font-display font-bold text-xl text-white tracking-tight mt-1 flex items-center space-x-2">
              <span>Reflect on Your Progress</span>
              <Sparkles className="w-4 h-4 text-brand-lime animate-pulse" />
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Subject: <span className="text-white font-semibold">{subject}</span> {topic ? `• Topic: ${topic}` : ""} ({minutesStudied}m finished)
            </p>
          </div>
        </div>

        {/* Mood select */}
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              How are you feeling after this focus session?
            </label>
            <div className="grid grid-cols-5 gap-2">
              {moods.map((m) => {
                const isSelected = moodAfter === m.val;
                return (
                  <button
                    key={m.val}
                    onClick={() => { synth.playTick(); setMoodAfter(m.val); }}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center transition-all ${
                      isSelected
                        ? "bg-brand-lime/10 border-brand-lime text-white font-bold scale-[1.03]"
                        : "bg-white/[0.01] border-white/5 text-slate-400 hover:text-white hover:bg-white/[0.03]"
                    }`}
                  >
                    <span className="text-xl mb-1">{m.icon}</span>
                    <span className="text-[10px] uppercase font-mono tracking-wide">{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Learnings reflect */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                What did you learn today?
              </label>
              <textarea
                value={learned}
                onChange={(e) => setLearned(e.target.value)}
                placeholder="Key concepts, algorithms, design systems..."
                rows={3}
                className="w-full text-xs bg-brand-bg/50 border border-white/10 rounded-xl p-3 text-slate-100 placeholder:text-slate-600 focus:border-brand-lime outline-none transition-all resize-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Your wins & struggles
              </label>
              <div className="space-y-2">
                <input
                  type="text"
                  value={wins}
                  onChange={(e) => setWins(e.target.value)}
                  placeholder="Win: E.g., No phone checks"
                  className="w-full text-xs bg-brand-bg/50 border border-white/10 rounded-xl px-3 py-2 text-slate-100 placeholder:text-slate-600 focus:border-brand-lime outline-none transition-all"
                />
                <input
                  type="text"
                  value={struggles}
                  onChange={(e) => setStruggles(e.target.value)}
                  placeholder="Struggle: E.g., Slack notifications"
                  className="w-full text-xs bg-brand-bg/50 border border-white/10 rounded-xl px-3 py-2 text-slate-100 placeholder:text-slate-600 focus:border-brand-lime outline-none transition-all"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex space-x-3.5 mt-8 pt-4 border-t border-white/5">
          <button
            onClick={onCancel}
            className="flex-1 py-3 border border-white/10 bg-white/[0.01] hover:bg-white/5 text-slate-300 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all"
          >
            Lapse Log
          </button>
          <button
            onClick={handleFinish}
            id="reflection_save_btn"
            className="flex-1 py-3 bg-[#4DA8FF] hover:brightness-110 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-brand-blue/20 transition-all cursor-pointer text-center"
          >
            Forge & Save Log
          </button>
        </div>
      </div>
    </div>
  );
}
