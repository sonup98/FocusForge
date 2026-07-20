/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { AppProvider, useApp } from "./components/AppContext";
import LandingPage from "./components/LandingPage";
import AuthScreen from "./components/AuthScreen";
import Navbar from "./components/Navbar";
import DashboardOverview from "./components/DashboardOverview";
import TimerPanel from "./components/TimerPanel";
import AnalyticsPanel from "./components/AnalyticsPanel";
import SocialPanel from "./components/SocialPanel";
import StudyPlanner from "./components/StudyPlanner";
import AIPanel from "./components/AIPanel";
import SpotifyPlayer from "./components/SpotifyPlayer";
import LifeOSPanel from "./components/LifeOSPanel";
import AchievementUnlockModal from "./components/AchievementUnlockModal";

import {
  LayoutDashboard,
  Timer,
  BookOpen,
  Users,
  Brain,
  Music,
  LogIn,
  Flame,
  Zap,
  Info,
  Heart,
  User
} from "lucide-react";
import { synth } from "./utils";

function WorkspaceController() {
  const { user, isLoading, activeUnlockedBadge, setActiveUnlockedBadge } = useApp();
  
  // Outer router: 'landing' | 'auth' | 'workspace'
  const [outerRoute, setOuterRoute] = useState<'landing' | 'auth'>('landing');

  // Active workspace tab
  const [currentTab, setCurrentTab] = useState<string>("overview");

  if (isLoading) {
    return (
      <div className="min-h-screen bg-brand-bg flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-brand-blue/20 border-t-brand-blue animate-spin" />
        <span className="font-mono text-xs text-slate-500 uppercase tracking-widest">BOOTING UP...</span>
      </div>
    );
  }

  // Gate 1: If not signed in and on landing routing
  if (!user && outerRoute === "landing") {
    return (
      <LandingPage
        onGetStarted={() => {
          synth.playTick();
          setOuterRoute("auth");
        }}
      />
    );
  }

  // Gate 2: Authentication screening
  if (!user && outerRoute === "auth") {
    return (
      <AuthScreen
        onBackToLanding={() => {
          synth.playTick();
          setOuterRoute("landing");
        }}
      />
    );
  }

  // Gate 3: Live Desktop Cockpit & Mobile Tab workspace
  const renderTabContent = () => {
    switch (currentTab) {
      case "overview":
        return <DashboardOverview onNavigateToTab={(tab) => setCurrentTab(tab)} />;
      case "timer":
        return <TimerPanel />;
      case "planner":
        return <StudyPlanner />;
      case "social":
        return <SocialPanel />;
      case "ai":
        return <AIPanel />;
      case "spotify":
        return <SpotifyPlayer />;
      case "life_os":
        return <LifeOSPanel />;
      case "profile":
        return <AnalyticsPanel />;
      default:
        return <DashboardOverview onNavigateToTab={(tab) => setCurrentTab(tab)} />;
    }
  };

  const navTabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "timer", label: "Focus Timer", icon: Timer },
    { id: "planner", label: "Subjects", icon: BookOpen },
    { id: "life_os", label: "Growth OS", icon: Heart },
    { id: "social", label: "Friends Study", icon: Users },
    { id: "ai", label: "AI Insights", icon: Brain },
    { id: "spotify", label: "Lofi Player", icon: Music },
    { id: "profile", label: "My Profile", icon: User },
  ];

  return (
    <div className="min-h-screen bg-brand-bg text-slate-100 flex flex-col relative overflow-hidden">
      {/* Celebrate achievement badge unlocks */}
      <AchievementUnlockModal
        badge={activeUnlockedBadge}
        onClose={() => setActiveUnlockedBadge(null)}
      />

      {/* Immersive Glowing Orbs in Background */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-[#4DA8FF]/15 rounded-full blur-[130px] animate-float-slow pointer-events-none z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-[#8B5CF6]/15 rounded-full blur-[130px] animate-float-medium pointer-events-none z-0" />

      <Navbar currentTab={currentTab} onTabChange={(tab) => setCurrentTab(tab)} />

      {/* Main Container */}
      <div className="flex-1 flex max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 pb-24 md:pb-8 relative z-10">
        
        {/* Left Side Static sidebar dock (desktop only) */}
        <aside className="hidden md:block w-52 shrink-0 text-left pr-4 border-r border-white/5 space-y-2">
          <div className="text-[9px] font-mono text-slate-500 uppercase tracking-widest pl-3.5 mb-4">STUDY MENU</div>
          
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => { synth.playTick(); setCurrentTab(tab.id); }}
                className={`w-full flex items-center space-x-3.5 px-4 py-3 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-200 ${
                  isActive
                    ? "bg-[#121A2B]/60 backdrop-blur-xl text-brand-blue border-l-[3px] border-brand-blue shadow-lg shadow-brand-blue/10"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.02]"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-brand-blue" : "text-slate-500"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Dynamic Center Workstage Screen */}
        <main className="flex-1 min-w-0 md:pl-6 max-w-full">
          {renderTabContent()}
        </main>

      </div>

      {/* Glassy Floating Bottom menu selector (Mobile portrait only) */}
      <div className="md:hidden fixed bottom-4 inset-x-4 z-40 bg-brand-dark/95 backdrop-blur-xl border border-white/10 rounded-2xl p-2 flex items-center justify-between shadow-2xl overflow-x-auto scrollbar-none">
        {navTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => { synth.playTick(); setCurrentTab(tab.id); }}
              className={`flex-1 min-w-[50px] flex flex-col items-center justify-center py-2.5 px-1 rounded-xl transition-all shrink-0 ${
                isActive ? "text-brand-blue bg-white/[0.04] scale-105" : "text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[8px] font-medium tracking-wide mt-1 uppercase truncate max-w-full px-1">{tab.label.split(" ")[0]}</span>
            </button>
          );
        })}
      </div>

    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <WorkspaceController />
    </AppProvider>
  );
}
