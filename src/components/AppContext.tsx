/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { User, Friendship, StudySession, Goal, Subject, Achievement, Notification, LiveSession, ActivityFeedItem, AISuggestion } from "../types";
import { synth } from "../utils";

interface AppContextType {
  user: User | null;
  token: string | null;
  friendships: any[];
  sessions: StudySession[];
  goals: Goal[];
  subjects: Subject[];
  achievements: Achievement[];
  notifications: Notification[];
  liveSessions: LiveSession[];
  feedItems: ActivityFeedItem[];
  stats: {
    totalHours: number;
    streak: number;
    goalsCount: number;
    focusScore: number;
    productivityScore: number;
  };
  aiSuggestion: AISuggestion | null;
  aiLoading: boolean;
  isLoading: boolean;
  
  // Auth actions
  login: (email: string, password: string) => Promise<void>;
  signup: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  
  // App operations
  addSubject: (name: string, color: string, notes?: string) => Promise<void>;
  updateSubject: (id: string, tasks: any[], notes?: string) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;
  addGoal: (subject: string, targetMinutes: number, deadline?: string) => Promise<void>;
  logSession: (subject: string, topic: string, durationSeconds: number, type: 'pomodoro' | 'stopwatch') => Promise<any>;
  
  // Social networks
  sendFriendRequest: (friendId: string) => Promise<void>;
  respondFriendRequest: (friendshipId: string, accept: boolean) => Promise<void>;
  getStrangerUsers: () => Promise<any[]>;
  getLeaderboard: () => Promise<any[]>;
  
  // Heartbeats & Polling
  sendTimerHeartbeat: (subject: string, topic: string, elapsedSeconds: number, isPaused: boolean) => void;
  stopTimerHeartbeat: () => void;
  dismissNotifications: () => void;
  triggerAISuggestion: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be invoked within an AppProvider");
  return context;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [friendships, setFriendships] = useState<any[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [liveSessions, setLiveSessions] = useState<LiveSession[]>([]);
  const [feedItems, setFeedItems] = useState<ActivityFeedItem[]>([]);
  const [aiSuggestion, setAiSuggestion] = useState<AISuggestion | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Focus Statistics Dashboard cache
  const [stats, setStats] = useState({
    totalHours: 0,
    streak: 1,
    goalsCount: 0,
    focusScore: 70,
    productivityScore: 65,
  });

  // Track key credentials in refs to avoid useEffect closures
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = token;

  // Initialize from LocalStorage
  useEffect(() => {
    const savedToken = localStorage.getItem("ff_token");
    const savedUser = localStorage.getItem("ff_user");
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  // Set up polling on login
  useEffect(() => {
    if (!token) return;
    
    // Initial fetch batch
    fetchAllData();

    // Fast polling (Presence details, notifications and feeds - every 4 seconds)
    const fastInterval = setInterval(() => {
      fetchRealtimeStreams();
    }, 4000);

    // Medium polling (Leaderboard, main stats, goals history - every 15 seconds)
    const slowInterval = setInterval(() => {
      fetchSlowerStats();
    }, 15000);

    return () => {
      clearInterval(fastInterval);
      clearInterval(slowInterval);
    };
  }, [token]);

  const fetchAllData = async () => {
    if (!tokenRef.current) return;
    try {
      const headers = { Authorization: `Bearer ${tokenRef.current}` };
      
      const [statsRes, subjRes, goalsRes, sessRes, notifyRes, friendRes] = await Promise.all([
        fetch("/api/dashboard/stats", { headers }).then(r => r.json()),
        fetch("/api/subjects", { headers }).then(r => r.json()),
        fetch("/api/goals", { headers }).then(r => r.json()),
        fetch("/api/sessions", { headers }).then(r => r.json()),
        fetch("/api/notifications", { headers }).then(r => r.json()),
        fetch("/api/social/friends", { headers }).then(r => r.json()),
      ]);

      if (!statsRes.error) setStats(statsRes);
      if (!subjRes.error) setSubjects(subjRes);
      if (!goalsRes.error) setGoals(goalsRes);
      if (!sessRes.error) setSessions(sessRes);
      if (!notifyRes.error) setNotifications(notifyRes);
      if (!friendRes.error) setFriendships(friendRes);

      // Trigger initial real-time poll
      fetchRealtimeStreams();
    } catch (e) {
      console.error("Critical: Failed to pre-stage dashboard indices", e);
    }
  };

  const fetchRealtimeStreams = async () => {
    if (!tokenRef.current) return;
    try {
      const headers = { Authorization: `Bearer ${tokenRef.current}` };

      const [liveRes, feedRes, notifyRes, friendRes] = await Promise.all([
        fetch("/api/live/active", { headers }).then(r => r.json()),
        fetch("/api/social/feed", { headers }).then(r => r.json()),
        fetch("/api/notifications", { headers }).then(r => r.json()),
        fetch("/api/social/friends", { headers }).then(r => r.json()),
      ]);

      if (!liveRes.error) setLiveSessions(liveRes);
      if (!feedRes.error) setFeedItems(feedRes);
      if (!notifyRes.error) {
        // Find if list has new unread notification to trigger sound
        const currentUnread = notifyRes.filter((n: any) => !n.read).length;
        const pastUnread = notifications.filter((n: any) => !n.read).length;
        if (currentUnread > pastUnread) {
          synth.playAchievement();
        }
        setNotifications(notifyRes);
      }
      if (!friendRes.error) setFriendships(friendRes);
    } catch (e) {
      console.error("Poller heartbeat link down", e);
    }
  };

  const fetchSlowerStats = async () => {
    if (!tokenRef.current) return;
    try {
      const headers = { Authorization: `Bearer ${tokenRef.current}` };
      const [statsRes, goalsRes] = await Promise.all([
        fetch("/api/dashboard/stats", { headers }).then(r => r.json()),
        fetch("/api/goals", { headers }).then(r => r.json()),
      ]);

      if (!statsRes.error) setStats(statsRes);
      if (!goalsRes.error) setGoals(goalsRes);
    } catch (e) {}
  };

  // Authenticators
  const login = async (email: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    localStorage.setItem("ff_token", data.token);
    localStorage.setItem("ff_user", JSON.stringify(data.user));
    
    setToken(data.token);
    setUser(data.user);
    synth.playStart();
  };

  const signup = async (username: string, email: string, password: string) => {
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    localStorage.setItem("ff_token", data.token);
    localStorage.setItem("ff_user", JSON.stringify(data.user));

    setToken(data.token);
    setUser(data.user);
    synth.playAchievement();
  };

  const logout = () => {
    // Notify server to release active heartbeats
    stopTimerHeartbeat();
    
    localStorage.removeItem("ff_token");
    localStorage.removeItem("ff_user");
    setToken(null);
    setUser(null);
    setFriendships([]);
    setSessions([]);
    setGoals([]);
    setNotifications([]);
    setLiveSessions([]);
    setFeedItems([]);
    setStats({
      totalHours: 0,
      streak: 1,
      goalsCount: 0,
      focusScore: 70,
      productivityScore: 65,
    });
    setAiSuggestion(null);
    synth.playPause();
  };

  // Study management
  const addSubject = async (name: string, color: string, notes?: string) => {
    if (!token) return;
    const res = await fetch("/api/subjects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ name, color, notes }),
    });
    const sub = await res.json();
    if (sub.error) throw new Error(sub.error);

    setSubjects(prev => [...prev, sub]);
    synth.playTick();
  };

  const updateSubject = async (id: string, tasks: any[], notes?: string) => {
    if (!token) return;
    const res = await fetch(`/api/subjects/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ tasks, notes }),
    });
    const updated = await res.json();
    if (updated.error) throw new Error(updated.error);

    setSubjects(prev => prev.map(s => s.id === id ? updated : s));
  };

  const deleteSubject = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/subjects/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const dat = await res.json();
    if (dat.error) throw new Error(dat.error);

    setSubjects(prev => prev.filter(s => s.id !== id));
    synth.playPause();
  };

  // Goals
  const addGoal = async (subject: string, targetMinutes: number, deadline?: string) => {
    if (!token) return;
    const res = await fetch("/api/goals", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
         Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ subject, targetMinutes, deadline }),
    });
    const goal = await res.json();
    if (goal.error) throw new Error(goal.error);

    setGoals(prev => [...prev, goal]);
    synth.playTick();
  };

  // Timer Heartbeats
  const sendTimerHeartbeat = async (subject: string, topic: string, elapsedSeconds: number, isPaused: boolean) => {
    if (!token) return;
    try {
      await fetch("/api/live/heartbeat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ subject, topic, elapsed: elapsedSeconds, isPaused }),
      });
    } catch (e) {}
  };

  const stopTimerHeartbeat = async () => {
    if (!token) return;
    try {
      await fetch("/api/live/stop", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (e) {}
  };

  const logSession = async (subject: string, topic: string, durationSeconds: number, type: 'pomodoro' | 'stopwatch') => {
    if (!token) return;
    stopTimerHeartbeat();

    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ subject, topic, duration: durationSeconds, type }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    synth.playAchievement();
    
    // Refresh indices
    fetchAllData();

    // Level up announcement inside notifications
    if (data.leveledUp && user) {
      const updatedUser = { ...user, level: data.newLevel, xp: user.xp + data.xpGained };
      setUser(updatedUser);
      localStorage.setItem("ff_user", JSON.stringify(updatedUser));
    }
    
    return data;
  };

  // Social interactions
  const sendFriendRequest = async (friendId: string) => {
    if (!token) return;
    const res = await fetch("/api/social/request", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ friendId }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    synth.playTick();
    fetchAllData();
  };

  const respondFriendRequest = async (friendshipId: string, accept: boolean) => {
    if (!token) return;
    const res = await fetch("/api/social/respond", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
         Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ friendshipId, accept }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);

    if (accept) synth.playAchievement();
    else synth.playPause();

    fetchAllData();
  };

  const getStrangerUsers = async () => {
    if (!token) return [];
    const res = await fetch("/api/social/users", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  };

  const getLeaderboard = async () => {
    if (!token) return [];
    const res = await fetch("/api/social/leaderboard", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.json();
  };

  const dismissNotifications = async () => {
    if (!token) return;
    try {
      await fetch("/api/notifications/read", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) {}
  };

  // AI Insights Recommendation
  const triggerAISuggestion = async () => {
    if (!token) return;
    setAiLoading(true);
    try {
      const res = await fetch("/api/gemini/insights", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setAiSuggestion(data);
    } catch (e) {
      console.error("Fail secure Gemini AI load", e);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        token,
        friendships,
        sessions,
        goals,
        subjects,
        achievements,
        notifications,
        liveSessions,
        feedItems,
        stats,
        aiSuggestion,
        aiLoading,
        isLoading,
        login,
        signup,
        logout,
        addSubject,
        updateSubject,
        deleteSubject,
        addGoal,
        logSession,
        sendFriendRequest,
        respondFriendRequest,
        getStrangerUsers,
        getLeaderboard,
        sendTimerHeartbeat,
        stopTimerHeartbeat,
        dismissNotifications,
        triggerAISuggestion,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
