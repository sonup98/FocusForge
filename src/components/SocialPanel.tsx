/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "./AppContext";
import { Trophy, Users, UserPlus, Flame, Search, Check, X, ShieldAlert, Sparkles, MessageSquare, Heart, Sword, Zap, Send, RefreshCw } from "lucide-react";
import { synth } from "../utils";

export default function SocialPanel() {
  const {
    friendships,
    getStrangerUsers,
    getLeaderboard,
    sendFriendRequest,
    respondFriendRequest,
    liveSessions,
    challenges,
    sendNudge,
    sendReaction,
    sendComment,
    createChallenge,
    acceptChallenge,
    rejectChallenge
  } = useApp();

  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [strangers, setStrangers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quick comments inputs
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  // Challenge maker state configs
  const [battleFriendId, setBattleFriendId] = useState("");
  const [battleType, setBattleType] = useState<'hours' | 'problems' | 'chapter' | 'weekly' | 'sprint'>("sprint");
  const [battleTarget, setBattleTarget] = useState(60);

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
      alert("Friend request sent!");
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
              <span>Who's Studying Now</span>
            </h3>
            <span className="text-[9px] font-sans text-slate-500 uppercase font-semibold">Live Sessions</span>
          </div>

          <div className="space-y-4">
            {liveSessions.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-xs text-slate-400">No friends are studying right now.</p>
                <p className="text-[10px] text-slate-500 mt-1">Start your focus timer to co-work together!</p>
              </div>
            ) : (
              liveSessions.map((peer, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-brand-cyan/5 border border-brand-cyan/20 shadow-[0_0_20px_rgba(34,211,238,0.02)] flex flex-col space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3 text-left">
                      <div className="relative">
                        <img src={peer.avatar} alt="peer avatar" className="w-10 h-10 rounded-full border-2 border-brand-cyan/35 object-cover" />
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-brand-lime rounded-full border-2 border-brand-dark" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">{peer.username}</div>
                        <div className="text-[10px] text-brand-cyan font-mono mt-0.5">Studying: <strong className="text-white">{peer.subject}</strong> ({peer.topic})</div>
                        {peer.goalDescription && (
                          <div className="text-[9px] text-slate-400 mt-0.5 italic">🎯 Aim: {peer.goalDescription}</div>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="px-2 py-0.5 rounded text-[8px] font-sans bg-brand-cyan/15 text-brand-cyan tracking-widest uppercase font-bold">LIVE STUDYING</span>
                      <div className="text-xs font-mono font-bold text-white mt-1">
                        ⏱️ {peer.accumulatedSeconds ? Math.floor(peer.accumulatedSeconds / 60) : 0}m active
                      </div>
                    </div>
                  </div>

                  {/* Real-time Interaction bar */}
                  <div className="pt-2.5 border-t border-white/5 flex flex-wrap items-center justify-between gap-2.5">
                    {/* Reactions pack */}
                    <div className="flex items-center space-x-1.5 bg-white/[0.01] border border-white/5 px-2 py-1 rounded-xl">
                      {["🔥", "👋", "⭐", "🎉", "🧠"].map((emoji) => (
                        <button
                          key={emoji}
                          onClick={() => {
                            synth.playTick();
                            sendReaction(peer.userId, emoji);
                            handleEmojiReact(peer.userId, emoji);
                          }}
                          className="text-xs hover:scale-125 transition-all p-1"
                          title={`React ${emoji}`}
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>

                    {/* Quick message sender */}
                    <div className="flex items-center space-x-1.5 flex-1 max-w-xs">
                      <input
                        type="text"
                        placeholder="Encourage peer..."
                        value={commentInputs[peer.userId] || ""}
                        onChange={(e) => setCommentInputs({ ...commentInputs, [peer.userId]: e.target.value })}
                        className="flex-1 bg-brand-bg/50 border border-white/10 rounded-xl px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-brand-blue"
                      />
                      <button
                        onClick={() => {
                          const txt = commentInputs[peer.userId];
                          if (!txt) return;
                          sendComment(peer.userId, txt);
                          setCommentInputs({ ...commentInputs, [peer.userId]: "" });
                          synth.playAchievement();
                        }}
                        className="p-1.5 bg-brand-blue/15 hover:bg-brand-blue/30 text-brand-blue rounded-xl transition-all"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Intervene Nudge */}
                    <button
                      onClick={() => sendNudge(peer.userId, "Get up and focus study right now! No slacking off! ⚡")}
                      id={`nudge_btn_${peer.userId}`}
                      className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/20 text-rose-400 text-[10px] font-bold uppercase tracking-wide rounded-xl transition-all"
                    >
                      🔔 Nudge Buddy
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pending received study friends coordinates */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-4">
            <h3 className="font-display font-semibold text-white text-xs uppercase tracking-wider flex items-center space-x-2">
              <Users className="w-4 h-4 text-brand-purple" />
              <span>Friend Requests</span>
            </h3>
            <span className="text-[9px] font-sans text-slate-500 font-semibold">Pending Requests</span>
          </div>

          <div className="space-y-2.5">
            {friendships.filter((f) => f.status === "pending" && !f.sentByMe).length === 0 ? (
              <div className="text-center py-5">
                <p className="text-xs text-slate-500 leading-normal">You have no pending requests.</p>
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
                      title="Accept request"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRespondInvite(item.friendshipId, false)}
                      className="w-8 h-8 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 flex items-center justify-center border border-rose-500/20 transition-all"
                      title="Decline request"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ⚔️ Focus Battle Arena Console */}
        <div className="glass-panel rounded-2xl p-6 border border-brand-purple/20">
          <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-4">
            <h3 className="font-display font-semibold text-white text-xs uppercase tracking-wider flex items-center space-x-2">
              <Sword className="w-4 h-4 text-brand-purple animate-pulse" />
              <span>Focus Battle Arena</span>
            </h3>
            <span className="text-[9px] font-sans px-2 py-0.5 rounded bg-brand-purple/20 text-brand-purple uppercase font-bold tracking-wider">Dual challenges</span>
          </div>

          {/* Declare a challenge form */}
          <div className="space-y-3.5 mb-6 bg-white/[0.01] border border-white/5 p-4 rounded-xl text-left">
            <span className="text-[10px] uppercase font-mono tracking-widest text-[#4DA8FF] font-bold">Declare New Focus Battle</span>
            <div className="grid grid-cols-2 gap-3.5 mt-2">
              <div>
                <label className="block text-[9px] text-slate-500 uppercase mb-1">Target Opponent</label>
                <select
                  value={battleFriendId}
                  onChange={(e) => { synth.playTick(); setBattleFriendId(e.target.value); }}
                  className="w-full px-2.5 py-1.5 bg-brand-bg rounded-lg border border-white/10 text-xs text-white"
                >
                  <option value="">Choose Accepted Friend</option>
                  {friendships
                    .filter(f => f.status === "accepted")
                    .map((item) => (
                      <option key={item.id} value={item.friendId}>
                        {item.username} (Level {item.level})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-[9px] text-slate-500 uppercase mb-1">Race Target (min)</label>
                <input
                  type="number"
                  min="5"
                  max="1200"
                  value={battleTarget}
                  onChange={(e) => setBattleTarget(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 bg-brand-bg rounded-lg border border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <button
              onClick={() => {
                const targetFriend = friendships.find(f => f.friendId === battleFriendId);
                if (!battleFriendId || !targetFriend) {
                  alert("Select an accepted study partner first!");
                  return;
                }
                const targVal = Math.max(5, battleTarget);
                createChallenge(battleFriendId, targetFriend.username, battleType, targVal, 24);
                setBattleFriendId("");
                alert(`Battle challenge dispatched is active! Target minutes: ${targVal}`);
              }}
              className="w-full mt-3 py-2 bg-gradient-to-r from-brand-purple to-brand-blue hover:brightness-110 text-white font-bold text-[10px] uppercase tracking-wider rounded-lg transition-all"
            >
              Dispatch Battle Challenge ⚔️
            </button>
          </div>

          {/* List current active/pending battles */}
          <div className="space-y-3.5 max-h-64 overflow-y-auto pr-1">
            {challenges.length === 0 ? (
              <div className="text-center py-5 text-slate-500 text-xs leading-normal">
                No battles currently declared in this segment.
              </div>
            ) : (
              challenges.map((c) => {
                const isCreator = c.creatorId === liveSessions[0]?.userId || c.creatorName === "You"; // dummy tracking fallback
                const status = c.status;

                return (
                  <div key={c.id} className="p-3.5 rounded-xl border border-white/5 bg-white/[0.015] space-y-2 text-left">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center space-x-2">
                        <Sword className="w-3.5 h-3.5 text-brand-purple" />
                        <span className="text-xs font-semibold text-white">
                          {c.creatorName} vs {c.friendName}
                        </span>
                      </div>
                      <span className={`text-[9px] uppercase font-mono px-2 py-0.5 rounded ${
                        status === "active" 
                          ? "bg-brand-lime/20 text-brand-lime" 
                          : status === "pending" 
                          ? "bg-brand-blue/20 text-brand-blue animate-pulse" 
                          : "bg-amber-400/20 text-amber-300"
                      }`}>
                        {status}
                      </span>
                    </div>

                    {status === "pending" && (
                      <div className="flex items-center justify-between pt-2 border-t border-white/5">
                        <span className="text-[10px] text-slate-400 font-sans">
                          Target: <strong className="text-white">{c.targetValue}m</strong> race
                        </span>
                        {/* If in pending and you're not the creator, you can Accept or Reject */}
                        {c.friendId !== battleFriendId ? (
                          <div className="flex space-x-2">
                            <button
                              onClick={() => { synth.playStart(); acceptChallenge(c.id); }}
                              className="px-2.5 py-1 bg-brand-cyan/20 hover:bg-brand-cyan/40 text-brand-cyan text-[10px] font-bold rounded"
                            >
                              ACCEPT
                            </button>
                            <button
                              onClick={() => { synth.playPause(); rejectChallenge(c.id); }}
                              className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/40 text-rose-400 text-[10px] font-bold rounded"
                            >
                              DECLINE
                            </button>
                          </div>
                        ) : (
                          <span className="text-[9px] text-slate-500 italic">Awaiting peer reply...</span>
                        )}
                      </div>
                    )}

                    {status === "active" && (
                      <div className="space-y-1.5 pt-1.5 border-t border-white/5">
                        <div className="flex justify-between text-[10px] text-slate-300">
                          <span>{c.creatorName}: <strong>{c.creatorScore}m</strong></span>
                          <span>{c.friendName}: <strong>{c.friendScore}m</strong></span>
                        </div>
                        {/* Side side simple progress bar */}
                        <div className="w-full bg-brand-bg h-2 rounded-full overflow-hidden flex">
                          <div 
                            className="bg-brand-blue h-full" 
                            style={{ width: `${Math.min(50, (c.creatorScore / c.targetValue) * 50)}%` }} 
                          />
                          <div 
                            className="bg-brand-purple h-full ml-auto" 
                            style={{ width: `${Math.min(50, (c.friendScore / c.targetValue) * 50)}%` }} 
                          />
                        </div>
                        <div className="text-center text-[9px] text-[#4DA8FF] font-semibold mt-1">
                          Race Target: {c.targetValue}m studying
                        </div>
                      </div>
                    )}

                    {status.includes("_won") && (
                      <div className="text-[10px] text-slate-300 pt-1.5 border-t border-white/5">
                        🏆 Winner: <strong className="text-brand-lime uppercase tracking-wide">{status === "creator_won" ? c.creatorName : c.friendName}</strong> (Score: {status === "creator_won" ? c.creatorScore : c.friendScore}m vs {status === "creator_won" ? c.friendScore : c.creatorScore}m)
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Find Other Study Compilers */}
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex justify-between items-center pb-4 border-b border-white/5 mb-4">
            <h3 className="font-display font-semibold text-white text-xs uppercase tracking-wider flex items-center space-x-2">
              <UserPlus className="w-4 h-4 text-brand-blue" />
              <span>Invite New Study Friends</span>
            </h3>
            <span className="text-[9px] font-sans text-slate-500 font-semibold">Find Friends</span>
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
              placeholder="Search by username..."
            />
          </div>

          <div className="space-y-3.5 max-h-48 overflow-y-auto pr-1">
            {filteredStrangers.length === 0 ? (
              <div className="text-center py-6 text-slate-500 text-xs">
                No users found matching your search query.
              </div>
            ) : (
              filteredStrangers.map((st) => (
                <div key={st.id} className="flex items-center justify-between p-3 rounded-lg bg-white/[0.005] border border-white/5">
                  <div className="flex items-center space-x-3">
                    <img src={st.avatar} alt="avatar" className="w-8 h-8 rounded-full border border-white/5" />
                    <div className="text-left">
                      <div className="text-xs font-semibold text-white">{st.username}</div>
                      <div className="text-[9px] text-slate-500 font-sans">Level {st.level} • {st.xp} XP</div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleSendInvite(st.id)}
                    className="px-3 py-1.5 rounded-lg bg-brand-blue text-[10px] font-bold text-white tracking-wide hover:shadow-lg transition-all"
                  >
                    Add Friend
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
              <h3 className="font-display font-medium text-white text-sm uppercase tracking-wide flex items-center space-x-2">
                <Trophy className="w-4.5 h-4.5 text-brand-lime fill-brand-lime/10" />
                <span>Leaderboard</span>
              </h3>
              <span className="text-[9px] font-sans text-slate-500 font-semibold">Ranked by Study Points (XP)</span>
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
                        <div className="text-[10px] text-slate-500 font-sans mt-0.5">Level {item.level} • {item.streak}d Streak</div>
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
            <span className="text-[10px] font-sans text-slate-500 flex items-center justify-center space-x-1.5 font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-brand-lime" />
              <span>Leaderboard updates automatically after study sessions.</span>
            </span>
          </div>

        </div>
      </div>

    </div>
  );
}
