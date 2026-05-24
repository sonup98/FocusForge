/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { useApp } from "./AppContext";
import { Play, Pause, RotateCcw, Volume2, Maximize2, ShieldAlert, Sparkles, VolumeX, EyeOff, Zap, CheckCircle, Flame, Target, Sparkle } from "lucide-react";
import { formatTime, synth } from "../utils";
import ReflectionModal from "./ReflectionModal";

type FocusTheme = 'classic' | 'space' | 'cafe' | 'cyber' | 'mountain';

export default function TimerPanel() {
  const { subjects, logSession, sendTimerHeartbeat, stopTimerHeartbeat } = useApp();

  // Selection configurations
  const [selectedSubject, setSelectedSubject] = useState("");
  const [topicName, setTopicName] = useState("");
  const [timerType, setTimerType] = useState<'pomodoro' | 'stopwatch'>('pomodoro');
  
  // Custom Game variables
  const [moodBefore, setMoodBefore] = useState<'tired' | 'okay' | 'energetic' | 'distracted' | 'calm'>("okay");
  const [focusTheme, setFocusTheme] = useState<FocusTheme>("classic");

  // Reflection log state triggers
  const [isReflectionOpen, setIsReflectionOpen] = useState(false);
  const [pendingSession, setPendingSession] = useState<{
    subject: string;
    topic: string;
    duration: number;
    type: 'pomodoro' | 'stopwatch';
  } | null>(null);

  // Audio state
  const [ambientSound, setAmbientSound] = useState<string>("none");
  const audioContextRef = useRef<AudioContext | null>(null);
  const noiseNodeRef = useRef<AudioNode | null>(null);

  // Core Timer variables
  const [timeRemaining, setTimeRemaining] = useState(1500); // 25 mins
  const [elapsedSeconds, setElapsedSeconds] = useState(0); // For stopwatch or counting studied session
  const [isRunning, setIsRunning] = useState(false);
  
  // Immersive focus mode state (fullscreen blackout)
  const [isImmersive, setIsImmersive] = useState(false);

  // Tracker parameters for heartbeats
  const heartIntervalRef = useRef<any>(null);

  // Pre-configured list subjects default selection
  useEffect(() => {
    if (subjects.length > 0 && !selectedSubject) {
      setSelectedSubject(subjects[0].name);
    }
  }, [subjects, selectedSubject]);

  // Handle ambient synthesize audio changes
  useEffect(() => {
    stopAmbientSound();
    if (ambientSound !== "none" && isRunning) {
      startAmbientSound();
    }
    return () => stopAmbientSound();
  }, [ambientSound, isRunning]);

  const startAmbientSound = () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      if (ctx.state === "suspended") ctx.resume();

      // Synthesize noise parameters
      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      if (ambientSound === "cosmic") {
        // Brownian noise (Deep cosmic rumble)
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = output[i];
          output[i] *= 4.5; // Amplify
        }
      } else {
        // Pink/White noise blend (Muffled rain breeze)
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
          output[i] *= 0.11; // Amplify safely
          b6 = white * 0.115926;
        }
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;

      // Filter to make it warmer / cozier
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = ambientSound === "cosmic" ? 180 : 800; // cosmic low deep

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.15, ctx.currentTime + 1.0); // smooth fade-in

      noiseSource.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noiseSource.start();
      noiseNodeRef.current = noiseSource;
    } catch (e) {}
  };

  const stopAmbientSound = () => {
    if (noiseNodeRef.current) {
      try {
        (noiseNodeRef.current as any).stop();
      } catch (e) {}
      noiseNodeRef.current = null;
    }
  };

  // Timer run loop ticker
  useEffect(() => {
    let ticker: any;
    
    if (isRunning) {
      synth.playTick();
      ticker = setInterval(() => {
        if (timerType === 'pomodoro') {
          setTimeRemaining((prev) => {
            if (prev <= 1) {
              // Time Completed!
              handleTimerCompleted();
              return 0;
            }
            return prev - 1;
          });
          setElapsedSeconds((prev) => prev + 1);
        } else {
          // Stopwatch counts up indefinitely
          setElapsedSeconds((prev) => prev + 1);
        }
      }, 1000);

      // Spin up active co-working heartbeat triggers (every 3 seconds)
      heartIntervalRef.current = setInterval(() => {
        const sub = selectedSubject || "General study work";
        const topic = topicName || "Uninterrupted quiet slot";
        const elapsed = timerType === 'pomodoro' ? (1500 - timeRemaining) : elapsedSeconds;
        sendTimerHeartbeat(sub, topic, elapsed, false);
      }, 3000);

    } else {
      stopAmbientSound();
      clearInterval(ticker);
      clearInterval(heartIntervalRef.current);
      stopTimerHeartbeat();
    }

    return () => {
      clearInterval(ticker);
      clearInterval(heartIntervalRef.current);
    };
  }, [isRunning, timerType, selectedSubject, topicName]);

  const handleTimerCompleted = () => {
    setIsRunning(false);
    synth.playAchievement();
    
    const loggedSubject = selectedSubject || "General Study";
    const loggedTopic = topicName || "Pomodoro Finished";
    const duration = elapsedSeconds > 0 ? elapsedSeconds : 1500;

    setPendingSession({
      subject: loggedSubject,
      topic: loggedTopic,
      duration,
      type: 'pomodoro'
    });
    setIsReflectionOpen(true);
  };

  const handleToggleTimer = () => {
    synth.playTick();
    if (isRunning) {
      setIsRunning(false);
      sendTimerHeartbeat(selectedSubject || "General Study", topicName, elapsedSeconds, true);
    } else {
      setIsRunning(true);
    }
  };

  const handleResetTimer = () => {
    synth.playTick();
    setIsRunning(false);
    stopTimerHeartbeat();
    if (timerType === 'pomodoro') {
      setTimeRemaining(1500);
    }
    setElapsedSeconds(0);
  };

  const handleManualStopWatchLog = () => {
    synth.playTick();
    if (elapsedSeconds < 10) {
      alert("Study sprint too short. Study for at least 10 seconds to generate focus logs!");
      return;
    }
    setIsRunning(false);
    const loggedSubject = selectedSubject || "General Study";
    const loggedTopic = topicName || "Manual Focus Log";

    setPendingSession({
      subject: loggedSubject,
      topic: loggedTopic,
      duration: elapsedSeconds,
      type: 'stopwatch'
    });
    setIsReflectionOpen(true);
  };

  const handleSaveReflection = async (
    moodAfter: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm',
    reflection: { learned: string; wins: string; struggles: string }
  ) => {
    if (!pendingSession) return;
    try {
      await logSession(
        pendingSession.subject,
        pendingSession.topic,
        pendingSession.duration,
        pendingSession.type,
        moodBefore,
        moodAfter,
        reflection
      );
    } catch (e) {
      console.error("Save session failed: ", e);
    }

    setPendingSession(null);
    setIsReflectionOpen(false);
    setTimeRemaining(1500);
    setElapsedSeconds(0);
  };

  const toggleImmersiveMode = () => {
    synth.playTick();
    setIsImmersive(!isImmersive);
  };

  // Compute background gradient classes based on focusTheme
  const getThemeBackground = () => {
    switch (focusTheme) {
      case "space":
        return "bg-[#090514] text-[#A699CC] shadow-[0_0_80px_rgba(139,92,246,0.15)]";
      case "cafe":
        return "bg-[#140D08] text-[#D4C3B3] shadow-[0_0_80px_rgba(217,119,6,0.12)]";
      case "cyber":
        return "bg-[#020C0A] text-[#9EE8DA] shadow-[0_0_80px_rgba(16,185,129,0.15)]";
      case "mountain":
        return "bg-[#050D11] text-[#9DCCD4] shadow-[0_0_80px_rgba(6,182,212,0.12)]";
      default:
        return "bg-brand-bg text-slate-100";
    }
  };

  return (
    <div className={`space-y-6 transition-all duration-700 ${isImmersive ? "fixed inset-0 z-50 flex items-center justify-center p-6 space-y-0" : ""}`} style={{ backgroundColor: isImmersive ? (focusTheme === "space" ? "#090514" : focusTheme === "cafe" ? "#140D08" : focusTheme === "cyber" ? "#020C0A" : focusTheme === "mountain" ? "#050D11" : "#060A13") : undefined }}>
      
      {/* Reflection Modal */}
      <ReflectionModal
        isOpen={isReflectionOpen}
        subject={pendingSession?.subject || "General Study"}
        topic={pendingSession?.topic || "Study Sprint"}
        durationSeconds={pendingSession?.duration || 0}
        timerType={pendingSession?.type || 'pomodoro'}
        moodBefore={moodBefore}
        onSave={handleSaveReflection}
        onCancel={() => { setIsReflectionOpen(false); setPendingSession(null); }}
      />

      {/* Immersive Dark Mode escape banner */}
      {isImmersive && (
        <button
          onClick={toggleImmersiveMode}
          className="absolute top-6 right-6 px-4 py-2 text-xs font-mono tracking-widest text-brand-blue border border-brand-blue/30 rounded-lg bg-brand-dark/80 flex items-center space-x-2 hover:bg-brand-blue/10 hover:text-white transition-all"
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>Exit Fullscreen focus room</span>
        </button>
      )}

      {/* Main Study Arena Card Layout */}
      <div className={`w-full max-w-xl mx-auto glass-panel p-8 rounded-2xl relative overflow-hidden flex flex-col items-center transition-all duration-700 ${getThemeBackground()} ${isImmersive ? "scale-[1.08] shadow-[0_0_120px_rgba(77,168,255,0.15)] border-white/10" : "border-white/5"}`}>
        
        {/* Particle/Aesthetic overlays for Immersive settings */}
        {isImmersive && focusTheme === "space" && (
          <div className="absolute inset-0 pointer-events-none opacity-40">
            <div className="absolute top-1/4 left-1/4 w-1.5 h-1.5 bg-brand-blue rounded-full animate-ping duration-1000" />
            <div className="absolute top-2/3 right-1/4 w-1 h-1 bg-brand-purple rounded-full animate-pulse" />
            <div className="absolute bottom-1/5 left-1/2 w-2 h-2 bg-brand-cyan rounded-full animate-ping duration-3000" />
          </div>
        )}

        {/* Configurations Bar - Only visible in standard screen mode */}
        {!isImmersive && (
          <div className="w-full flex justify-between items-center mb-6 border-b border-white/5 pb-4">
            <div className="flex space-x-2.5">
              <button
                onClick={() => { synth.playTick(); setTimerType('pomodoro'); handleResetTimer(); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                  timerType === 'pomodoro'
                    ? "bg-brand-blue/10 border border-brand-blue/30 text-white font-semibold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Pomodoro Timer
              </button>
              <button
                onClick={() => { synth.playTick(); setTimerType('stopwatch'); handleResetTimer(); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                  timerType === 'stopwatch'
                    ? "bg-brand-purple/10 border border-brand-purple/30 text-white font-semibold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Stopwatch Tracker
              </button>
            </div>

            <button
              onClick={toggleImmersiveMode}
              id="timer_immersive_btn"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.02] border border-white/5 text-slate-400 hover:text-white transition-all"
              title="Fullscreen Focus Room"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Target configuration dropdown inputs */}
        {!isImmersive && (
          <div className="w-full space-y-4 mb-6 text-left">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase mb-1.5 font-sans font-semibold">Select Subject</label>
                <select
                  value={selectedSubject}
                  onChange={(e) => { synth.playTick(); setSelectedSubject(e.target.value); }}
                  className="w-full px-3 py-2 bg-brand-bg/50 border border-white/10 rounded-xl text-xs text-slate-100 focus:border-brand-blue outline-none transition-all cursor-pointer"
                >
                  {subjects.length === 0 ? (
                    <option value="">Default Subject</option>
                  ) : (
                    subjects.map((sub) => (
                      <option key={sub.id} value={sub.name}>
                        {sub.name}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase mb-1.5 font-sans font-semibold">Study Topic</label>
                <input
                  type="text"
                  value={topicName}
                  onChange={(e) => setTopicName(e.target.value)}
                  className="w-full px-3 py-2 bg-brand-bg/50 border border-white/10 rounded-xl text-xs text-slate-100 focus:border-brand-blue outline-none transition-all placeholder:text-slate-600"
                  placeholder="e.g. Mathematics, Homework"
                />
              </div>
            </div>

            {/* Custom Gamified configurations */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] text-slate-500 uppercase mb-1.5 font-sans font-semibold">My Current Mood</label>
                <select
                  value={moodBefore}
                  onChange={(e) => { synth.playTick(); setMoodBefore(e.target.value as any); }}
                  className="w-full px-3 py-2 bg-brand-bg/50 border border-white/10 rounded-xl text-xs text-slate-100 focus:border-brand-blue outline-none transition-all cursor-pointer"
                >
                  <option value="okay">✨ Focused / Okay</option>
                  <option value="calm">🧘 Tranquil / Calm</option>
                  <option value="energetic">⚡ Hyper / Energetic</option>
                  <option value="tired">🥱 Lethargic / Tired</option>
                  <option value="distracted">🌀 Scattered / Distracted</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-slate-500 uppercase mb-1.5 font-sans font-semibold">Study Environment</label>
                <select
                  value={focusTheme}
                  onChange={(e) => { synth.playTick(); setFocusTheme(e.target.value as any); }}
                  className="w-full px-3 py-2 bg-brand-bg/50 border border-white/10 rounded-xl text-xs text-slate-100 focus:border-brand-blue outline-none transition-all cursor-pointer"
                >
                  <option value="classic">🌌 Classic Gray space</option>
                  <option value="space">🛰️ Cosmic Space rumble</option>
                  <option value="cafe">☕ Cozy Rainforest Café</option>
                  <option value="cyber">🤖 Cyber Neon Grid</option>
                  <option value="mountain">🌲 Mountain wilderness</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Big visual circular readout timer */}
        <div className="relative w-60 h-60 flex items-center justify-center mb-8 bg-brand-bg/40 rounded-full border border-white/5 shadow-inner">
          <div className="absolute inset-0 bg-gradient-to-tr from-brand-blue/5 to-brand-purple/5 rounded-full pointer-events-none" />
          
          {/* Synced radar telemetry waves when timer runs */}
          {isRunning && (
            <div className="absolute inset-0 border-2 border-brand-cyan/2 w-full h-full rounded-full animate-ping pointer-events-none" />
          )}

          <div className="text-center relative z-10">
            {timerType === 'pomodoro' ? (
              <div className="font-mono text-5xl font-bold text-white tracking-widest select-none glow-text-blue">
                {formatTime(timeRemaining)}
              </div>
            ) : (
              <div className="font-mono text-5xl font-bold text-white tracking-widest select-none text-brand-purple">
                {formatTime(elapsedSeconds)}
              </div>
            )}
            
            <p className="text-[10px] font-sans text-slate-500 uppercase tracking-widest mt-1.5 flex items-center justify-center space-x-1.5 font-semibold">
              <span>{isRunning ? "Timer Active" : "Timer Paused"}</span>
            </p>
          </div>
        </div>

        {/* Speed controllers & operational gates */}
        <div className="flex items-center space-x-5 w-full justify-center">
          
          <button
            onClick={handleResetTimer}
            className="w-11 h-11 rounded-full flex items-center justify-center bg-white/[0.02] border border-white/5 text-slate-400 hover:text-white hover:bg-white/5 transition-all"
            title="Reset interval"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={handleToggleTimer}
            id="timer_play_pause_btn"
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${
              isRunning
                ? "bg-rose-500 text-white shadow-[0_0_25px_rgba(244,63,94,0.3)]"
                : "bg-brand-blue text-white shadow-[0_0_25px_rgba(77,168,255,0.3)]"
            }`}
          >
            {isRunning ? <Pause className="w-6 h-6 fill-white text-white" /> : <Play className="w-6 h-6 fill-white text-white ml-1" />}
          </button>

          {timerType === 'stopwatch' ? (
            <button
              onClick={handleManualStopWatchLog}
              className="px-4 h-11 rounded-full border border-brand-purple/20 bg-brand-purple/10 text-xs font-semibold text-white hover:bg-brand-purple/20 transition-all flex items-center space-x-2 shadow-[0_0_15px_rgba(139,92,246,0.15)]"
              disabled={elapsedSeconds === 0}
            >
              <CheckCircle className="w-4 h-4" />
              <span>Save Session</span>
            </button>
          ) : (
            <div className="w-11 h-11" /> // Spacer matching stopwatch size
          )}

        </div>

        {/* Ambient Sound synthesis section */}
        {!isImmersive && (
          <div className="w-full mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
            <span className="text-[10px] font-sans font-semibold text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
              <Volume2 className="w-3.5 h-3.5" />
              <span>Focus Sound:</span>
            </span>

            <div className="flex space-x-2.5">
              {[
                { val: "none", label: "Muted" },
                { val: "rain", label: "Rain" },
                { val: "cosmic", label: "Space Rumble" },
              ].map((sound) => (
                <button
                  key={sound.val}
                  onClick={() => { synth.playTick(); setAmbientSound(sound.val); }}
                  className={`px-2.5 py-1 rounded text-[10px] uppercase font-mono tracking-wider border transition-all ${
                    ambientSound === sound.val
                      ? "bg-brand-cyan/10 border-brand-cyan text-brand-cyan font-bold"
                      : "bg-white/[0.01] border-white/5 text-slate-400 hover:text-white"
                  }`}
                >
                  {sound.label}
                </button>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
