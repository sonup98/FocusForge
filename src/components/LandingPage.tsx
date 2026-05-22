/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { BookOpen, Users, Trophy, Sparkles, Brain, ArrowRight, Play, CheckCircle, Zap } from "lucide-react";
import { synth } from "../utils";

interface LandingPageProps {
  onGetStarted: () => void;
}

export default function LandingPage({ onGetStarted }: LandingPageProps) {
  const [demoTime, setDemoTime] = useState(1500); // 25:00 minutes
  const [isDemoRunning, setIsDemoRunning] = useState(false);

  // Demo Timer ticker for visual additive gameplay feel
  useEffect(() => {
    let interval: any;
    if (isDemoRunning && demoTime > 0) {
      interval = setInterval(() => {
        setDemoTime((t) => t - 1);
      }, 1000);
    } else if (demoTime === 0) {
      setIsDemoRunning(false);
      synth.playAchievement();
    }
    return () => clearInterval(interval);
  }, [isDemoRunning, demoTime]);

  const formatDemoTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const handleDemoClick = () => {
    synth.playTick();
    setIsDemoRunning(!isDemoRunning);
  };

  const handleCTA = () => {
    synth.playTick();
    onGetStarted();
  };

  return (
    <div id="landing_viewport" className="min-h-screen bg-brand-bg text-slate-100 overflow-hidden relative">
      {/* Immersive Glowing Orbs in Background */}
      <div className="absolute top-[-10%] left-[-5%] w-[45vw] h-[45vw] rounded-full bg-brand-blue/15 blur-[120px] animate-float-slow pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-5%] w-[50vw] h-[50vw] rounded-full bg-brand-purple/15 blur-[140px] animate-float-medium pointer-events-none" />
      <div className="absolute top-[35%] right-[10%] w-[35vw] h-[35vw] rounded-full bg-brand-cyan/10 blur-[110px] animate-float-slow pointer-events-none" />

      {/* Decorative Grid Mesh */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none opacity-40 mix-blend-color-dodge" />

      {/* Landing Navbar */}
      <header className="fixed top-0 inset-x-0 z-50 glass-panel border-b border-white/5 py-4 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6 flex justify-between items-center">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => synth.playTick()}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-blue via-brand-purple to-brand-cyan p-[1.5px] shadow-[0_0_20px_rgba(77,168,255,0.35)] flex items-center justify-center">
              <div className="w-full h-full bg-brand-bg rounded-[10px] flex items-center justify-center">
                <Zap className="w-5 h-5 text-brand-blue fill-brand-blue" />
              </div>
            </div>
            <span className="font-display font-bold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-brand-cyan bg-clip-text text-transparent">
              FocusForge
            </span>
          </div>

          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-400">
            <a href="#features" className="hover:text-brand-blue transition-colors">Features</a>
            <a href="#gamify" className="hover:text-brand-purple transition-colors">Social Play</a>
            <a href="#demo" className="hover:text-brand-cyan transition-colors">Live Lab</a>
          </nav>

          <button
            onClick={handleCTA}
            id="landing_nav_cta"
            className="relative group overflow-hidden px-4 py-2 rounded-xl text-sm font-display font-semibold transition-all duration-300 bg-white/5 border border-white/10 hover:border-brand-blue hover:text-white"
          >
            <span className="relative z-10 flex items-center space-x-1">
              <span>Enter Forge</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
            <div className="absolute inset-0 -translate-x-full group-hover:translate-x-0 bg-gradient-to-r from-brand-blue/10 to-brand-purple/10 transition-transform duration-300" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-6 pt-32 pb-20 md:pt-40 md:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Main Copy Area */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-6">
            <div className="inline-flex items-center space-x-2 bg-gradient-to-r from-brand-blue/10 to-brand-purple/10 border border-brand-blue/20 rounded-full px-4 py-1.5 text-xs font-semibold text-brand-blue">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              <span>Futuristic Peer Co-working</span>
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl leading-[1.1] tracking-tight text-white">
              Study Together.
              <span className="block bg-gradient-to-r from-brand-blue via-brand-cyan to-brand-purple bg-clip-text text-transparent">
                Forge Consistency.
              </span>
            </h1>

            <p className="text-slate-400 text-base sm:text-lg max-w-xl leading-relaxed">
              Track focus sessions, battle streaks with friends, unlock legendary shields, and analyze cognitive trends. Engineered for programmers, researchers, and creators.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-4 sm:space-y-0 sm:space-x-4 w-full sm:w-auto pt-4">
              <button
                onClick={handleCTA}
                id="hero_start_btn"
                className="px-8 py-4 rounded-xl font-display font-semibold text-sm bg-gradient-to-r from-brand-blue to-brand-purple text-white shadow-[0_4px_30px_rgba(77,168,255,0.25)] hover:shadow-[0_4px_35px_rgba(139,92,246,0.35)] transition-all duration-300 hover:scale-[1.01]"
              >
                Start Tracking Together
              </button>
              
              <a
                href="#demo"
                className="px-6 py-4 rounded-xl text-sm font-semibold border border-white/5 hover:border-white/15 bg-white/[0.02] text-slate-300 hover:text-white transition-all flex items-center justify-center space-x-2"
                onClick={() => synth.playTick()}
              >
                <span>Try Demo Sprint</span>
              </a>
            </div>

            <div className="flex items-center space-x-8 pt-8 border-t border-white/5 w-full">
              <div>
                <p className="text-3xl font-display font-bold text-white">12.4 hrs</p>
                <p className="text-xs text-slate-500 uppercase tracking-widest mt-1">Average Weekly Focus</p>
              </div>
              <div className="h-10 w-px bg-white/5" />
              <div>
                <p className="text-3xl font-display font-bold text-white">98.2%</p>
                <p className="text-xs text-slate-500 uppercase tracking-widest mt-1">Goal Success Index</p>
              </div>
              <div className="h-10 w-px bg-white/5" />
              <div>
                <p className="text-3xl font-display font-bold text-white">21d</p>
                <p className="text-xs text-slate-500 uppercase tracking-widest mt-1">Peak Friend Streak</p>
              </div>
            </div>
          </div>

          {/* Floating Previews / Interactive Demo Core */}
          <div className="lg:col-span-5 relative mt-6 lg:mt-0 flex justify-center">
            
            {/* Visual glow frame */}
            <div className="absolute inset-0 bg-brand-blue/10 blur-[60px] pointer-events-none rounded-2xl" />

            <div id="demo" className="relative w-full max-w-[380px] glass-panel-glow rounded-2xl p-6 relative overflow-hidden">
              {/* Corner decor lines */}
              <div className="absolute top-0 right-0 w-24 h-px bg-gradient-to-r from-transparent to-brand-cyan/30" />
              <div className="absolute top-0 right-0 w-px h-24 bg-gradient-to-b from-brand-cyan/30 to-transparent" />

              <div className="flex justify-between items-center mb-6">
                <span className="text-xs font-mono tracking-widest text-brand-blue uppercase flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-brand-cyan animate-pulse" />
                  <span>DEMO HUD</span>
                </span>
                <span className="text-[10px] font-mono text-slate-500">PING: 14ms</span>
              </div>

              {/* Demo Timer Card */}
              <div className="bg-brand-bg/60 border border-white/5 rounded-xl p-5 text-center relative overflow-hidden backdrop-blur-md mb-6">
                
                <h4 className="text-xs font-medium text-slate-400 mb-1">Subject Crucible</h4>
                <div className="text-sm font-semibold text-white mb-4">Neural Architecture (DSA)</div>

                <div className="font-mono text-5xl font-bold tracking-tight text-white mb-5 glow-text-blue select-none">
                  {formatDemoTime(demoTime)}
                </div>

                <div className="flex justify-center space-x-3">
                  <button
                    onClick={handleDemoClick}
                    className="px-5 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white transition-all flex items-center space-x-1.5"
                  >
                    <Play className={`w-3 h-3 text-brand-cyan fill-brand-cyan ${isDemoRunning ? "animate-spin" : ""}`} />
                    <span>{isDemoRunning ? "Freeze Ticker" : "Ignite Sprint"}</span>
                  </button>

                  <button
                    onClick={() => {
                      synth.playTick();
                      setDemoTime(1500);
                      setIsDemoRunning(false);
                    }}
                    className="px-3 py-2 text-xs text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
                  >
                    Reset
                  </button>
                </div>
              </div>

              {/* Live study friends tracker card */}
              <div className="space-y-3">
                <div className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">PREVIEWING ACTIVE ROOM (2)</div>

                {/* Friend item 1 */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="flex items-center space-x-3">
                    <img
                      src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&q=80"
                      alt="Rahul"
                      className="w-8 h-8 rounded-full border border-brand-blue/30"
                    />
                    <div>
                      <div className="text-xs font-semibold text-white">Rahul Sharma</div>
                      <div className="text-[10px] text-brand-cyan font-mono">React Native: 42m elapsed</div>
                    </div>
                  </div>
                  <div className="inline-flex space-x-1">
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-brand-cyan/10 border border-brand-cyan/20 text-brand-cyan">SYNCED</span>
                  </div>
                </div>

                {/* Friend item 2 */}
                <div className="flex items-center justify-between p-3 rounded-lg bg-white/[0.02] border border-white/5">
                  <div className="flex items-center space-x-3">
                    <img
                      src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=80&q=80"
                      alt="Sarah"
                      className="w-8 h-8 rounded-full border border-brand-purple/30"
                    />
                    <div>
                      <div className="text-xs font-semibold text-white">Sarah Jenkins</div>
                      <div className="text-[10px] text-rose-400 font-mono">AI Modeling: Paused</div>
                    </div>
                  </div>
                  <div className="inline-flex space-x-1">
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono bg-white/5 border border-white/10 text-slate-500">IDLE</span>
                  </div>
                </div>
              </div>

              {/* Interactive micro ticker banner */}
              <div className="mt-4 text-center">
                <span className="text-[10px] text-slate-400">
                  ⚡ Level up and unlock real-time peer syncing instantly.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillar Highlights */}
      <section id="features" className="relative z-10 py-16 border-t border-white/5 bg-brand-dark/30 max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="font-display font-bold text-3xl md:text-4xl text-white mb-4">
            Forged with Competitive Mechanics.
          </h2>
          <p className="text-slate-400 text-sm md:text-base">
            Why study alone when you can join a hyper-addictive co-working hub with gamified rewards?
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Card 1 */}
          <div className="glass-panel p-6 rounded-xl hover:border-brand-blue/30 hover:shadow-[0_0_20px_rgba(77,168,255,0.06)] transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-brand-blue/10 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
              <Users className="w-6 h-6 text-brand-blue" />
            </div>
            <h3 className="font-display text-lg font-bold text-white mb-2">Live Co-working & Presence</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Instantly track what your peers are studying. Watch their active timers count down, join shared study rooms, and maintain presence without leaving your terminal.
            </p>
          </div>

          {/* Card 2 */}
          <div className="glass-panel p-6 rounded-xl hover:border-brand-purple/30 hover:shadow-[0_0_20px_rgba(139,92,246,0.06)] transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-brand-purple/10 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
              <Trophy className="w-6 h-6 text-brand-purple" />
            </div>
            <h3 className="font-display text-lg font-bold text-white mb-2">Addictive Gamification Engine</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Earn Focus XP for every minute of deep work completed. Unlock prestige badges, maintain a daily streak multiplier, and reach level thresholds.
            </p>
          </div>

          {/* Card 3 */}
          <div className="glass-panel p-6 rounded-xl hover:border-brand-cyan/30 hover:shadow-[0_0_20px_rgba(34,211,238,0.06)] transition-all duration-300 group">
            <div className="w-12 h-12 rounded-xl bg-brand-cyan/10 flex items-center justify-center mb-5 group-hover:scale-105 transition-transform">
              <Brain className="w-6 h-6 text-brand-cyan" />
            </div>
            <h3 className="font-display text-lg font-bold text-white mb-2">Google Gemini AI Insights</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Submit your study habits to Gemini 3.5 Flash server-side. Receive custom cognitive analyses, scheduling recommendations, and pinpoint weak areas.
            </p>
          </div>
        </div>
      </section>

      {/* Trust & Testimonial Section */}
      <section id="gamify" className="relative z-10 py-16 max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-5 flex flex-col space-y-4">
          <div className="text-xs font-mono text-brand-cyan uppercase tracking-wider">ADDICITVE SYSTEM SPEC</div>
          <h2 className="font-display text-3xl font-bold text-white leading-tight">
            Designed for High Cognitive Energy.
          </h2>
          <p className="text-slate-400 text-xs leading-relaxed">
            Standard logging applications are easily abandoned. FocusForge implements behavioral loop blueprints, utilizing clear milestones and synchronized friend competition parameters to stimulate consistent, self-authoritative learning behaviors.
          </p>

          <div className="space-y-3 pt-4">
            <div className="flex items-center space-x-3 text-xs text-slate-300">
              <CheckCircle className="w-4 h-4 text-brand-lime" />
              <span>Real-time co-working timer heartbeat feeds</span>
            </div>
            <div className="flex items-center space-x-3 text-xs text-slate-300">
              <CheckCircle className="w-4 h-4 text-brand-lime" />
              <span>Beautiful neon high-contrast graphs and charts</span>
            </div>
            <div className="flex items-center space-x-3 text-xs text-slate-300">
              <CheckCircle className="w-4 h-4 text-brand-lime" />
              <span>Synthesized haptic sounds for immediate feedback</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="glass-panel p-5 rounded-xl border-l-[3px] border-brand-blue">
            <p className="italic text-xs text-slate-300 mb-4 leading-relaxed">
              "FocusForge completely altered how my university friends prepare for technical interviews. Watching everyone's live timers and streaks is incredibly motivating."
            </p>
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center font-display text-[10px] font-bold text-white">HG</div>
              <div>
                <div className="text-xs font-semibold text-white">Harsh Grover</div>
                <div className="text-[9px] text-slate-500">M.S. Computer Science</div>
              </div>
            </div>
          </div>

          <div className="glass-panel p-5 rounded-xl border-l-[3px] border-brand-purple">
            <p className="italic text-xs text-slate-300 mb-4 leading-relaxed">
              "The custom audio triggers and automated goal progress bars stimulate standard Duolingo gamification behavior. I've logged over 42 hours this month alone represents my peak productivity."
            </p>
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center font-display text-[10px] font-bold text-white">EP</div>
              <div>
                <div className="text-xs font-semibold text-white">Elena Prokova</div>
                <div className="text-[9px] text-slate-500">Full-Stack Engineer</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 py-8 text-center text-slate-500 text-xs">
        <p>© 2026 FocusForge Inc. Designed with modern gaming blueprints for cognitive elite performance.</p>
      </footer>
    </div>
  );
}
