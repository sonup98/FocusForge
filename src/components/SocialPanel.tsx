/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "./AppContext";
import { Trophy, Users, UserPlus, Flame, Search, Check, X, ShieldAlert, Sparkles, MessageSquare, Heart } from "lucide-react";
import { synth } from "../utils";

export default function SocialPanel() {
  const {
    friendships,
    getStrangerUsers,
    getLeaderboard,
    sendFriendRequest,
    respondFriendRequest,
    liveSessions
  } = useApp();

  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [strangers, setStrangers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Reaction panel sound emitters
  const [reactionCounters, setReactionCounters] = useState<Record<string, number>>({});

  useEffect(() => {
    loadLeaderboardAndStrangers();
  }, [friendships]);

  const loadLeaderboardAndStrangers = async () => {
    try {
      const leaders = await getLeaderboard();
      setLeaderboard(leaders);

      const strList = await getStrangerUsers();
      setStrangers(strList);
    } catch (e) {}
  };

  const handleSendInvite = async (friendId: string) => {
    synth.playTick();
    setErrorMessage(null);
    try {
      await sendFriendRequest(friendId);
      alert("Study invitation node transmitted! Synchronizing status.");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to transmit invite.");
    }
  };

  const handleRespondInvite = async (friendshipId: string, accept: boolean) => {
    synth.playTick();
    try {
      await respondFriendRequest(friendshipId, accept);
    } catch (e) {}
  };

  const handleEmojiReact = (feedId: string, emoji: string) => {
    synth.playTick();
    const key = `${feedId}-${emoji}`;
    setReactionCounters((prev) => ({
      ...prev,
      [key]: (prev[key] || 0) + 1,
    }));
    synth.playAchievement();
  };

  const filteredStrangers = strangers.filter((s) =>
    s.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      
      {/* Left side: Co-workers Tracker, Requests, and Inviter Search (Cols 7) */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* Real-time Synced Study Hub */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-4">
            <h3 className="font-display font-bold text-white text-sm uppercase tracking-wide flex items-center space-x-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-cyan opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-cyan"></span>
              </span>
              <span>LIVE PEER HUD</span>
            </h3>
            <span className="text-[9px] font-mono text-slate-500 uppercase">Synchronized Timers</span>
          </div>

          <div className="space-y-3.5">
            {liveSessions.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-xs text-slate-400">No companion co-working timers are active in this buffer slot.</p>
                <p className="text-[10px] text-slate-500 mt-1">Start your own timer to highlight availability.</p>
              </div>
            ) : (
              liveSessions.map((peer, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-brand-cyan/5 border border-brand-cyan/25 shadow-[0_0_15px_rgba(34,211,238,0.05)] animate-float-medium">
                  <div className="flex items-center space-x-3">
                    <img src={peer.avatar} alt="peer avatar" className="w-9 h-9 rounded-full border border-brand-cyan/35" />
                    <div>
                      <div className="text-xs font-bold text-white">{peer.username}</div>
                      <div className="text-[10px] text-brand-cyan font-mono mt-0.5">Studies: {peer.subject} ({peer.topic})</div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-3">
                    <span className="px-2 py-0.5 rounded text-[8px] font-mono bg-brand-cyan/15 text-brand-cyan tracking-widest uppercase">ACTIVE</span>
                    <span className="text-sm font-mono font-bold text-white">{peer.isPaused ? "PAUSED" : "CRUN"}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pending received study friends coordinates */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-4">
            <h3 className="font-display font-medium text-white text-xs uppercase tracking-wider flex items-center space-x-2">
              <Users className="w-4 h-4 text-brand-purple" />
              <span>Study invitations queue</span>
            </h3>
            <span className="text-[9px] font-mono text-slate-500">Awaiting Response</span>
          </div>

          <div className="space-y-2.5">
            {friendships.filter((f) => f.status === "pending" && !f.sentByMe).length === 0 ? (
              <div className="text-center py-5">
                <p className="text-xs text-slate-500 leading-normal">Your focus invitation buffer is currently empty.</p>
              </div>
            ) : (
              friendships.filter((f) => f.status === "pending" && !f.sentByMe).map((item) => (
                <div key={item.friendshipId} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.01] border border-white/5">
                  <div className="flex items-center space-x-3">
                    <img src={item.avatar} alt="avatar" className="w-8 h-8 rounded-full border border-white/5" />
                    <div className="text-left">
                      <div className="text-xs font-semibold text-white">{item.username}</div>
                      <div className="text-[9px] text-slate-500 font-mono">LEVEL {item.level}</div>
                    </div>
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleRespondInvite(item.friendshipId, true)}
                      className="w-8 h-8 rounded-lg bg-brand-cyan/10 hover:bg-brand-cyan/20 text-brand-cyan flex items-center justify-center border border-brand-cyan/20 transition-all font-semibold"
                      title="Sync workspace"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRespondInvite(item.friendshipId, false)}
                      className="w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/20 transition-all"
                      title="Decline workspace invite"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Find Other Study Compilers */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-4">
            <h3 className="font-display font-medium text-white text-xs uppercase tracking-wider flex items-center space-x-2">
              <UserPlus className="w-4 h-4 text-brand-blue" />
              <span>Engage Other Focus Compilers</span>
            </h3>
            <span className="text-[9px] font-mono text-slate-500">Transmit Invite</span>
          </div>

          {errorMessage && (
            <div className="mb-4 p-2.5 rounded bg-red-500/10 border border-red-500/20 text-[11px] text-rose-300">
              {errorMessage}
            </div>
          )}

          {/* Search bar input placeholder */}
          <div className="relative mb-4">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 bg-brand-bg border border-white/10 rounded-xl text-xs text-slate-100 outline-none focus:border-brand-blue placeholder:text-slate-600 transition-all"
              placeholder="Filter by compiler tag..."
            />
          </div>

          <div className="space-y-3.5 max-h-48 overflow-y-auto pr-1">
            {filteredStrangers.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                No new compilers found matching query filter.
              </div>
            ) : (
              filteredStrangers.map((st) => (
                <div key={st.id} className="flex items-center justify-between p-3 rounded-lg bg-white/[0.005] border border-white/5">
                  <div className="flex items-center space-x-3">
                    <img src={st.avatar} alt="avatar" className="w-8 h-8 rounded-full border border-white/5" />
                    <div className="text-left">
                      <div className="text-xs font-semibold text-white">{st.username}</div>
                      <div className="text-[9px] text-slate-500 font-mono">LEVEL {st.level} • {st.xp} XP</div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSendInvite(st.id)}
                    className="px-3 py-1.5 rounded-lg bg-brand-blue text-[10px] font-bold text-white tracking-wide hover:shadow-lg transition-all"
                  >
                    Send Invite
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Right side: Ranked Board of Compilers (Col-span-5) */}
      <div className="lg:col-span-5">
        <div className="glass-panel rounded-2xl p-6 h-full flex flex-col justify-between" style={{ minHeight: "440px" }}>
          
          <div>
            <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-5">
              <h3 className="font-display font-bold text-white text-sm uppercase tracking-wide flex items-center space-x-2">
                <Trophy className="w-4.5 h-4.5 text-brand-lime fill-brand-lime/10" />
                <span>GRID LEADERBOARD</span>
              </h3>
              <span className="text-[9px] font-mono text-slate-500">Ranked by Focus XP</span>
            </div>

            <div className="space-y-3.5 overflow-y-auto pr-1 max-h-[380px]">
              {leaderboard.map((item, index) => {
                const isSelf = item.id === liveSessions[0]?.userId; // match dummy self
                const medals = ["#FFD700", "#C0C0C0", "#CD7F32"];

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                      index === 0
                        ? "bg-brand-blue/5 border-brand-blue/20"
                        : "bg-white/[0.01] border-white/5"
                    }`}
                  >
                    <div className="flex items-center space-x-3.5">
                      {/* Rank Index Emblem */}
                      <span className="w-5 font-mono text-xs font-bold text-slate-500 text-center">
                        {index < 3 ? (
                          <span className="text-lg" style={{ color: medals[index] }}>★</span>
                        ) : (
                          `#${index + 1}`
                        )}
                      </span>

                      <img src={item.avatar} alt="Medal Avatar" className="w-8 h-8 rounded-full border border-white/5" />
                      
                      <div className="text-left">
                        <div className="text-xs font-semibold text-white truncate max-w-[120px]">{item.username}</div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">LEVEL {item.level} • {item.streak}d Burn</div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-mono font-bold text-white">{item.xp} XP</div>
                      <div className="text-[9px] text-slate-500 font-mono">{item.totalHours} hrs</div>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/5 text-center">
            <span className="text-[10px] font-mono text-slate-500 flex items-center justify-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-lime" />
              <span>Leaderboard updates on session logs.</span>
            </span>
          </div>

        </div>
      </div>

    </div>
  );
}
