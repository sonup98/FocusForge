/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useApp } from "./AppContext";
import { Brain, Sparkles, Wand2, ShieldAlert, CheckCircle, Flame, Send } from "lucide-react";
import { synth } from "../utils";

export default function AIPanel() {
  const { aiSuggestion, aiLoading, triggerAISuggestion, sessions } = useApp();

  const handleTriggerAI = () => {
    synth.playTick();
    triggerAISuggestion();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Immersive AI Central Brain Orb Card */}
      <div className="glass-panel rounded-2xl p-8 relative overflow-hidden text-center flex flex-col items-center justify-center">
        {/* Animated synapse glow nodes background */}
        <div className="absolute top-[-20%] left-[-20%] w-64 h-64 bg-brand-cyan/15 rounded-full blur-[80px] animate-float-slow" />
        <div className="absolute bottom-[-20%] right-[-20%] w-64 h-64 bg-brand-purple/15 rounded-full blur-[80px] animate-float-medium" />

        {/* Brain sphere orb graphic */}
        <div className="relative w-28 h-28 flex items-center justify-center rounded-full bg-brand-dark/80 border border-brand-cyan/20 shadow-[0_0_40px_rgba(34,211,238,0.15)] mb-6 hover:scale-105 transition-transform duration-300">
          <div className="absolute inset-2 bg-gradient-to-tr from-brand-blue/20 via-brand-cyan/20 to-brand-purple/20 rounded-full animate-pulse" />
          <Brain className={`w-12 h-12 text-brand-cyan relative z-10 ${aiLoading ? "animate-spin" : ""}`} />
        </div>

        <h2 className="font-display font-bold text-lg text-white tracking-wide">
          Gemini AI Cognitive Oracle
        </h2>
        
        <p className="text-slate-400 text-xs mt-2 max-w-lg leading-relaxed">
          Unlock predictive insights about your study sessions, peak hours efficiency, and subject weak spots. The Forge AI model decodes your telemetry profile securely.
        </p>

        <button
          onClick={handleTriggerAI}
          id="ai_diagnostic_btn"
          disabled={aiLoading}
          className="mt-6 px-6 py-3.5 rounded-xl bg-gradient-to-r from-brand-blue via-brand-cyan to-brand-purple text-xs font-semibold uppercase tracking-wider text-white shadow-lg hover:shadow-[0_0_25px_rgba(77,168,255,0.3)] hover:scale-[1.01] transition-all disabled:opacity-50"
        >
          {aiLoading ? (
            <span className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>Decoding Brain Vectors...</span>
            </span>
          ) : (
            <span className="flex items-center space-x-2">
              <Wand2 className="w-4 h-4 fill-white" />
              <span>Generate Cognitive Advice</span>
            </span>
          )}
        </button>
      </div>

      {/* Suggestion results layout card */}
      {aiSuggestion ? (
        <div className="space-y-6 animate-float-slow">
          
          {/* Main Grid outputs */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-left">
            
            {/* Box 1: Diagnosis */}
            <div className="glass-panel p-6 rounded-xl border-l-[3px] border-brand-cyan">
              <div className="flex items-center space-x-2.5 mb-3">
                <Brain className="w-5 h-5 text-brand-cyan" />
                <h3 className="font-display font-bold text-xs text-brand-cyan uppercase tracking-wider">Predictive Weak-Spot Diagnose</h3>
              </div>
              <p className="text-slate-300 text-xs leading-relaxed leading-normal">
                {aiSuggestion.diagnosis}
              </p>
            </div>

            {/* Box 2: Blueprint recommended actions */}
            <div className="glass-panel p-6 rounded-xl border-l-[3px] border-brand-purple">
              <div className="flex items-center space-x-2.5 mb-3">
                <Wand2 className="w-5 h-5 text-brand-purple" />
                <h3 className="font-display font-bold text-xs text-brand-purple uppercase tracking-wider">Optimal Pacing Blueprint</h3>
              </div>
              <p className="text-slate-300 text-xs leading-relaxed leading-normal">
                {aiSuggestion.blueprint}
              </p>
            </div>

          </div>

          {/* Motivational banner below */}
          <div className="p-6 rounded-xl bg-gradient-to-r from-brand-blue/5 via-brand-purple/5 to-brand-cyan/5 border border-white/5 text-center relative overflow-hidden">
            <div className="absolute top-0 right-10 w-24 h-px bg-gradient-to-r from-transparent to-brand-cyan/30" />
            <span className="text-[9px] font-mono tracking-widest text-brand-cyan uppercase mb-2 block">EMOTIONAL CATALYST OVERRIDE</span>
            <p className="text-xs italic text-slate-200 px-4 leading-relaxed">
              "{aiSuggestion.motivation}"
            </p>
          </div>

        </div>
      ) : (
        /* Empty placeholder state */
        <div className="p-12 text-center rounded-2xl border border-dashed border-white/5 opacity-50">
          <Brain className="w-8 h-8 text-slate-700 mx-auto mb-2" />
          <p className="text-xs text-slate-500 font-mono">Telemetry awaiting diagnostic injection.</p>
        </div>
      )}

    </div>
  );
}
