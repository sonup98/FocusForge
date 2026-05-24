/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, SkipForward, SkipBack, Music, Volume2 } from "lucide-react";
import { synth } from "../utils";

interface Track {
  title: string;
  artist: string;
  duration: string;
  cover: string;
}

export default function SpotifyPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeTrackIdx, setActiveTrackIdx] = useState(0);
  const [volume, setVolume] = useState(50);
  const [elapsed, setElapsed] = useState(0);

  // Audio refs for real browser ambient track synthesis
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mainGainRef = useRef<GainNode | null>(null);
  const activeSourcesRef = useRef<any[]>([]);
  const intervalsRef = useRef<any[]>([]);

  const playlist: Track[] = [
    {
      title: "Vaporwave Nebula Drift (Deep Focus)",
      artist: "FocusForge Ambient Collective",
      duration: "4:20",
      cover: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=120&q=80"
    },
    {
      title: "Raindrops over Cupertino (Lofi Ambient)",
      artist: "Silicon Chill Beats",
      duration: "3:45",
      cover: "https://images.unsplash.com/photo-1518495973542-4542c06a5843?auto=format&fit=crop&w=120&q=80"
    },
    {
      title: "Recursion & Tea (Coding Melodies)",
      artist: "The Compiler Syndicate",
      duration: "5:12",
      cover: "https://images.unsplash.com/photo-1544256718-3bcf237f3974?auto=format&fit=crop&w=120&q=80"
    }
  ];

  const currentTrack = playlist[activeTrackIdx];

  const stopSynthAudio = () => {
    // Clear recurring beat schedulers
    intervalsRef.current.forEach((interval) => clearInterval(interval));
    intervalsRef.current = [];

    // Stop and disconnect real-time sound nodes
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch (err) {}
      try {
        src.disconnect();
      } catch (err) {}
    });
    activeSourcesRef.current = [];

    if (mainGainRef.current) {
      try {
        mainGainRef.current.disconnect();
      } catch (err) {}
      mainGainRef.current = null;
    }
  };

  const startSynthAudio = () => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      // Safeguard stop previous channels
      stopSynthAudio();

      // Setup main gain node matching sliders
      const mainGain = ctx.createGain();
      mainGain.gain.setValueAtTime((volume / 100) * 0.35, ctx.currentTime);
      mainGain.connect(ctx.destination);
      mainGainRef.current = mainGain;

      if (activeTrackIdx === 0) {
        // Track 1: Deep cosmic low-pass synthesizer pad chords
        const bases = [110, 165, 220, 275];
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.setValueAtTime(350, ctx.currentTime);
        lowpass.connect(mainGain);

        bases.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx % 2 === 0 ? "triangle" : "sawtooth";
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          
          // Slight detune for cozy chorus effect
          osc.detune.setValueAtTime((Math.random() * 2 - 1) * 8, ctx.currentTime);

          const oscGain = ctx.createGain();
          oscGain.gain.setValueAtTime(0.08 / bases.length, ctx.currentTime);

          osc.connect(oscGain);
          oscGain.connect(lowpass);
          osc.start();
          activeSourcesRef.current.push(osc);
        });

      } else if (activeTrackIdx === 1) {
        // Track 2: Cozy rain simulation + gentle raindrops chimes
        const bufferSize = 2 * ctx.sampleRate;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = output[i];
          output[i] *= 4.5;
        }

        const rainSource = ctx.createBufferSource();
        rainSource.buffer = noiseBuffer;
        rainSource.loop = true;

        const lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.setValueAtTime(650, ctx.currentTime);

        const rainGain = ctx.createGain();
        rainGain.gain.setValueAtTime(0.12, ctx.currentTime);

        rainSource.connect(lowpass);
        lowpass.connect(rainGain);
        rainGain.connect(mainGain);
        rainSource.start();
        activeSourcesRef.current.push(rainSource);

        // Random raindrop plucks
        const scales = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
        const rainInterval = setInterval(() => {
          if (!audioCtxRef.current || audioCtxRef.current.state === "suspended") return;
          if (Math.random() > 0.45) {
            const pluck = ctx.createOscillator();
            pluck.type = "sine";
            const pitch = scales[Math.floor(Math.random() * scales.length)];
            pluck.frequency.setValueAtTime(pitch, ctx.currentTime);

            const pluckGain = ctx.createGain();
            pluckGain.gain.setValueAtTime(0.04, ctx.currentTime);
            pluckGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);

            const delay = ctx.createDelay();
            delay.delayTime.setValueAtTime(0.15, ctx.currentTime);
            const feedback = ctx.createGain();
            feedback.gain.setValueAtTime(0.25, ctx.currentTime);

            pluck.connect(pluckGain);
            pluckGain.connect(mainGain);

            pluckGain.connect(delay);
            delay.connect(feedback);
            feedback.connect(mainGain);
            feedback.connect(delay); // Echo feedback

            pluck.start();
            pluck.stop(ctx.currentTime + 0.4);
          }
        }, 320);

        intervalsRef.current.push(rainInterval);

      } else if (activeTrackIdx === 2) {
        // Track 3: Minimalist pentatonic coding melody generator
        const notes = [220.00, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33];
        const pattern = [0, 2, 3, 5, 4, 3, 2, 7, 5, 6, 3, 2, 1, 0];
        let step = 0;

        const codeInterval = setInterval(() => {
          if (!audioCtxRef.current || audioCtxRef.current.state === "suspended") return;
          
          const pluck = ctx.createOscillator();
          pluck.type = "triangle";
          const pitch = notes[pattern[step % pattern.length]];
          pluck.frequency.setValueAtTime(pitch, ctx.currentTime);

          const octaveSub = ctx.createOscillator();
          octaveSub.type = "sine";
          octaveSub.frequency.setValueAtTime(pitch / 2, ctx.currentTime);

          const pluckGain = ctx.createGain();
          pluckGain.gain.setValueAtTime(0.08, ctx.currentTime);
          pluckGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);

          const delay = ctx.createDelay();
          delay.delayTime.setValueAtTime(0.25, ctx.currentTime);
          const feedback = ctx.createGain();
          feedback.gain.setValueAtTime(0.3, ctx.currentTime);

          pluck.connect(pluckGain);
          octaveSub.connect(pluckGain);
          pluckGain.connect(mainGain);

          pluckGain.connect(delay);
          delay.connect(feedback);
          feedback.connect(mainGain);
          feedback.connect(delay);

          pluck.start();
          octaveSub.start();
          pluck.stop(ctx.currentTime + 0.55);
          octaveSub.stop(ctx.currentTime + 0.55);

          step++;
        }, 480);

        intervalsRef.current.push(codeInterval);
      }
    } catch (err) {}
  };

  useEffect(() => {
    let ticker: any;
    if (isPlaying) {
      ticker = setInterval(() => {
        setElapsed((e) => (e >= 250 ? 0 : e + 1));
      }, 1000);
      startSynthAudio();
    } else {
      stopSynthAudio();
    }
    return () => {
      clearInterval(ticker);
      stopSynthAudio();
    };
  }, [isPlaying, activeTrackIdx]);

  useEffect(() => {
    if (mainGainRef.current && audioCtxRef.current) {
      try {
        mainGainRef.current.gain.setValueAtTime((volume / 100) * 0.35, audioCtxRef.current.currentTime);
      } catch (e) {}
    }
  }, [volume]);

  // Clean shutdown on component destroy
  useEffect(() => {
    return () => {
      stopSynthAudio();
    };
  }, []);

  const handleToggle = () => {
    synth.playTick();
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    synth.playTick();
    setIsPlaying(false);
    setActiveTrackIdx((prev) => (prev + 1) % playlist.length);
    setElapsed(0);
    setTimeout(() => setIsPlaying(true), 150);
  };

  const handlePrev = () => {
    synth.playTick();
    setIsPlaying(false);
    setActiveTrackIdx((prev) => (prev - 1 + playlist.length) % playlist.length);
    setElapsed(0);
    setTimeout(() => setIsPlaying(true), 150);
  };

  const formatElapsed = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      
      {/* Prime Media Card wrapper */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col items-center relative overflow-hidden text-center">
        
        {/* Spot ambient flare */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-brand-purple/10 blur-[50px] pointer-events-none" />

        <div className="flex justify-between items-center w-full mb-4">
          <span className="text-[9px] font-mono tracking-widest text-[#8B5CF6] uppercase flex items-center space-x-1.5">
            <Music className="w-3.5 h-3.5" />
            <span>Ambient Focus Music</span>
          </span>
          <span className="text-[9px] font-mono text-slate-500">Offline Music</span>
        </div>

        {/* Track Cover artwork */}
        <div className="relative w-40 h-40 rounded-xl overflow-hidden mb-5 border border-white/10 group shadow-2xl">
          <img
            src={currentTrack.cover}
            alt="Track graphic"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {isPlaying && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              
              {/* CSS Powered Equalizer bar wave animation */}
              <div className="flex items-end space-x-1 h-12">
                {[1, 2, 3, 4, 5].map((item) => {
                  const del = item * 0.15;
                  return (
                    <div
                      key={item}
                      className="w-1.5 bg-brand-cyan rounded-full animate-bounce"
                      style={{
                        animationDuration: `${0.6 + del}s`,
                        height: "100%",
                      }}
                    />
                  );
                })}
              </div>

            </div>
          )}
        </div>

        {/* Track labeling details */}
        <div className="mb-6 w-full px-2">
          <h3 className="text-white font-bold text-sm truncate">{currentTrack.title}</h3>
          <p className="text-[11px] text-slate-400 mt-0.5 truncate">{currentTrack.artist}</p>
        </div>

        {/* Media scrubbing progress line */}
        <div className="w-full space-y-1 mb-6">
          <div className="w-full h-1 bg-slate-950 rounded-full overflow-hidden relative">
            <div
              className="bg-brand-purple h-full rounded-full transition-all duration-1000"
              style={{ width: `${(elapsed / 250) * 100}%` }}
            />
          </div>
          <div className="flex justify-between text-[9px] font-mono text-slate-500">
            <span>{formatElapsed(elapsed)}</span>
            <span>{currentTrack.duration}</span>
          </div>
        </div>

        {/* Action Controls layout */}
        <div className="flex items-center space-x-6 mb-6">
          
          <button
            onClick={handlePrev}
            className="p-2 rounded-full hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>

          <button
            onClick={handleToggle}
            className="w-14 h-14 rounded-full bg-brand-purple text-white flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.3)] hover:shadow-[0_0_25px_rgba(139,92,246,0.5)] transition-all transform hover:scale-105"
          >
            {isPlaying ? (
              <Pause className="w-6 h-6 text-white fill-white" />
            ) : (
              <Play className="w-6 h-6 text-white fill-white ml-1" />
            )}
          </button>

          <button
            onClick={handleNext}
            className="p-2 rounded-full hover:bg-white/5 text-slate-400 hover:text-white transition-colors"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>

        </div>

        {/* Volume scroller line */}
        <div className="w-full flex items-center space-x-3 text-slate-500">
          <Volume2 className="w-4 h-4 text-slate-400" />
          <input
            type="range"
            min="0"
            max="100"
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="flex-1 accent-brand-purple bg-slate-900 h-1 rounded-lg outline-none cursor-pointer"
          />
          <span className="text-[10px] font-mono w-6 text-right">{volume}%</span>
        </div>

      </div>

    </div>
  );
}
