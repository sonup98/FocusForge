/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "./AppContext";
import { Bell, Flame, LogOut, ShieldAlert, Check, Moon, Zap, RotateCcw } from "lucide-react";
import { synth, getLevelAndProgress } from "../utils";

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
}

export default function Navbar({ currentTab, onTabChange }: NavbarProps) {
  const { user, logout, notifications, dismissNotifications, resetAccountToZero, resetAllUsersToZero } = useApp();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const unreadNotifications = notifications.filter((n) => !n.read);

  const handleToggleNotifications = () => {
    synth.playTick();
    setShowNotifications(!showNotifications);
    if (!showNotifications && unreadNotifications.length > 0) {
      dismissNotifications();
    }
  };

  const handleLogout = () => {
    synth.playTick();
    logout();
  };

  if (!user) return null;

  return (
    <nav className="sticky top-0 z-40 glass-panel border-b border-white/5 py-3 px-6 h-16 flex items-center justify-between">
      {/* Brand logo node */}
      <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onTabChange("overview")}>
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-blue via-brand-purple to-brand-cyan p-[1px] flex items-center justify-center">
          <div className="w-full h-full bg-brand-bg rounded-[7px] flex items-center justify-center">
            <Zap className="w-4 h-4 text-brand-blue fill-brand-blue" />
          </div>
        </div>
        <span className="font-display font-bold tracking-tight text-white hidden sm:inline-block">
          Focus Forge
        </span>
      </div>

      {/* Center shortcuts - quick indicators */}
      <div className="flex items-center space-x-6">
        {/* Streak element with glowing fire icon */}
        <div className="flex items-center space-x-2 bg-rose-500/10 border border-rose-500/15 rounded-lg px-2.5 py-1 text-rose-400 font-semibold text-xs select-none shadow-[0_0_15px_rgba(244,63,94,0.05)]">
          <Flame className="w-4 h-4 fill-rose-500 animate-pulse text-rose-500" />
          <span>{user.streak} DAY STREAK</span>
        </div>

        {/* User separate level badges */}
        {(() => {
          const studyProg = getLevelAndProgress(user?.studyXp !== undefined ? user.studyXp : (user?.xp ?? 0));
          const growthProg = getLevelAndProgress(user?.growthXp !== undefined ? user.growthXp : (user?.growthXp ?? 0));
          return (
            <div className="hidden md:flex items-center space-x-3 select-none">
              {/* Study/Learning Level Badge */}
              <div className="flex items-center space-x-2 bg-purple-500/10 border border-purple-500/20 rounded-lg px-2.5 py-1 font-mono text-[10px] text-purple-300">
                <span className="font-bold">STUDY Lvl {studyProg.level}</span>
                <div className="w-10 h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="bg-purple-400 h-full rounded-full"
                    style={{ width: `${Math.floor(studyProg.progress)}%` }}
                  />
                </div>
                <span className="text-slate-500">{Math.floor(studyProg.currentLevelXP)}/{studyProg.nextLevelXP} XP</span>
              </div>

              {/* Growth OS Level Badge */}
              <div className="flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1 font-mono text-[10px] text-emerald-300">
                <span className="font-bold">GROWTH Lvl {growthProg.level}</span>
                <div className="w-10 h-1 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-400 h-full rounded-full"
                    style={{ width: `${Math.floor(growthProg.progress)}%` }}
                  />
                </div>
                <span className="text-slate-500">{Math.floor(growthProg.currentLevelXP)}/{growthProg.nextLevelXP} XP</span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Right control utilities */}
      <div className="flex items-center space-x-4">
        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={handleToggleNotifications}
            id="panel_notification_bell"
            className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-all ${
              showNotifications
                ? "bg-brand-blue/10 border-brand-blue text-white"
                : "bg-white/[0.02] border-white/5 text-slate-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <Bell className="w-4.5 h-4.5" />
            {unreadNotifications.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-brand-cyan ring-4 ring-brand-bg animate-pulse" />
            )}
          </button>

          {/* Sizable notification panel overlay */}
          {showNotifications && (
            <div className="absolute right-0 mt-2.5 w-80 glass-panel-glow rounded-xl p-4 shadow-2xl z-50 animate-float-medium max-h-[350px] overflow-y-auto">
              <div className="flex justify-between items-center pb-2.5 border-b border-white/5 mb-3">
                <span className="text-xs font-semibold text-white uppercase tracking-wider">Notifications ({notifications.length})</span>
                {unreadNotifications.length > 0 && (
                  <span className="text-[10px] font-sans bg-brand-cyan/10 text-brand-cyan px-2 py-0.5 rounded-full">New</span>
                )}
              </div>

              {notifications.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-xs text-slate-500">You have no new notifications.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((item) => (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-lg border text-xs leading-relaxed transition-all ${
                        item.read
                          ? "bg-white/[0.01] border-white/5 text-slate-400"
                          : "bg-brand-blue/5 border-brand-blue/20 text-slate-200"
                      }`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <span className="text-[9px] font-mono text-slate-500">
                          {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        {!item.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-cyan" />
                        )}
                      </div>
                      <p>{item.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Badge Profile info */}
        <div className="flex items-center space-x-3 border-l border-white/5 pl-4">
          <img
            src={user.avatar}
            alt="User avatar"
            className="w-9 h-9 rounded-full border border-brand-blue/30 object-cover"
          />
          {(() => {
            const studyProg = getLevelAndProgress(user?.studyXp !== undefined ? user.studyXp : (user?.xp ?? 0));
            const growthProg = getLevelAndProgress(user?.growthXp !== undefined ? user.growthXp : (user?.growthXp ?? 0));
            return (
              <div className="hidden lg:block text-left">
                <p className="text-xs font-semibold text-white leading-tight">{user.username}</p>
                <p className="text-[9px] text-slate-500 font-mono uppercase">
                  S-LVL <span className="text-purple-400">{studyProg.level}</span> • G-LVL <span className="text-emerald-400">{growthProg.level}</span>
                </p>
              </div>
            );
          })()}

          {/* Reset Database Button */}
          <button
            onClick={() => {
              synth.playTick();
              setShowResetModal(true);
            }}
            id="panel_reset_db_btn"
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.02] border border-white/5 text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/20 transition-all ml-1.5"
            title="Reset Database to Zero"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Quick logout node */}
          <button
            onClick={handleLogout}
            id="panel_logout_btn"
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.02] border border-white/5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/20 transition-all ml-1.5"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Reset Database Confirmation Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="glass-panel-glow border border-amber-500/30 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 animate-scale-up">
            <div className="flex items-center space-x-3 text-amber-400">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-white text-base">Reset Database to Zero</h3>
                <p className="text-xs text-slate-400">Start clean with a fresh slate</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-white/[0.02] p-3 rounded-xl border border-white/5">
              This action will reset XP, streak counters, study levels, sessions, goals, subjects, and achievements to <strong className="text-amber-400">0</strong> for your account and reset database records.
            </p>

            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                disabled={isResetting}
                onClick={() => setShowResetModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-all"
              >
                Cancel
              </button>
              <button
                disabled={isResetting}
                onClick={async () => {
                  setIsResetting(true);
                  await resetAllUsersToZero();
                  setIsResetting(false);
                  setShowResetModal(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 border border-amber-400/30 shadow-lg shadow-amber-500/20 transition-all flex items-center space-x-2"
              >
                {isResetting ? (
                  <span>Resetting...</span>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Confirm Reset</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
