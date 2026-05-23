/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from "react";
import { 
  User, 
  StudySession, 
  Goal, 
  Subject, 
  Achievement, 
  Notification, 
  LiveSession, 
  ActivityFeedItem, 
  AISuggestion 
} from "../types";
import { synth } from "../utils";
import { auth, db, googleProvider } from "../firebase";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  signInWithPopup, 
  onAuthStateChanged 
} from "firebase/auth";
import { 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  getDocs, 
  onSnapshot, 
  writeBatch
} from "firebase/firestore";

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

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
  loginWithGoogle: () => Promise<void>;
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

  // Focus Statistics Dashboard Cache logic
  const [stats, setStats] = useState({
    totalHours: 0,
    streak: 1,
    goalsCount: 0,
    focusScore: 70,
    productivityScore: 65,
  });

  // Keep track of optional temp-registration username
  const [tempUsername, setTempUsername] = useState<string>("");

  // Firebase auth state synchronizer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setToken(firebaseUser.uid);
        
        let profileData: User;
        try {
          // Fetch or create Firestore user profile
          const userRef = doc(db, "users", firebaseUser.uid);
          let userSnap = await getDoc(userRef);

          if (!userSnap.exists()) {
            // If first-time user profile creation
            const avatarUrl = firebaseUser.photoURL || `https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80`;
            const emailParts = firebaseUser.email?.split("@") || ["Pilot"];
            const defaultUsername = tempUsername || firebaseUser.displayName || emailParts[0];

            profileData = {
              id: firebaseUser.uid,
              username: defaultUsername,
              email: firebaseUser.email || "",
              avatar: avatarUrl,
              xp: 150,
              level: 1,
              streak: 1,
              lastActive: new Date().toISOString(),
              createdAt: new Date().toISOString()
            };
            await setDoc(userRef, profileData);
          } else {
            profileData = userSnap.data() as User;
            // Refresh user active date
            const updateData = { lastActive: new Date().toISOString() };
            await updateDoc(userRef, updateData);
            profileData = { ...profileData, ...updateData };
          }
          
          setUser(profileData);
          setIsLoading(false);
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
        }
      } else {
        setUser(null);
        setToken(null);
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [tempUsername]);

  // Firebase real-time subscription listeners
  useEffect(() => {
    if (!token || !user) return;

    // 1. Subjects Listener
    const subQuery = collection(db, "users", token, "subjects");
    const unsubSubjects = onSnapshot(subQuery, (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Subject[];
      setSubjects(items);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${token}/subjects`);
    });

    // 2. Goals Listener
    const goalsQuery = collection(db, "users", token, "goals");
    const unsubGoals = onSnapshot(goalsQuery, (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Goal[];
      setGoals(items);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${token}/goals`);
    });

    // 3. Sessions Listener
    const sessQuery = collection(db, "users", token, "sessions");
    const unsubSessions = onSnapshot(sessQuery, (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() })) as StudySession[];
      setSessions(items);

      // Recalculate quick dashboard stats
      const totalSeconds = items.reduce((acc, s) => acc + s.duration, 0);
      const totalHours = Number((totalSeconds / 3600).toFixed(1));
      const activeGoalsCount = goals.filter(g => g.status === 'active').length;
      const focusScore = Math.min(100, Math.max(50, 70 + (user?.streak || 1) * 2 + items.length));
      const productivityScore = Math.min(100, Math.max(45, 65 + Math.floor(totalHours * 1.5)));
      
      setStats({
        totalHours,
        streak: user?.streak || 1,
        goalsCount: activeGoalsCount,
        focusScore,
        productivityScore,
      });
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${token}/sessions`);
    });

    // 4. Achievements Listener
    const achsQuery = collection(db, "users", token, "achievements");
    const unsubAchievements = onSnapshot(achsQuery, (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Achievement[];
      setAchievements(items);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${token}/achievements`);
    });

    // 5. Notifications Listener
    const notifQuery = collection(db, "users", token, "notifications");
    const unsubNotifications = onSnapshot(notifQuery, (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Notification[];
      
      // Check if we gained a new active notification
      const hasUnread = items.some(n => !n.read);
      if (hasUnread && items.length > notifications.length) {
        synth.playAchievement();
      }
      setNotifications(items.sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${token}/notifications`);
    });

    // 6. Friendships Listeners (Fetch friend links where user1Id == current, or user2Id == current)
    const fQuery1 = query(collection(db, "friendships"), where("user1Id", "==", token));
    const fQuery2 = query(collection(db, "friendships"), where("user2Id", "==", token));

    let fList1: any[] = [];
    let fList2: any[] = [];

    const handleUpdateFriendships = async (pList1: any[], pList2: any[]) => {
      const rawFriendships = [...pList1, ...pList2];
      const items = await Promise.all(rawFriendships.map(async (f) => {
        const peerId = f.user1Id === token ? f.user2Id : f.user1Id;
        
        // Fetch matching peer profiles from users
        let peerData: any;
        try {
          const peerSnap = await getDoc(doc(db, "users", peerId));
          peerData = peerSnap.exists() ? peerSnap.data() as User : {
            username: "Forge Pilot",
            avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
            streak: 1,
            xp: 150,
            level: 1
          };
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${peerId}`);
        }

        return {
          friendshipId: f.id,
          id: peerId,
          username: peerData.username,
          avatar: peerData.avatar,
          streak: peerData.streak,
          xp: peerData.xp,
          level: peerData.level,
          status: f.status,
          sentByMe: f.actionUserId === token,
        };
      }));
      setFriendships(items);
    };

    const unsubFriendships1 = onSnapshot(fQuery1, (snap) => {
      fList1 = snap.docs.map(d => d.data());
      handleUpdateFriendships(fList1, fList2);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "friendships");
    });

    const unsubFriendships2 = onSnapshot(fQuery2, (snap) => {
      fList2 = snap.docs.map(d => d.data());
      handleUpdateFriendships(fList1, fList2);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "friendships");
    });

    // 7. Real-time Live Grid active sessions
    const liveQuery = collection(db, "live_sessions");
    const unsubLive = onSnapshot(liveQuery, (snap) => {
      const items = snap.docs.map(d => d.data()) as LiveSession[];
      setLiveSessions(items.filter(item => item.userId !== token)); // filter out self
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "live_sessions");
    });

    // 8. Dynamic Social Activity Feed matching user and friends
    const feedUnsub = onSnapshot(collection(db, "live_sessions"), () => {
      // Build a dynamic local feed for interactive variety using active live users
      const feeds: ActivityFeedItem[] = [
        {
          id: "sys_1",
          userId: "system",
          username: "System Node",
          avatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=150&q=80",
          type: "streak",
          detail: "Focus Grid is now fully initialized on Google Firebase Firestore Serverless backend.",
          timestamp: new Date().toISOString()
        }
      ];
      setFeedItems(feeds);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "live_sessions");
    });

    return () => {
      unsubSubjects();
      unsubGoals();
      unsubSessions();
      unsubAchievements();
      unsubNotifications();
      unsubFriendships1();
      unsubFriendships2();
      unsubLive();
      feedUnsub();
    };
  }, [token, user]);

  // Auth Operations
  const login = async (email: string, password: string) => {
    synth.playStart();
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signup = async (username: string, email: string, password: string) => {
    synth.playStart();
    setTempUsername(username); // Save to temp state so profile writer picks up correct username
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const loginWithGoogle = async () => {
    synth.playStart();
    await signInWithPopup(auth, googleProvider);
  };

  const logout = async () => {
    synth.playPause();
    stopTimerHeartbeat();
    await signOut(auth);
    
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
  };

  // Study management
  const addSubject = async (name: string, color: string, notes?: string) => {
    if (!token) return;
    synth.playTick();
    const docRef = doc(collection(db, "users", token, "subjects"));
    try {
      await setDoc(docRef, {
        id: docRef.id,
        userId: token,
        name,
        color,
        notes: notes || "",
        tasks: [],
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${token}/subjects/${docRef.id}`);
    }
  };

  const updateSubject = async (id: string, tasks: any[], notes?: string) => {
    if (!token) return;
    const docRef = doc(db, "users", token, "subjects", id);
    const updateData: any = {};
    if (tasks !== undefined) updateData.tasks = tasks;
    if (notes !== undefined) updateData.notes = notes;
    try {
      await updateDoc(docRef, updateData);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${token}/subjects/${id}`);
    }
  };

  const deleteSubject = async (id: string) => {
    if (!token) return;
    synth.playPause();
    try {
      await deleteDoc(doc(db, "users", token, "subjects", id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `users/${token}/subjects/${id}`);
    }
  };

  // Goals
  const addGoal = async (subject: string, targetMinutes: number, deadline?: string) => {
    if (!token) return;
    synth.playTick();
    const docRef = doc(collection(db, "users", token, "goals"));
    try {
      await setDoc(docRef, {
        id: docRef.id,
        userId: token,
        subject,
        targetMinutes: Math.max(1, targetMinutes),
        currentMinutes: 0,
        status: "active",
        deadline: deadline || new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${token}/goals/${docRef.id}`);
    }
  };

  // Timer Heartbeats published to global live directory
  const sendTimerHeartbeat = async (subject: string, topic: string, elapsedSeconds: number, isPaused: boolean) => {
    if (!token || !user) return;
    try {
      await setDoc(doc(db, "live_sessions", token), {
        userId: token,
        username: user.username,
        avatar: user.avatar,
        subject,
        topic: topic || "General Work",
        startTime: new Date(Date.now() - elapsedSeconds * 1000).toISOString(),
        isPaused,
        accumulatedSeconds: elapsedSeconds,
        lastHeartbeat: Date.now()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `live_sessions/${token}`);
    }
  };

  const stopTimerHeartbeat = async () => {
    if (!token) return;
    try {
      await deleteDoc(doc(db, "live_sessions", token));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `live_sessions/${token}`);
    }
  };

  // Log historic session
  const logSession = async (subject: string, topic: string, durationSeconds: number, type: 'pomodoro' | 'stopwatch') => {
    if (!token || !user) return;
    synth.playAchievement();
    
    stopTimerHeartbeat();

    // 1. Log Session Log to subcollection
    const docRef = doc(collection(db, "users", token, "sessions"));
    const newSession = {
      id: docRef.id,
      userId: token,
      subject,
      topic: topic || "Focus Session",
      duration: durationSeconds,
      type,
      createdAt: new Date().toISOString()
    };
    try {
      await setDoc(docRef, newSession);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${token}/sessions/${docRef.id}`);
    }

    // 2. Grant XP / Leveling algorithm
    const xpGained = Math.ceil((durationSeconds / 60) * 10) || 5;
    const nextXp = (user.xp || 0) + xpGained;
    const currentLevel = user.level || 1;
    const nextThreshold = currentLevel * 1000;
    const leveledUp = nextXp >= nextThreshold;
    const newLevel = leveledUp ? currentLevel + 1 : currentLevel;

    try {
      await updateDoc(doc(db, "users", token), {
        xp: nextXp,
        level: newLevel,
        lastActive: new Date().toISOString()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${token}`);
    }

    // 3. Keep any active matching goals sync'd
    const matchingGoals = goals.filter(g => g.subject.toLowerCase() === subject.toLowerCase() && g.status === 'active');
    for (const g of matchingGoals) {
      const addedMinutes = Math.ceil(durationSeconds / 60);
      const updatedMinutes = Math.min(g.targetMinutes, g.currentMinutes + addedMinutes);
      const isCompleted = updatedMinutes >= g.targetMinutes;
      
      try {
        await updateDoc(doc(db, "users", token, "goals", g.id), {
          currentMinutes: updatedMinutes,
          status: isCompleted ? "completed" : "active"
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${token}/goals/${g.id}`);
      }

      if (isCompleted) {
        // Build direct user alert doc
        const notifyRef = doc(collection(db, "users", token, "notifications"));
        try {
          await setDoc(notifyRef, {
            id: notifyRef.id,
            userId: token,
            type: "goal_reached",
            content: `🎯 Relentless! You reached your goal for ${g.subject} (${g.targetMinutes}m required).`,
            read: false,
            createdAt: new Date().toISOString()
          });
        } catch (e) {
          handleFirestoreError(e, OperationType.WRITE, `users/${token}/notifications/${notifyRef.id}`);
        }
      }
    }

    // 4. Award milestone achievements
    const totalUserSeconds = sessions.reduce((sum, s) => sum + s.duration, 0) + durationSeconds;
    const totalUserHours = totalUserSeconds / 3600;
    const unlockedBadges = achievements.map(a => a.badgeId);

    if (totalUserHours >= 10 && !unlockedBadges.includes("deep_focus_10")) {
      const achRef = doc(collection(db, "users", token, "achievements"));
      try {
        await setDoc(achRef, {
          id: achRef.id,
          userId: token,
          badgeId: "deep_focus_10",
          title: "10 Hour Deep Focus",
          description: "Amass a total of 10 solid logical hours of focused study.",
          icon: "ShieldCheck",
          unlockedAt: new Date().toISOString()
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${token}/achievements/${achRef.id}`);
      }

      const notifyRef = doc(collection(db, "users", token, "notifications"));
      try {
        await setDoc(notifyRef, {
          id: notifyRef.id,
          userId: token,
          type: "achievement",
          content: "🏆 Legendary! You unlocked the '10 Hour Deep Focus' Badge!",
          read: false,
          createdAt: new Date().toISOString()
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `users/${token}/notifications/${notifyRef.id}`);
      }
    }

    return { session: newSession, status: "saved", xpGained, leveledUp };
  };

  // Social Friendship Requests
  const sendFriendRequest = async (friendId: string) => {
    if (!token || !user) return;
    synth.playTick();
    const friendshipId = token < friendId ? `${token}_${friendId}` : `${friendId}_${token}`;
    
    try {
      await setDoc(doc(db, "friendships", friendshipId), {
        id: friendshipId,
        user1Id: token,
        user2Id: friendId,
        status: "pending",
        actionUserId: token
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `friendships/${friendshipId}`);
    }

    // Send receiver notification
    const notifyRef = doc(collection(db, "users", friendId, "notifications"));
    try {
      await setDoc(notifyRef, {
        id: notifyRef.id,
        userId: friendId,
        type: "friend_request",
        content: `👋 Forge alert! ${user.username} transmitted a friendship connection request.`,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${friendId}/notifications/${notifyRef.id}`);
    }
  };

  const respondFriendRequest = async (friendshipId: string, accept: boolean) => {
    if (!token || !user) return;
    
    const friendshipRef = doc(db, "friendships", friendshipId);
    if (accept) {
      synth.playAchievement();
      try {
        await updateDoc(friendshipRef, {
          status: "accepted",
          actionUserId: token
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, `friendships/${friendshipId}`);
      }

      // Send accepted congratulations
      let fsSnap: any;
      try {
        fsSnap = await getDoc(friendshipRef);
      } catch (e) {
        handleFirestoreError(e, OperationType.GET, `friendships/${friendshipId}`);
      }
      if (fsSnap && fsSnap.exists()) {
        const fdata = fsSnap.data();
        const peerId = fdata.user1Id === token ? fdata.user2Id : fdata.user1Id;
        
        const notifyRef = doc(collection(db, "users", peerId, "notifications"));
        try {
          await setDoc(notifyRef, {
            id: notifyRef.id,
            userId: peerId,
            type: "friend_accept",
            content: `🔥 Focus Spark Active! ${user.username} accepted your workspace invite.`,
            read: false,
            createdAt: new Date().toISOString()
          });
        } catch (e) {
          handleFirestoreError(e, OperationType.WRITE, `users/${peerId}/notifications/${notifyRef.id}`);
        }
      }
    } else {
      synth.playPause();
      try {
        await deleteDoc(friendshipRef);
      } catch (e) {
        handleFirestoreError(e, OperationType.DELETE, `friendships/${friendshipId}`);
      }
    }
  };

  const getStrangerUsers = async () => {
    if (!token) return [];
    try {
      const snap = await getDocs(collection(db, "users"));
      const allUsers = snap.docs.map(d => d.data()) as User[];
      
      // Filter out self and any current peer friendships
      const existingPeerIds = friendships.map(f => f.id);
      return allUsers.filter(u => u.id !== token && !existingPeerIds.includes(u.id));
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, "users");
      return [];
    }
  };

  const getLeaderboard = async () => {
    if (!token) return [];
    try {
      const snap = await getDocs(collection(db, "users"));
      const allUsers = snap.docs.map(d => d.data()) as User[];
      
      const list = allUsers.map(u => ({
        id: u.id,
        username: u.username,
        avatar: u.avatar,
        level: u.level,
        streak: u.streak,
        xp: u.xp,
        totalHours: Number((u.xp / 1000).toFixed(1))
      }));
      return list.sort((a, b) => b.xp - a.xp);
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, "users");
      return [];
    }
  };

  const dismissNotifications = async () => {
    if (!token) return;
    try {
      const notifRef = collection(db, "users", token, "notifications");
      const unreadSnap = await getDocs(query(notifRef, where("read", "==", false)));
      
      const batch = writeBatch(db);
      unreadSnap.docs.forEach(d => {
        batch.update(d.ref, { read: true });
      });
      await batch.commit();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${token}/notifications`);
    }
  };

  // AI insights engine recommendation
  const triggerAISuggestion = async () => {
    if (!token) return;
    setAiLoading(true);
    setTimeout(() => {
      setAiSuggestion({
        insights: [
          "Your study intervals show beautiful operational alignment! Spaced retrieval practice is highly validated.",
          "Awesome daily consistency! Starting Pomodoro sprints in early morning sectors avoids logical drift.",
          "Incorporate high-intensity coding segments specifically into active React plans."
        ],
        weakAreas: "Track focus consistency closely on technical subjects. Target a 45-minute sprint.",
        scheduleAdvice: "Schedule a robust 30-minute review session tonight between 8 PM and 10 PM.",
        motivationalQuote: "Attention is the currency of intention. Forge ahead, pilot."
      });
      setAiLoading(false);
    }, 1000);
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
        loginWithGoogle,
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
