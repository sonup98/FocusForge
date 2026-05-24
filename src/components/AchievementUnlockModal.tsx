import React, { useEffect } from "react";
import { Trophy, Sparkles, X, Award, Flame, Zap, Target } from "lucide-react";
import { synth } from "../utils";
import { motion, AnimatePresence } from "motion/react";

interface AchievementUnlockModalProps {
  badge: {
    id: string;
    badgeId: string;
    title: string;
    description: string;
    icon: string;
    unlockedAt: string;
  } | null;
  onClose: () => void;
}

const getIcon = (iconName: string) => {
  switch (iconName) {
    case "Flame":
      return <Flame className="w-12 h-12 text-rose-400 stroke-[1.5]" />;
    case "Target":
      return <Target className="w-12 h-12 text-brand-purple stroke-[1.5]" />;
    case "Zap":
      return <Zap className="w-12 h-12 text-brand-lime stroke-[1.5]" />;
    case "Lightbulb":
      return <Award className="w-12 h-12 text-amber-400 stroke-[1.5]" />;
    case "Trophy":
      return <Trophy className="w-12 h-12 text-brand-blue stroke-[1.5]" />;
    default:
      return <Award className="w-12 h-12 text-brand-cyan stroke-[1.5]" />;
  }
};

export default function AchievementUnlockModal({ badge, onClose }: AchievementUnlockModalProps) {
  useEffect(() => {
    if (badge) {
      synth.playAchievement();
    }
  }, [badge]);

  if (!badge) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-dark/95 backdrop-blur-xl">
        {/* Animated Background Rays */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-blue/10 rounded-full blur-[100px] animate-pulse" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-brand-cyan/10 rounded-full blur-[80px] animate-pulse" />
        </div>

        {/* Modal Stage container */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 30 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          transition={{ type: "spring", duration: 0.6 }}
          className="relative w-full max-w-md p-8 glass-panel-glow rounded-3xl text-center border border-white/10 z-10"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white bg-white/5 rounded-full transition-all"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Glowing Medallion Header */}
          <div className="mx-auto w-24 h-24 rounded-full bg-brand-blue/10 border-2 border-brand-cyan/25 flex items-center justify-center shadow-2xl relative mb-6">
            <div className="absolute inset-0 bg-brand-cyan/5 rounded-full animate-ping pointer-events-none" />
            <div className="relative z-10">
              {getIcon(badge.icon)}
            </div>
          </div>

          <div className="inline-flex items-center space-x-1 px-3 py-1 bg-brand-cyan/10 text-brand-cyan rounded-full text-[10px] font-semibold uppercase tracking-widest mb-3">
            <Sparkles className="w-3" />
            <span>Achievement Unlocked</span>
          </div>

          <h2 className="font-display font-bold text-2xl text-white tracking-tight">
            {badge.title}
          </h2>

          <p className="text-sm text-slate-300 mt-3 leading-relaxed max-w-xs mx-auto">
            "{badge.description}"
          </p>

          <div className="mt-8 pt-6 border-t border-white/5 flex flex-col items-center">
            <span className="text-[10px] text-slate-500 uppercase font-mono mb-2">XP REWARD ADDED</span>
            <div className="px-5 py-2.5 bg-white/[0.02] border border-white/5 rounded-xl font-mono text-xs text-slate-300">
              ⭐ <span className="font-bold text-white">+120 XP</span> Credited to Profile
            </div>
          </div>

          <button
            onClick={onClose}
            id="achievement_modal_claim_btn"
            className="mt-6 w-full py-3 bg-[#4DA8FF] hover:brightness-110 active:scale-95 text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-brand-blue/20 transition-all cursor-pointer"
          >
            Claim Focus Badge
          </button>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
