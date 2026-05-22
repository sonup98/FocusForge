/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { useApp } from "./AppContext";
import { Play, Pause, RotateCcw, Volume2, Maximize2, ShieldAlert, Sparkles, VolumeX, EyeOff, Zap, CheckCircle } from "lucide-react";
import { formatTime, synth } from "../utils";

export default function TimerPanel() {
  const { subjects, logSession, sendTimerHeartbeat, stopTimerHeartbeat } = useApp();

  // Selection configurations
  const [selectedSubject, setSelectedSubject] = useState("");
  const [topicName, setTopicName] = useState("");
  const [timerType, setTimerType] = useState<'pomodoro' | 'stopwatch'>('pomodoro');
  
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

  const handleTimerCompleted = async () => {
    setIsRunning(false);
    synth.playAchievement();
    
    const loggedSubject = selectedSubject || "React & TypeScript";
    const loggedTopic = topicName || "Pomodoro Finished";
    const duration = elapsedSeconds > 0 ? elapsedSeconds : 1500;

    await logSession(loggedSubject, loggedTopic, duration, 'pomodoro');
    
    // reset parameters
    setTimeRemaining(1500);
    setElapsedSeconds(0);
    alert(`🎉 Pomodoro chunk complete! Focus logs synced. Level XP awarded.`);
  };

  const handleToggleTimer = () => {
    synth.playTick();
    if (isRunning) {
      setIsRunning(false);
      // Heartbeat paused status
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

  const handleManualStopWatchLog = async () => {
    synth.playTick();
    if (elapsedSeconds < 10) {
      alert("Study sprint too short to consolidate. Log at least 10 seconds.");
      return;
    }
    setIsRunning(false);
    const loggedSubject = selectedSubject || "Data Structures & Algos";
    const loggedTopic = topicName || "Manual Focus Log";
    
    await logSession(loggedSubject, loggedTopic, elapsedSeconds, 'stopwatch');
    
    setElapsedSeconds(0);
    alert(`🎯 Session recorded! Elapsed focus stats successfully fused.`);
  };

  const toggleImmersiveMode = () => {
    synth.playTick();
    setIsImmersive(!isImmersive);
  };

  return (
    <div className={`space-y-6 ${isImmersive ? "fixed inset-0 z-50 bg-[#060A13] flex items-center justify-center p-6 space-y-0" : ""}`}>
      
      {/* Immersive Dark Mode escape banner */}
      {isImmersive && (
        <button
          onClick={toggleImmersiveMode}
          className="absolute top-6 right-6 px-4 py-2 text-xs font-mono tracking-widest text-brand-blue border border-brand-blue/30 rounded-lg bg-brand-dark/80 flex items-center space-x-2 hover:bg-brand-blue/10 hover:text-white"
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span>ESC COGNITIVE LOCKOUT</span>
        </button>
      )}

      {/* Main Study Arena Card Layout */}
      <div className={`w-full max-w-xl mx-auto glass-panel p-8 rounded-2xl relative overflow-hidden flex flex-col items-center ${isImmersive ? "shadow-[0_0_100px_rgba(77,168,255,0.08)] scale-[1.05]" : ""}`}>
        
        {/* Neon corner lines for tech feel */}
        <div className="absolute top-0 left-0 w-20 h-px bg-gradient-to-r from-brand-blue/30 to-transparent" />
        <div className="absolute top-0 left-0 h-20 w-px bg-gradient-to-b from-brand-blue/30 to-transparent" />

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
                POMODORO CRUCIBLE
              </button>
              <button
                onClick={() => { synth.playTick(); setTimerType('stopwatch'); handleResetTimer(); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                  timerType === 'stopwatch'
                    ? "bg-brand-purple/10 border border-brand-purple/30 text-white font-semibold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                ENGINE CHRONO
              </button>
            </div>

            <button
              onClick={toggleImmersiveMode}
              id="timer_immersive_btn"
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.02] border border-white/5 text-slate-400 hover:text-white"
              title="Activate Distraction Dimmer"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Target configuration dropdown inputs */}
        {!isImmersive && (
          <div className="w-full grid grid-cols-2 gap-4 mb-6 text-left">
            <div>
              <label className="block text-[9px] font-mono text-slate-500 uppercase mb-1.5">Focus Crucible</label>
              <select
                value={selectedSubject}
                onChange={(e) => { synth.playTick(); setSelectedSubject(e.target.value); }}
                className="w-full px-3 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-xs text-slate-100 focus:border-brand-blue outline-none transition-all"
              >
                {subjects.length === 0 ? (
                  <option value="">Default Focus</option>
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
              <label className="block text-[9px] font-mono text-slate-500 uppercase mb-1.5">Action Subtopic</label>
              <input
                type="text"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                className="w-full px-3 py-2 bg-brand-bg border border-white/10 rounded-xl text-xs text-slate-100 focus:border-brand-blue outline-none transition-all placeholder:text-slate-600"
                placeholder="e.g. Advanced Trees"
              />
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
            
            <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest mt-1.5 flex items-center justify-center space-x-1.5">
              <span>{isRunning ? "COG LOCK ACTIVE" : "LOCKOUT IDLE"}</span>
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
              <span>SEC SPRINT</span>
            </button>
          ) : (
            <div className="w-11 h-11" /> // Spacer matching stopwatch size
          )}

        </div>

        {/* Ambient Sound synthesis section */}
        {!isImmersive && (
          <div className="w-full mt-8 pt-6 border-t border-white/5 flex items-center justify-between">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider flex items-center space-x-1.5">
              <Volume2 className="w-3.5 h-3.5" />
              <span>COGNITIVE SOUND MASK:</span>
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
