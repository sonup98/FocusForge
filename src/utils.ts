/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Web Audio API Synthesizer for high-fidelity sensory feedback
class SynthController {
  private ctx: AudioContext | null = null;

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  // Soft futuristic button click chime
  playTick() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(600, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.08);

      gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    } catch (e) {
      // Audio context block safeguard
    }
  }

  // Warm chime for starting a focus sprint
  playStart() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, this.ctx.currentTime);
      osc.frequency.setValueAtTime(554.37, this.ctx.currentTime + 0.1);
      osc.frequency.setValueAtTime(659.25, this.ctx.currentTime + 0.2);

      osc2.type = "sine";
      osc2.frequency.setValueAtTime(440 * 1.5, this.ctx.currentTime);
      osc2.frequency.exponentialRampToValueAtTime(880, this.ctx.currentTime + 0.3);

      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);

      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc2.start();
      osc.stop(this.ctx.currentTime + 0.35);
      osc2.stop(this.ctx.currentTime + 0.35);
    } catch (e) {}
  }

  // Soft sound for pausing a session
  playPause() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(392.00, this.ctx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.15);
    } catch (e) {}
  }

  // Sparkling success tone for level ups, task ticks, and badges
  playAchievement() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 arpeggio

      freqs.forEach((freq, idx) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0.0, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.08 + 0.04);
        gain.gain.linearRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx!.destination);

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.3);
      });
    } catch (e) {}
  }
}

export const synth = new SynthController();

// Convert seconds into human formats
export function formatTime(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const hrStr = hrs > 0 ? `${hrs}:` : "";
  const minStr = mins < 10 && hrs > 0 ? `0${mins}` : mins;
  const secStr = secs < 10 ? `0${secs}` : secs;

  return `${hrStr}${minStr}:${secStr}`;
}

export function formatHours(hours: number): string {
  if (hours === 1) return "1 hr";
  return `${hours} hrs`;
}

export function generateUUID(): string {
  return "uuid_" + Math.random().toString(36).substr(2, 9);
}

export function getMutedTailwindColor(name: string): string {
  const colors: Record<string, string> = {
    "React & TypeScript": "from-cyan-400 to-blue-500",
    "Data Structures & Algos": "from-purple-500 to-indigo-600",
    "System Design": "from-rose-400 to-pink-500",
    "UX/UI Design": "from-amber-400 to-orange-500",
    "Machine Learning": "from-lime-400 to-green-500"
  };
  return colors[name] || "from-slate-400 to-slate-600";
}

// RPG progression formulas & helper calculations
export function getLevelAndProgress(xp: number) {
  if (xp < 100) {
    return { level: 1, currentLevelXP: xp, nextLevelXP: 100, progress: (xp / 100) * 100 };
  }
  let level = 1;
  while (true) {
    const nextLevelCumulative = 25 * (level + 1) * (level + 2) - 50;
    if (xp >= nextLevelCumulative) {
      level++;
    } else {
      break;
    }
  }
  const currentLevelCumulative = level === 1 ? 0 : 25 * level * (level + 1) - 50;
  const nextLevelCumulative = 25 * (level + 1) * (level + 2) - 50;
  const xpInLevel = xp - currentLevelCumulative;
  const xpNeededForNext = nextLevelCumulative - currentLevelCumulative;
  return {
    level,
    currentLevelXP: xpInLevel,
    nextLevelXP: xpNeededForNext,
    progress: Math.min(100, Math.max(0, (xpInLevel / xpNeededForNext) * 100))
  };
}

export function getLevelFromXP(xp: number): number {
  return getLevelAndProgress(xp).level;
}

export function getLocalDateStr(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDateStr(dateStr: string): Date {
  const clean = dateStr.substring(0, 10); // get "YYYY-MM-DD"
  const parts = clean.split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    return new Date(year, month, day);
  }
  return new Date(dateStr);
}

export function calculateNewStreak(lastDateStr: string | null | undefined, todayStr: string, currentStreak: number): { nextStreak: number; updated: boolean } {
  if (!lastDateStr) {
    return { nextStreak: currentStreak ?? 0, updated: false };
  }
  
  const cleanLast = lastDateStr.substring(0, 10);
  const cleanToday = todayStr.substring(0, 10);
  
  if (cleanLast === cleanToday) {
    return { nextStreak: currentStreak ?? 0, updated: false };
  }
  
  // Parse dates to verify consecutive days using local year/month/day parameters
  const lastDate = parseLocalDateStr(cleanLast);
  const todayDate = parseLocalDateStr(cleanToday);
  
  const diffTime = todayDate.getTime() - lastDate.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 1) {
    return { nextStreak: (currentStreak || 0) + 1, updated: true };
  } else if (diffDays > 1) {
    return { nextStreak: 0, updated: true };
  } else {
    // todayDate is in the past compared to lastDate
    return { nextStreak: currentStreak ?? 0, updated: false };
  }
}

