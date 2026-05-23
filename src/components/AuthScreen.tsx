/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "./AppContext";
import { KeyRound, Mail, User, Info, ArrowLeft, ShieldAlert, Sparkles, Wand2 } from "lucide-react";
import { synth } from "../utils";

interface AuthScreenProps {
  onBackToLanding: () => void;
}

export default function AuthScreen({ onBackToLanding }: AuthScreenProps) {
  const { login, signup, loginWithGoogle } = useApp();
  const [isLogin, setIsLogin] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");

  // Onboarding Wizard Flow States
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [focusFocusArea, setFocusFocusArea] = useState("Software Engineering");
  const [primaryWeeklyGoal, setPrimaryWeeklyGoal] = useState("300"); // minutes

  const [loading, setLoading] = useState(false);

  // Password reset simulation
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleToggleMode = () => {
    synth.playTick();
    setIsLogin(!isLogin);
    setErrorMessage(null);
    setForgotMode(false);
    setResetSuccess(false);
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    synth.playTick();
    if (!email) {
      setErrorMessage("Please fill in your registered email first.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setResetSuccess(true);
      setErrorMessage(null);
      synth.playAchievement();
    }, 1500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    synth.playTick();
    setErrorMessage(null);

    if (!email || !password || (!isLogin && !username)) {
      setErrorMessage("Please complete all requested parameters.");
      return;
    }

    if (!isLogin && password.length < 6) {
      setErrorMessage("Password must exist with at least 6 tokens/characters.");
      return;
    }

    // Step 2 of register: Collect custom onboarding specifications
    if (!isLogin && !isOnboarding) {
      synth.playStart();
      setIsOnboarding(true);
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await signup(username, email, password);
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An unexpected credentials mismatch occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    synth.playTick();
    setErrorMessage(null);
    setLoading(true);
    try {
      if (loginWithGoogle) {
        await loginWithGoogle();
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Google secure key access handshake aborted or failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Visual background spotlights */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-brand-purple/10 blur-[100px] pointer-events-none" />
      <div className="absolute top-1/3 left-1/3 -translate-x-1/2 -translate-y-1/2 w-[250px] h-[250px] rounded-full bg-brand-cyan/5 blur-[80px] pointer-events-none" />

      {/* Frame wrapper */}
      <div className="w-full max-w-[460px] relative z-10">
        
        {/* Return link */}
        <button
          onClick={() => {
            synth.playTick();
            onBackToLanding();
          }}
          className="inline-flex items-center space-x-2 text-xs text-slate-400 hover:text-white mb-6 transition-colors font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Grid Sector</span>
        </button>

        {/* Auth Shield Box */}
        <div className="glass-panel-glow rounded-2xl p-8 relative">
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center space-x-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-blue to-brand-purple flex items-center justify-center">
                <Wand2 className="w-4.5 h-4.5 text-white" />
              </div>
              <span className="font-display font-bold text-lg tracking-tight text-white">FocusForge Auth</span>
            </div>

            {forgotMode ? (
              <>
                <h2 className="font-display text-xl font-bold text-slate-100">Restore Access Tunnel</h2>
                <p className="text-xs text-slate-400 mt-1">We will transmit a secured key override reset link.</p>
              </>
            ) : !isLogin && isOnboarding ? (
              <>
                <h2 className="font-display text-xl font-bold text-brand-cyan uppercase tracking-wide flex items-center justify-center space-x-1.5 justify-center">
                  <Sparkles className="w-4 h-4" />
                  <span>Onboarding Profile</span>
                </h2>
                <p className="text-xs text-slate-400 mt-1">Configure your focal parameters inside FocusForge.</p>
              </>
            ) : (
              <>
                <h2 className="font-display text-xl font-bold text-slate-100">
                  {isLogin ? "Unlock Interface Room" : "Register Forge Terminal"}
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  {isLogin ? "Deploy your tokens to enter collaborative focus stats." : "Assemble an identity node to compete over hours."}
                </p>
              </>
            )}
          </div>

          {/* Feedback node */}
          {errorMessage && (
            <div className="mb-5 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-rose-300 flex items-start space-x-2 animate-pulse">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {resetSuccess && (
            <div className="mb-5 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-brand-lime flex items-start space-x-2">
              <Info className="w-4 h-4 text-brand-lime shrink-0 mt-0.5" />
              <span>An action override/token was delivered. (Simulated success!)</span>
            </div>
          )}

          {/* FORGOT ACCESS MODE FLOW */}
          {forgotMode ? (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-2">Registered Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => { setErrorMessage(null); setEmail(e.target.value); }}
                    className="w-full pl-10 pr-4 py-3 bg-brand-bg border border-white/10 rounded-xl text-neutral-200 text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue/30 outline-none transition-all placeholder:text-slate-600"
                    placeholder="e.g. pilot@focusforge.app"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-brand-blue to-brand-purple text-xs font-display font-bold uppercase tracking-wider text-white hover:scale-[1.01] transition-transform shadow-[0_4px_15px_rgba(77,168,255,0.15)] mt-6 disabled:opacity-50"
              >
                {loading ? "Transmitting..." : "Generate Bypass Tunnel"}
              </button>

              <div className="text-center mt-4">
                <button
                  type="button"
                  onClick={() => { synth.playTick(); setForgotMode(false); }}
                  className="text-xs text-brand-blue hover:underline bg-transparent border-none outline-none cursor-pointer"
                >
                  Return to normal gate
                </button>
              </div>
            </form>
          ) : !isLogin && isOnboarding ? (
            /* REGISTRATION ONBOARDING SECTION */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-3 pb-2 border-b border-white/5">
                <p className="text-xs text-slate-300 font-medium">Select your main academic context:</p>
                <div className="grid grid-cols-2 gap-2">
                  {["Software Engineering", "DSA & Algos", "UX Research", "Deep Learning"].map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => { synth.playTick(); setFocusFocusArea(topic); }}
                      className={`p-3 rounded-xl border text-left text-xs transition-all ${
                        focusFocusArea === topic
                          ? "bg-brand-blue/10 border-brand-blue text-white"
                          : "bg-white/[0.01] border-white/5 text-slate-400 hover:border-white/15"
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-slate-300 font-medium">Primary weekly target intensity:</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { val: "120", label: "Casual (2h)" },
                    { val: "300", label: "Steady (5h)" },
                    { val: "720", label: "Grind (12h)" },
                  ].map((target) => (
                    <button
                      key={target.val}
                      type="button"
                      onClick={() => { synth.playTick(); setPrimaryWeeklyGoal(target.val); }}
                      className={`p-2 rounded-xl border text-center text-xs transition-all ${
                        primaryWeeklyGoal === target.val
                          ? "bg-brand-purple/10 border-brand-purple text-white"
                          : "bg-white/[0.01] border-white/5 text-slate-400 hover:border-white/15"
                      }`}
                    >
                      {target.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => { synth.playTick(); setIsOnboarding(false); }}
                  className="flex-1 py-3 border border-white/10 hover:border-white/20 text-xs text-slate-300 rounded-xl transition-all font-semibold"
                >
                  Adjust Credentials
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-3 bg-gradient-to-r from-brand-blue via-brand-cyan to-brand-purple text-xs font-bold uppercase tracking-wider text-white rounded-xl shadow-lg hover:scale-[1.01] transition-transform focus:outline-none disabled:opacity-50"
                >
                  {loading ? "Forging Node..." : "Initiate Terminal"}
                </button>
              </div>
            </form>
          ) : (
            /* STANDARD LOGIN / SIGNUP FORM */
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {!isLogin && (
                <div>
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">Display Username</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-brand-bg border border-white/10 rounded-xl text-neutral-200 text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue/30 outline-none transition-all placeholder:text-slate-600"
                      placeholder="e.g. CaptainFocus"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider mb-2">Cognitive/Email Node</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-brand-bg border border-white/10 rounded-xl text-neutral-200 text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue/30 outline-none transition-all placeholder:text-slate-600"
                    placeholder="e.g. user@focusforge.app"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-[10px] font-mono text-slate-400 uppercase tracking-wider">Passphrase Node</label>
                  {isLogin && (
                    <button
                      type="button"
                      onClick={() => { synth.playTick(); setForgotMode(true); }}
                      className="text-[10px] text-brand-blue hover:underline bg-transparent border-none cursor-pointer"
                    >
                      Forgot override key?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-brand-bg border border-white/10 rounded-xl text-neutral-200 text-sm focus:border-brand-blue focus:ring-1 focus:ring-brand-blue/30 outline-none transition-all placeholder:text-slate-600"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-blue to-brand-purple text-xs font-display font-bold uppercase tracking-widest text-white hover:scale-[1.01] transition-transform shadow-[0_4px_20px_rgba(77,168,255,0.2)] mt-6 disabled:opacity-50 font-semibold"
              >
                {loading ? "Establishing sync..." : isLogin ? "Unlock Workspace" : "Begin Onboarding Calibration"}
              </button>

              {/* Secure Google authentication node link */}
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/5"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-[#0b0c14] px-2 text-slate-500 font-mono text-[9px] tracking-widest">or calibrate via</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={loading}
                className="w-full py-3 rounded-xl border border-white/10 hover:border-white/20 bg-white/[0.02] hover:bg-white/[0.04] text-xs font-semibold text-slate-300 flex items-center justify-center space-x-2.5 transition-all shadow-md active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                </svg>
                <span>Google Secure Access Node</span>
              </button>

              <div className="text-center mt-6 pt-4 border-t border-white/5 text-xs text-slate-400">
                <span>{isLogin ? "New cognitive user?" : "Already hold an encryption profile?"} </span>
                <button
                  type="button"
                  onClick={handleToggleMode}
                  className="font-semibold text-brand-cyan hover:underline bg-transparent border-none cursor-pointer ml-1"
                >
                  {isLogin ? "Apply for new Node" : "Access direct Gate"}
                </button>
              </div>

            </form>
          )}

        </div>
      </div>
    </div>
  );
}
