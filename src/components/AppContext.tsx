/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { 
  User, 
  StudySession, 
  Goal, 
  Subject, 
  Achievement, 
  Notification, 
  LiveSession, 
  ActivityFeedItem, 
  AISuggestion,
  Challenge,
  ChampionHistory,
  Reflection,
  DailyLifeMetrics,
  PetState,
  TeamGroup,
  DailyQuest
} from "../types";
import { synth, getLocalDateStr, calculateNewStreak, getLevelAndProgress, getLevelFromXP } from "../utils";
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
  challenges: Challenge[];
  activeUnlockedBadge: any | null;
  setActiveUnlockedBadge: (badge: any | null) => void;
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
  logSession: (
    subject: string, 
    topic: string, 
    durationSeconds: number, 
    type: 'pomodoro' | 'stopwatch',
    moodBefore?: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm',
    moodAfter?: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm',
    reflection?: Reflection
  ) => Promise<any>;
  deleteSession: (id: string) => Promise<void>;
  
  // Social networks
  sendFriendRequest: (friendId: string) => Promise<void>;
  respondFriendRequest: (friendshipId: string, accept: boolean) => Promise<void>;
  getStrangerUsers: () => Promise<any[]>;
  getLeaderboard: () => Promise<any[]>;
  sendNudge: (friendId: string, message: string) => Promise<void>;
  sendReaction: (friendId: string, emoji: string) => Promise<void>;
  sendComment: (friendId: string, commentText: string) => Promise<void>;

  // Challenges
  createChallenge: (friendId: string, friendName: string, type: 'hours' | 'problems' | 'chapter' | 'weekly' | 'sprint', targetValue: number, expiresHours: number) => Promise<void>;
  acceptChallenge: (challengeId: string) => Promise<void>;
  rejectChallenge: (challengeId: string) => Promise<void>;
  
  // Heartbeats & Polling
  sendTimerHeartbeat: (subject: string, topic: string, elapsedSeconds: number, isPaused: boolean, goalDescription?: string) => void;
  stopTimerHeartbeat: () => void;
  dismissNotifications: () => void;
  triggerAISuggestion: () => void;

  // Global persistent Timer state
  timerIsRunning: boolean;
  setTimerIsRunning: React.Dispatch<React.SetStateAction<boolean>>;
  timerType: 'pomodoro' | 'stopwatch';
  setTimerType: React.Dispatch<React.SetStateAction<'pomodoro' | 'stopwatch'>>;
  timerTimeRemaining: number;
  setTimerTimeRemaining: React.Dispatch<React.SetStateAction<number>>;
  timerElapsedSeconds: number;
  setTimerElapsedSeconds: React.Dispatch<React.SetStateAction<number>>;
  timerSelectedSubject: string;
  setTimerSelectedSubject: React.Dispatch<React.SetStateAction<string>>;
  timerTopicName: string;
  setTimerTopicName: React.Dispatch<React.SetStateAction<string>>;
  timerMoodBefore: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm';
  setTimerMoodBefore: React.Dispatch<React.SetStateAction<'tired' | 'okay' | 'energetic' | 'distracted' | 'calm'>>;
  timerFocusTheme: 'classic' | 'space' | 'cafe' | 'cyber' | 'mountain';
  setTimerFocusTheme: React.Dispatch<React.SetStateAction<'classic' | 'space' | 'cafe' | 'cyber' | 'mountain'>>;
  timerAmbientSound: string;
  setTimerAmbientSound: React.Dispatch<React.SetStateAction<string>>;
  timerIsReflectionOpen: boolean;
  setTimerIsReflectionOpen: React.Dispatch<React.SetStateAction<boolean>>;
  timerPendingSession: {
    subject: string;
    topic: string;
    duration: number;
    type: 'pomodoro' | 'stopwatch';
  } | null;
  setTimerPendingSession: React.Dispatch<React.SetStateAction<{
    subject: string;
    topic: string;
    duration: number;
    type: 'pomodoro' | 'stopwatch';
  } | null>>;

  // New Life OS Features
  dailyMetrics: DailyLifeMetrics[];
  saveDailyMetric: (dateStr: string, data: Partial<DailyLifeMetrics>) => Promise<void>;
  adoptPet: (type: 'cat' | 'dog' | 'owl' | 'fox' | 'panda', name: string) => Promise<void>;
  interactWithPet: () => Promise<void>;
  joinGroup: (groupName: string) => Promise<void>;
  leaveGroup: (groupName: string) => Promise<void>;
  updateAccountability: (name: string) => Promise<void>;
  sendEncouragement: (friendId: string, message: string) => Promise<void>;
  askAICoach: (userMessage: string) => Promise<string>;
  resetAccountToZero: () => Promise<void>;
  resetAllUsersToZero: () => Promise<void>;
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
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [activeUnlockedBadge, setActiveUnlockedBadge] = useState<any | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<AISuggestion | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Life OS Daily Trackers State
  const [dailyMetrics, setDailyMetrics] = useState<DailyLifeMetrics[]>([]);

  // Focus Statistics Dashboard Cache logic
  const [stats, setStats] = useState({
    totalHours: 0,
    streak: 0,
    goalsCount: 0,
    focusScore: 50,
    productivityScore: 50,
    xp: 0,
    totalHoursFloat: 0,
  });

  // Keep track of optional temp-registration username
  const [tempUsername, setTempUsername] = useState<string>("");

  // Global Timer and Stopwatch background state
  const [timerIsRunning, setTimerIsRunning] = useState<boolean>(false);
  const [timerType, setTimerType] = useState<'pomodoro' | 'stopwatch'>('pomodoro');
  const [timerTimeRemaining, setTimerTimeRemaining] = useState<number>(1500); // 25 mins
  const [timerElapsedSeconds, setTimerElapsedSeconds] = useState<number>(0);
  const [timerSelectedSubject, setTimerSelectedSubject] = useState<string>("");
  const [timerTopicName, setTimerTopicName] = useState<string>("");
  const [timerMoodBefore, setTimerMoodBefore] = useState<'tired' | 'okay' | 'energetic' | 'distracted' | 'calm'>("okay");
  const [timerFocusTheme, setTimerFocusTheme] = useState<'classic' | 'space' | 'cafe' | 'cyber' | 'mountain'>("classic");
  const [timerAmbientSound, setTimerAmbientSound] = useState<string>("none");
  const [timerIsReflectionOpen, setTimerIsReflectionOpen] = useState<boolean>(false);
  const [timerPendingSession, setTimerPendingSession] = useState<{
    subject: string;
    topic: string;
    duration: number;
    type: 'pomodoro' | 'stopwatch';
  } | null>(null);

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
              xp: 0,
              level: 1,
              streak: 0,
              studyXp: 0,
              studyLevel: 1,
              growthXp: 0,
              growthLevel: 1,
              lastActiveDateStr: getLocalDateStr(),
              lastActive: new Date().toISOString(),
              createdAt: new Date().toISOString()
            };
            await setDoc(userRef, profileData);
          } else {
            const rawData = userSnap.data() as User;
            let needsSave = false;

            // Migrate if needed
            let sXp = rawData.studyXp !== undefined ? rawData.studyXp : (rawData.xp || 0);
            let sLvl = rawData.studyLevel !== undefined ? rawData.studyLevel : getLevelFromXP(sXp);
            let gXp = rawData.growthXp !== undefined ? rawData.growthXp : 0;
            let gLvl = rawData.growthLevel !== undefined ? rawData.growthLevel : getLevelFromXP(gXp);

            if (rawData.studyXp === undefined || rawData.growthXp === undefined) {
              needsSave = true;
            }

            const todayStr = getLocalDateStr();
            const lastDateStr = rawData.lastActiveDateStr || getLocalDateStr(new Date(rawData.lastActive || Date.now()));
            const currentStreak = rawData.streak ?? 0;
            const { nextStreak, updated: streakUpdated } = calculateNewStreak(lastDateStr, todayStr, currentStreak);

            const updateData: any = {
              lastActive: new Date().toISOString(),
              studyXp: sXp,
              studyLevel: sLvl,
              growthXp: gXp,
              growthLevel: gLvl,
            };

            if (streakUpdated || rawData.lastActiveDateStr === undefined) {
              updateData.streak = nextStreak;
              updateData.lastActiveDateStr = todayStr;
              needsSave = true;
            }

            if (needsSave || streakUpdated) {
              await updateDoc(userRef, updateData);
            }

            profileData = { ...rawData, ...updateData };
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

  const userRef = useRef<User | null>(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Firebase real-time subscription listeners
  useEffect(() => {
    if (!token) return;

    // 0. User Profile Real-time Listener
    const unsubUser = onSnapshot(doc(db, "users", token), (snap) => {
      if (snap.exists()) {
        const uData = snap.data() as User;
        setUser(uData);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${token}`);
    });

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

    // 5.5 Daily Metrics Listener
    const metricsQuery = collection(db, "users", token, "daily_metrics");
    const unsubMetrics = onSnapshot(metricsQuery, (snap) => {
      const items = snap.docs.map(d => ({ id: d.id, ...d.data() })) as DailyLifeMetrics[];
      setDailyMetrics(items.sort((a,b) => b.id.localeCompare(a.id)));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `users/${token}/daily_metrics`);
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
            streak: 0,
            xp: 0,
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
          totalHours: typeof peerData.totalHours === 'number' ? peerData.totalHours : Number((peerData.xp / 1000).toFixed(1)),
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

    // 8. Focus Battles Challenge Listener
    const chalQuery1 = query(collection(db, "challenges"), where("creatorId", "==", token));
    const chalQuery2 = query(collection(db, "challenges"), where("friendId", "==", token));

    let chalList1: Challenge[] = [];
    let chalList2: Challenge[] = [];

    const handleUpdateChallenges = (pList1: Challenge[], pList2: Challenge[]) => {
      const merged = [...pList1, ...pList2];
      const unique = Array.from(new Map(merged.map(item => [item.id, item])).values());
      setChallenges(unique);
    };

    const unsubChal1 = onSnapshot(chalQuery1, (snap) => {
      chalList1 = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Challenge[];
      handleUpdateChallenges(chalList1, chalList2);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "challenges");
    });

    const unsubChal2 = onSnapshot(chalQuery2, (snap) => {
      chalList2 = snap.docs.map(d => ({ id: d.id, ...d.data() })) as Challenge[];
      handleUpdateChallenges(chalList1, chalList2);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "challenges");
    });

    // 9. Dynamic Social Activity Feed matching user and friends
    const feedUnsub = onSnapshot(collection(db, "live_sessions"), async () => {
      // Create beautifully populated dynamic activity stream feed items
      try {
        const rawSessions: ActivityFeedItem[] = [
          {
            id: "sys_1",
            userId: "system",
            username: "System Node",
            avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80",
            type: "streak",
            detail: "Focus Grid is synchronized and fully active on Google Firestore.",
            timestamp: new Date().toISOString()
          }
        ];

        // Fetch other users' records for variety
        const userSnap = await getDocs(collection(db, "users"));
        const allUsersList = userSnap.docs.map(d => d.data()) as User[];

        // Build some realistic recent achievements and logs dynamically
        allUsersList.forEach((u, index) => {
          if (u.id !== token) {
            rawSessions.push({
              id: `user_act_${u.id}_${index}`,
              userId: u.id,
              username: u.username,
              avatar: u.avatar,
              type: "session",
              detail: `reached level <strong>${u.level}</strong> of studying with <strong>${u.xp} XP</strong> accumulated.`,
              timestamp: u.lastActive || new Date().toISOString()
            });
          }
        });

        setFeedItems(rawSessions.sort((a,b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
      } catch (err) {}
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, "live_sessions");
    });

    return () => {
      unsubUser();
      unsubSubjects();
      unsubGoals();
      unsubSessions();
      unsubAchievements();
      unsubNotifications();
      unsubMetrics();
      unsubFriendships1();
      unsubFriendships2();
      unsubLive();
      unsubChal1();
      unsubChal2();
      feedUnsub();
    };
  }, [token]);

  // Reactively calculate quick dashboard stats when core collections change
  useEffect(() => {
    if (!token) return;
    const totalSeconds = sessions.reduce((acc, s) => acc + s.duration, 0);
    const totalHours = Number((totalSeconds / 3600).toFixed(1));
    const activeGoalsCount = goals.filter(g => g.status === 'active').length;
    const currentStreak = user?.streak ?? 0;
    const focusScore = Math.min(100, Math.max(50, 50 + currentStreak * 2 + sessions.length));
    const productivityScore = Math.min(100, Math.max(50, 50 + Math.floor(totalHours * 1.5)));

    setStats(prev => ({
      ...prev,
      totalHours,
      streak: currentStreak,
      goalsCount: activeGoalsCount,
      focusScore,
      productivityScore,
      xp: user?.xp ?? 0,
    }));
  }, [sessions, goals, user, token]);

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
  const sendTimerHeartbeat = async (subject: string, topic: string, elapsedSeconds: number, isPaused: boolean, goalDescription?: string) => {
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
        lastHeartbeat: Date.now(),
        goalDescription: goalDescription || ""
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

  // Background interval logic with drift compensation for background / throttle states
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    let ticker: any;
    if (timerIsRunning) {
      lastTickRef.current = Date.now();
      ticker = setInterval(() => {
        const now = Date.now();
        const diffSeconds = Math.round((now - (lastTickRef.current || now)) / 1000);
        if (diffSeconds > 0) {
          if (timerType === 'pomodoro') {
            setTimerTimeRemaining((prev) => {
              const nextVal = prev - diffSeconds;
              return nextVal < 0 ? 0 : nextVal;
            });
            setTimerElapsedSeconds((prev) => prev + diffSeconds);
          } else {
            setTimerElapsedSeconds((prev) => prev + diffSeconds);
          }
          lastTickRef.current = now;
        }
      }, 1000);
    } else {
      lastTickRef.current = null;
    }
    return () => clearInterval(ticker);
  }, [timerIsRunning, timerType]);

  // Handle Pomodoro zero completion
  useEffect(() => {
    if (timerType === 'pomodoro' && timerIsRunning && timerTimeRemaining === 0) {
      setTimerIsRunning(false);
      try {
        synth.playAchievement();
      } catch (e) {}
      setTimerPendingSession({
        subject: timerSelectedSubject || "General Study",
        topic: timerTopicName || "Pomodoro Finished",
        duration: timerElapsedSeconds > 0 ? timerElapsedSeconds : 1500,
        type: 'pomodoro'
      });
      setTimerIsReflectionOpen(true);
    }
  }, [timerTimeRemaining, timerIsRunning, timerType, timerSelectedSubject, timerTopicName, timerElapsedSeconds]);

  // Refs to avoid frequent interval resets and excessive database traffic
  const timerSelectedSubjectRef = useRef(timerSelectedSubject);
  const timerTopicNameRef = useRef(timerTopicName);
  const timerElapsedSecondsRef = useRef(timerElapsedSeconds);

  useEffect(() => {
    timerSelectedSubjectRef.current = timerSelectedSubject;
  }, [timerSelectedSubject]);

  useEffect(() => {
    timerTopicNameRef.current = timerTopicName;
  }, [timerTopicName]);

  useEffect(() => {
    timerElapsedSecondsRef.current = timerElapsedSeconds;
  }, [timerElapsedSeconds]);

  // Active co-working telemetry heartbeat loop
  useEffect(() => {
    let heart: any;
    if (timerIsRunning) {
      const sendImmediate = () => {
        const sub = timerSelectedSubjectRef.current || "General study work";
        const topic = timerTopicNameRef.current || "Uninterrupted quiet slot";
        sendTimerHeartbeat(sub, topic, timerElapsedSecondsRef.current, false);
      };

      sendImmediate();

      heart = setInterval(() => {
        sendImmediate();
      }, 3000);
    } else {
      stopTimerHeartbeat();
    }
    return () => clearInterval(heart);
  }, [timerIsRunning]);

  // Helper helper to award a badge instantly with modal and notification
  const unlockBadge = async (badgeId: string, title: string, description: string, icon: string) => {
    if (!token) return;
    const unlockedBadges = achievements.map(a => a.badgeId);
    if (unlockedBadges.includes(badgeId)) return;

    const achRef = doc(collection(db, "users", token, "achievements"));
    const badgeObj = {
      id: achRef.id,
      userId: token,
      badgeId,
      title,
      description,
      icon,
      unlockedAt: new Date().toISOString()
    };

    try {
      await setDoc(achRef, badgeObj);
      setActiveUnlockedBadge(badgeObj); // Trigger global confetti overlay popup!
      
      const notifyRef = doc(collection(db, "users", token, "notifications"));
      await setDoc(notifyRef, {
        id: notifyRef.id,
        userId: token,
        type: "achievement",
        content: `🏆 Extraordinary! You unlocked the legendary '${title}' Badge!`,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.error("Could not record badge unlock:", e);
    }
  };

  // Log historic session
  const logSession = async (
    subject: string, 
    topic: string, 
    durationSeconds: number, 
    type: 'pomodoro' | 'stopwatch',
    moodBefore?: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm',
    moodAfter?: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm',
    reflection?: Reflection
  ) => {
    if (!token || !user) return;
    synth.playAchievement();
    
    stopTimerHeartbeat();

    // 1. Log Session Log to subcollection
    const docRef = doc(collection(db, "users", token, "sessions"));
    const finalReflection = reflection || { learned: "Studied deep topics.", wins: "Maintained flow.", struggles: "Fought distraction." };
    const newSession: StudySession = {
      id: docRef.id,
      userId: token,
      subject,
      topic: topic || "Focus Session",
      duration: durationSeconds,
      type,
      createdAt: new Date().toISOString(),
      moodBefore: moodBefore || 'okay',
      moodAfter: moodAfter || 'okay',
      reflection: finalReflection
    };

    try {
      await setDoc(docRef, newSession);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${token}/sessions/${docRef.id}`);
    }

    // 2. Grant XP / Leveling algorithm
    const studyMinutes = Math.ceil(durationSeconds / 60);
    const studyXpBase = (studyMinutes * 2) || 12; // balanced 2 XP per minute of study
    const totalStudyXpGained = studyXpBase + 10; // flat 10 XP completion bonus
    let additionalStudyXp = 0;

    // 3. Update Duo accountability streaks on active friendships
    try {
      const q1 = query(collection(db, "friendships"), where("user1Id", "==", token), where("status", "==", "accepted"));
      const q2 = query(collection(db, "friendships"), where("user2Id", "==", token), where("status", "==", "accepted"));
      const [snap1, snap2] = await Promise.all([
        getDocs(q1),
        getDocs(q2)
      ]);
      const activeFriendships = [
        ...snap1.docs.map(d => ({ id: d.id, ...d.data() } as any)),
        ...snap2.docs.map(d => ({ id: d.id, ...d.data() } as any))
      ];

      for (const fs of activeFriendships) {
        const isUser1 = fs.user1Id === token;
        const lastStudyUserSelf = isUser1 ? "lastStudyUser1" : "lastStudyUser2";
        const lastStudyUserPeer = isUser1 ? "lastStudyUser2" : "lastStudyUser1";
        
        const selfStudyStr = new Date().toISOString();
        const peerStudyStr = fs[lastStudyUserPeer];
        
        let newStreak = fs.duoStreak || 1;
        if (peerStudyStr) {
          const peerTime = new Date(peerStudyStr).getTime();
          const hoursSincePeerStudied = (Date.now() - peerTime) / (3600 * 1000);
          
          if (hoursSincePeerStudied <= 36) {
            newStreak = (fs.duoStreak || 0) + 1; // Studied closely together! Duo level up!
          } else if (hoursSincePeerStudied > 48) {
            newStreak = 1; // streak reset if peer lapsed
          }
        } else {
          newStreak = 1;
        }

        await updateDoc(doc(db, "friendships", fs.id), {
          [lastStudyUserSelf]: selfStudyStr,
          duoStreak: newStreak
        });

        // Notify peer of duo synergy!
        const peerId = isUser1 ? fs.user2Id : fs.user1Id;
        const notifyRef = doc(collection(db, "users", peerId, "notifications"));
        await setDoc(notifyRef, {
          id: notifyRef.id,
          userId: peerId,
          type: "friend_accept",
          content: `⚡ Duo Synergy! Your friend ${user.username} just completed a session! Your Duo Streak is now ${newStreak} days!`,
          read: false,
          createdAt: new Date().toISOString()
        });
      }
    } catch (e) {
      console.error("Duo streak updates failure:", e);
    }

    // 4. Update Focus Battles
    try {
      const addedMinutes = Math.ceil(durationSeconds / 60);
      const qCreator = query(collection(db, "challenges"), where("creatorId", "==", token), where("status", "==", "active"));
      const qFriend = query(collection(db, "challenges"), where("friendId", "==", token), where("status", "==", "active"));
      
      const [snap1, snap2] = await Promise.all([
        getDocs(qCreator),
        getDocs(qFriend)
      ]);

      const activeChallenges = [
        ...snap1.docs.map(d => ({ id: d.id, ...d.data() } as Challenge)),
        ...snap2.docs.map(d => ({ id: d.id, ...d.data() } as Challenge))
      ];

      for (const c of activeChallenges) {
        const isCreator = c.creatorId === token;
        const newScore = isCreator ? (c.creatorScore + addedMinutes) : (c.friendScore + addedMinutes);
        const didCreatorWin = isCreator && newScore >= c.targetValue;
        const didFriendWin = !isCreator && newScore >= c.targetValue;

        let statusUpdate: any = {};
        if (isCreator) {
          statusUpdate.creatorScore = newScore;
          if (didCreatorWin) {
            statusUpdate.status = "creator_won";
            additionalStudyXp += 50; // victory Study XP!
          }
        } else {
          statusUpdate.friendScore = newScore;
          if (didFriendWin) {
            statusUpdate.status = "friend_won";
            additionalStudyXp += 50; // victory Study XP!
          }
        }

        await updateDoc(doc(db, "challenges", c.id), statusUpdate);

        // Notify both parties of updates!
        const peerId = isCreator ? c.friendId : c.creatorId;
        const peerName = isCreator ? c.friendName : c.creatorName;
        
        const peerNotifyRef = doc(collection(db, "users", peerId, "notifications"));
        await setDoc(peerNotifyRef, {
          id: peerNotifyRef.id,
          userId: peerId,
          type: statusUpdate.status ? "challenge_win" : "challenge_invite",
          content: statusUpdate.status 
            ? `👑 FOCUS BATTLE OVER! ${user.username} has claimed victory in your Battle! Score: ${newScore}/${c.targetValue}m`
            : `📈 Battle Progress! ${user.username} logged a session. Peer Score: ${newScore}m vs Your Score: ${isCreator ? c.friendScore : c.creatorScore}m`,
          read: false,
          createdAt: new Date().toISOString()
        });

        if (statusUpdate.status) {
          const selfNotifyRef = doc(collection(db, "users", token, "notifications"));
          await setDoc(selfNotifyRef, {
            id: selfNotifyRef.id,
            userId: token,
            type: "challenge_win",
            content: `🏆 CHAMPION SLAM! You defeated ${peerName} in the study challenge and won +50 bonus Study XP!`,
            read: false,
            createdAt: new Date().toISOString()
          });
          // Unlock focus battle победа ribbon
          await unlockBadge("battle_winner", "Battle Victor", "Defeat a study accountability partner in an active Focus Battle.", "Trophy");
        }
      }
    } catch (e) {
      console.error("Focus battle sync failures:", e);
    }

    // 5. Save final XP / User profile Level indicators
    let finalStudyXp = (user.studyXp ?? user.xp ?? 0) + totalStudyXpGained + additionalStudyXp;
    let finalStudyLevel = getLevelFromXP(finalStudyXp);
    let leveledUp = finalStudyLevel > (user.studyLevel ?? user.level ?? 1);

    try {
      const sessSnap = await getDocs(collection(db, "users", token, "sessions"));
      const totalSecsCombined = sessSnap.docs.reduce((acc, d) => acc + (d.data().duration || 0), 0);
      const exactTotalHours = Number((totalSecsCombined / 3600).toFixed(1));

      const todayStr = getLocalDateStr();
      const lastDateStr = user.lastActiveDateStr || getLocalDateStr(new Date(user.lastActive || Date.now()));
      const currentStreak = user.streak ?? 0;
      const { nextStreak, updated: streakUpdated } = calculateNewStreak(lastDateStr, todayStr, currentStreak);

      const userUpdate: any = {
        studyXp: finalStudyXp,
        studyLevel: finalStudyLevel,
        // Sync original credentials for backward compatibility
        xp: finalStudyXp,
        level: finalStudyLevel,
        totalHours: exactTotalHours,
        lastActive: new Date().toISOString()
      };

      if (streakUpdated || user.lastActiveDateStr === undefined) {
        userUpdate.streak = nextStreak;
        userUpdate.lastActiveDateStr = todayStr;
      }

      await updateDoc(doc(db, "users", token), userUpdate);
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${token}`);
    }

    // 6. Keep any active matching goals sync'd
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
          await unlockBadge("goal_crusher", "Goal Crusher", "Successfully unlock any target goal aligned with a class subject.", "Target");
        } catch (e) {
          handleFirestoreError(e, OperationType.WRITE, `users/${token}/notifications/${notifyRef.id}`);
        }
      }
    }

    // 7. Auto-checking Gamified Achievements triggers
    await unlockBadge("first_session", "First Study Session", "Plant your very first seed of deep learning on FocusForge.", "Lightbulb");
    
    if (user.streak >= 7) {
      await unlockBadge("streak_7", "7 Day Flame", "Maintain a vertical study flame for 7 consecutive days.", "Flame");
    }

    const totalUserSeconds = sessions.reduce((sum, s) => sum + s.duration, 0) + durationSeconds;
    const totalUserHours = totalUserSeconds / 3600;
    if (totalUserHours >= 10) {
      await unlockBadge("deep_focus_10", "10 Hour Deep Focus", "Amass a total of 10 solid hours of focused scholarly research.", "ShieldCheck");
    }
    if (totalUserHours >= 50) {
      await unlockBadge("deep_focus_50", "Focus Monk (50 Hours)", "Revered study status containing 50 hours inside the study room.", "Activity");
    }
    if ((sessions.length + 1) >= 100) {
      await unlockBadge("sessions_100", "100 Sessions Mastery", "Log 100 distinct Pomodoro or stopwatch segments.", "Trophy");
    }
    if (durationSeconds >= 7200) {
       await unlockBadge("marathon", "Marathoner Focus", "Complete a single tireless continuous study session exceeding 2 hours.", "Clock");
     }

    return { session: newSession, status: "saved", xpGained: totalStudyXpGained, leveledUp };
  };

  // Delete historic session
  const deleteSession = async (sessionId: string) => {
    if (!token) return;
    try {
       await deleteDoc(doc(db, "users", token, "sessions", sessionId));
    } catch (e) {
       handleFirestoreError(e, OperationType.DELETE, `users/${token}/sessions/${sessionId}`);
    }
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
        totalHours: typeof (u as any).totalHours === 'number' ? (u as any).totalHours : Number((u.xp / 1000).toFixed(1))
      }));
      return list.sort((a, b) => b.xp - a.xp);
    } catch (e) {
      handleFirestoreError(e, OperationType.LIST, "users");
      return [];
    }
  };

  const sendNudge = async (friendId: string, message: string) => {
    if (!token || !user) return;
    synth.playTick();
    const notifyRef = doc(collection(db, "users", friendId, "notifications"));
    try {
      await setDoc(notifyRef, {
        id: notifyRef.id,
        userId: friendId,
        type: "nudge",
        content: `🔔 Nudge alert! ${user.username} says: "${message || 'Come study with me now!'}"`,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.error("Nudge failed:", e);
    }
  };

  const sendReaction = async (friendId: string, emoji: string) => {
    if (!token || !user) return;
    synth.playTick();
    const notifyRef = doc(collection(db, "users", friendId, "notifications"));
    try {
      await setDoc(notifyRef, {
        id: notifyRef.id,
        userId: friendId,
        type: "comment",
        content: `⚡ Reaction! ${user.username} reacted ${emoji} to your study focus!`,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.error("Reaction failed:", e);
    }
  };

  const sendComment = async (friendId: string, commentText: string) => {
    if (!token || !user) return;
    synth.playTick();
    const notifyRef = doc(collection(db, "users", friendId, "notifications"));
    try {
      await setDoc(notifyRef, {
        id: notifyRef.id,
        userId: friendId,
        type: "comment",
        content: `💬 Chat support! ${user.username} comments: "${commentText}"`,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.error("Comment failed:", e);
    }
  };

  const createChallenge = async (friendId: string, friendName: string, type: 'hours' | 'problems' | 'chapter' | 'weekly' | 'sprint', targetValue: number, expiresHours: number) => {
    if (!token || !user) return;
    synth.playTick();
    const docRef = doc(collection(db, "challenges"));
    const newChallenge: Challenge = {
      id: docRef.id,
      creatorId: token,
      friendId,
      creatorName: user.username,
      friendName,
      type,
      status: "pending",
      creatorScore: 0,
      friendScore: 0,
      targetValue,
      expiresAt: new Date(Date.now() + expiresHours * 3600 * 1000).toISOString(),
      createdAt: new Date().toISOString()
    };
    try {
      await setDoc(docRef, newChallenge);
      
      const notifyRef = doc(collection(db, "users", friendId, "notifications"));
      await setDoc(notifyRef, {
        id: notifyRef.id,
        userId: friendId,
        type: "challenge_invite",
        content: `🗡️ FOCUS BATTLE! ${user.username} challenged you to a '${type}' focus race! (Target: ${targetValue}). Dare to accept?`,
        read: false,
        createdAt: new Date().toISOString()
      });
    } catch (e) {
      console.error("Challenge creation failed:", e);
    }
  };

  const acceptChallenge = async (challengeId: string) => {
    if (!token || !user) return;
    synth.playStart();
    try {
      await updateDoc(doc(db, "challenges", challengeId), { status: "active" });
      
      const cSnap = await getDoc(doc(db, "challenges", challengeId));
      if (cSnap.exists()) {
        const cData = cSnap.data() as Challenge;
        const peerId = cData.creatorId;
        
        const notifyRef = doc(collection(db, "users", peerId, "notifications"));
        await setDoc(notifyRef, {
          id: notifyRef.id,
          userId: peerId,
          type: "challenge_invite",
          content: `⚔️ Armor Up! ${user.username} accepted your Focus Battle challenge! It is time to study!`,
          read: false,
          createdAt: new Date().toISOString()
        });
      }
    } catch (e) {
      console.error("Challenge accept failed:", e);
    }
  };

  const rejectChallenge = async (challengeId: string) => {
    synth.playPause();
    try {
      await deleteDoc(doc(db, "challenges", challengeId));
    } catch (e) {
      console.error("Challenge reject failed:", e);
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

  // Life OS Tracker Helpers
  const saveDailyMetric = async (dateStr: string, data: Partial<DailyLifeMetrics>) => {
    if (!token) return;
    
    // 1. Write the Daily Metric
    try {
      const metricRef = doc(db, "users", token, "daily_metrics", dateStr);
      const docSnap = await getDoc(metricRef);
      
      const existing = docSnap.exists() ? docSnap.data() as DailyLifeMetrics : {
        id: dateStr,
        createdAt: new Date().toISOString(),
        sleepTime: "23:00",
        wakeTime: "07:00",
        sleepDuration: 7.5,
        sleepQuality: 4,
        wakeEnergy: 4,
        sleepScore: 80,
        dietAteBreakfast: false,
        dietFruits: false,
        dietVegetables: false,
        dietProtein: false,
        dietWaterIntakeMl: 0,
        dietAvoidedJunk: false,
        dietAvoidedSugar: false,
        dietScore: 0,
        hydrationGoalMl: 3000,
        hydrationLoggedMl: 0,
        hydrationStreak: 0,
        moodMorning: 'okay',
        moodEvening: 'okay',
        dailyEnergy: 'good',
        habitsCompleted: [],
        workoutMinutes: 0,
        workoutType: 'Walking',
        workoutStreak: 0,
        stepsCount: 0,
        stepsGoal: 10000,
        screenTimeSocial: 0,
        screenTimeEnt: 0,
        screenTimeProd: 0,
        screenTimeScore: 100,
        reflectionWentWell: '',
        reflectionDidNotGoWell: '',
        reflectionLearned: '',
        reflectionImproveTomorrow: '',
        biggestWin: '',
      } as DailyLifeMetrics;

      const merged = { ...existing, ...data };
      
      // Recalculate sleep score
      if (typeof merged.sleepQuality === 'number' && typeof merged.sleepDuration === 'number') {
        merged.sleepScore = Math.min(100, Math.round(merged.sleepDuration * 10 + merged.sleepQuality * 4));
      }
      
      // Recalculate diet score
      let checkCount = 0;
      if (merged.dietAteBreakfast) checkCount++;
      if (merged.dietFruits) checkCount++;
      if (merged.dietVegetables) checkCount++;
      if (merged.dietProtein) checkCount++;
      if (merged.dietAvoidedJunk) checkCount++;
      if (merged.dietAvoidedSugar) checkCount++;
      merged.dietScore = Math.round((checkCount / 6) * 100);
      
      // Recalculate screen time score
      if (typeof merged.screenTimeSocial === 'number' && typeof merged.screenTimeEnt === 'number' && typeof merged.screenTimeProd === 'number') {
        const totalUnproductive = merged.screenTimeSocial + merged.screenTimeEnt;
        merged.screenTimeScore = Math.max(0, 100 - Math.round(totalUnproductive * 0.4) + Math.min(20, Math.round(merged.screenTimeProd * 0.1)));
      }
      
      // Calculate dynamic Growth XP reward based on check-ins
      let growthXpGainedVal = 15; // base log XP
      
      const prevWorkoutMin = existing.workoutMinutes || 0;
      const curWorkoutMin = merged.workoutMinutes || 0;
      if (curWorkoutMin >= 15 && prevWorkoutMin < 15) {
        growthXpGainedVal += 15; // Workout bonus!
      }
      
      const goalMl = merged.hydrationGoalMl || 3000;
      const loggedMl = merged.hydrationLoggedMl || 0;
      const prevLoggedMl = existing.hydrationLoggedMl || 0;
      const wasMet = prevLoggedMl >= goalMl;
      const isMet = loggedMl >= goalMl;
      if (isMet && !wasMet) {
        growthXpGainedVal += 15; // Hydration target bonus!
      }
      
      const prevHabitsCount = existing.habitsCompleted?.length || 0;
      const newHabitsCount = merged.habitsCompleted?.length || 0;
      if (newHabitsCount > prevHabitsCount) {
        growthXpGainedVal += (newHabitsCount - prevHabitsCount) * 5; // 5 XP per checked habit
      }
      
      if (merged.reflectionWentWell && !existing.reflectionWentWell) {
        growthXpGainedVal += 10; // reflection bonus!
      }

      await setDoc(metricRef, merged);

      // Award nice gamified XP on health checks
      if (user) {
        const finalGrowthXp = (user.growthXp ?? 0) + growthXpGainedVal;
        const finalGrowthLevel = getLevelFromXP(finalGrowthXp);
        
        try {
          const todayStr = getLocalDateStr();
          const lastDateStr = user.lastActiveDateStr || getLocalDateStr(new Date(user.lastActive || Date.now()));
          const currentStreak = user.streak ?? 0;
          const { nextStreak, updated: streakUpdated } = calculateNewStreak(lastDateStr, todayStr, currentStreak);

          const userUpdate: any = {
            growthXp: finalGrowthXp,
            growthLevel: finalGrowthLevel,
            lastActive: new Date().toISOString()
          };

          if (streakUpdated || user.lastActiveDateStr === undefined) {
            userUpdate.streak = nextStreak;
            userUpdate.lastActiveDateStr = todayStr;
          }

          await updateDoc(doc(db, "users", token), userUpdate);
        } catch (e) {
          handleFirestoreError(e, OperationType.WRITE, `users/${token}`);
        }
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, `users/${token}/daily_metrics/${dateStr}`);
      return; // Stop execution if metric writing failed
    }
  };

  const adoptPet = async (type: 'cat' | 'dog' | 'owl' | 'fox' | 'panda', name: string) => {
    if (!token) return;
    try {
      const pet: PetState = {
        type,
        name,
        level: 1,
        xp: 0,
        happiness: 100,
        lastInteracted: new Date().toISOString()
      };
      await updateDoc(doc(db, "users", token), {
        pet
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${token}`);
    }
  };

  const interactWithPet = async () => {
    if (!token || !user) return;
    try {
      const curPet = (user as any).pet as PetState;
      if (!curPet) return;
      
      const newXp = curPet.xp + 20;
      const updatedPet: PetState = {
        ...curPet,
        xp: newXp,
        happiness: Math.min(100, curPet.happiness + 15),
        level: Math.floor(newXp / 100) + 1,
        lastInteracted: new Date().toISOString()
      };
      
      await updateDoc(doc(db, "users", token), {
        pet: updatedPet
      });
      synth.playTick();
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${token}`);
    }
  };

  const joinGroup = async (groupName: string) => {
    if (!token || !user) return;
    try {
      const currentGroups = (user as any).groups || [];
      if (!currentGroups.includes(groupName)) {
        await updateDoc(doc(db, "users", token), {
          groups: [...currentGroups, groupName]
        });
      }
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${token}`);
    }
  };

  const leaveGroup = async (groupName: string) => {
    if (!token || !user) return;
    try {
      const currentGroups = (user as any).groups || [];
      await updateDoc(doc(db, "users", token), {
        groups: currentGroups.filter((g: string) => g !== groupName)
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${token}`);
    }
  };

  const updateAccountability = async (name: string) => {
    if (!token) return;
    try {
      await updateDoc(doc(db, "users", token), {
        accountabilityPartner: {
          name,
          status: 'active',
          streak: 1,
          lastActiveCheck: new Date().toISOString()
        }
      });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${token}`);
    }
  };

  const sendEncouragement = async (friendId: string, message: string) => {
    if (!token || !user) return;
    try {
      const notifyRef = doc(collection(db, "users", friendId, "notifications"));
      await setDoc(notifyRef, {
        id: notifyRef.id,
        userId: friendId,
        type: 'system',
        content: `Your accountability partner ${user.username} sent you some encouragement: "${message}" 🔥`,
        read: false,
        createdAt: new Date().toISOString()
      });
      synth.playAchievement();
    } catch (e) {
      console.error(e);
    }
  };

  const askAICoach = async (userMessage: string): Promise<string> => {
    if (!token) return "Not authenticated.";
    try {
      const response = await fetch("/api/gemini/coach", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ message: userMessage, stats, dailyMetrics, user })
      });
      if (response.ok) {
        const data = await response.json();
        return data.advice;
      }
      return "The AI Coach is processing. Try again soon.";
    } catch (e) {
      return "AI Coach is currently sleeping to maintain energy schedules.";
    }
  };

  const resetAccountToZero = async () => {
    synth.playStart();
    setIsLoading(true);

    try {
      if (token) {
        // Reset current user profile in Firestore
        const userRef = doc(db, "users", token);
        const resetData = {
          xp: 0,
          level: 1,
          streak: 0,
          studyXp: 0,
          studyLevel: 1,
          growthXp: 0,
          growthLevel: 1,
          totalHours: 0,
          lastActiveDateStr: getLocalDateStr(),
          lastActive: new Date().toISOString(),
        };
        await setDoc(userRef, resetData, { merge: true });

        // Delete user subcollections
        const subcollections = ["sessions", "goals", "subjects", "achievements", "notifications", "daily_metrics"];
        for (const sub of subcollections) {
          try {
            const snap = await getDocs(collection(db, "users", token, sub));
            if (!snap.empty) {
              const batch = writeBatch(db);
              snap.docs.forEach((d) => batch.delete(d.ref));
              await batch.commit();
            }
          } catch (e) {
            console.warn(`Subcollection delete skipped for ${sub}:`, e);
          }
        }

        try {
          await deleteDoc(doc(db, "live_sessions", token));
        } catch (e) {}

        if (user) {
          setUser({
            ...user,
            ...resetData,
          });
        }
      }

      // Try calling server admin reset endpoint
      try {
        await fetch("/api/admin/reset", { method: "POST" });
      } catch (e) {}

      // Clear local states to zero
      setSessions([]);
      setGoals([]);
      setSubjects([]);
      setAchievements([]);
      setNotifications([]);
      setDailyMetrics([]);
      setStats({
        totalHours: 0,
        streak: 0,
        goalsCount: 0,
        focusScore: 50,
        productivityScore: 50,
        xp: 0,
        totalHoursFloat: 0,
      });
    } catch (error) {
      console.error("Error resetting account:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const resetAllUsersToZero = async () => {
    synth.playStart();
    setIsLoading(true);

    try {
      // Query all users in Firestore and attempt to reset their metrics
      try {
        const usersSnap = await getDocs(collection(db, "users"));
        for (const uDoc of usersSnap.docs) {
          try {
            const uRef = doc(db, "users", uDoc.id);
            await setDoc(uRef, {
              xp: 0,
              level: 1,
              streak: 0,
              studyXp: 0,
              studyLevel: 1,
              growthXp: 0,
              growthLevel: 1,
              totalHours: 0,
              lastActiveDateStr: getLocalDateStr(),
              lastActive: new Date().toISOString(),
            }, { merge: true });

            const subcollections = ["sessions", "goals", "subjects", "achievements", "notifications", "daily_metrics"];
            for (const sub of subcollections) {
              try {
                const snap = await getDocs(collection(db, "users", uDoc.id, sub));
                if (!snap.empty) {
                  const batch = writeBatch(db);
                  snap.docs.forEach((d) => batch.delete(d.ref));
                  await batch.commit();
                }
              } catch (e) {}
            }
          } catch (docErr) {
            // Permission errors for peer profiles in Firestore are expected and caught safely
          }
        }
      } catch (e) {
        console.warn("Firestore bulk reset notice:", e);
      }

      // Reset local account
      await resetAccountToZero();
    } catch (error) {
      console.error("Error resetting database:", error);
    } finally {
      setIsLoading(false);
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
        challenges,
        activeUnlockedBadge,
        setActiveUnlockedBadge,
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
        deleteSession,
        sendFriendRequest,
        respondFriendRequest,
        getStrangerUsers,
        getLeaderboard,
        sendNudge,
        sendReaction,
        sendComment,
        createChallenge,
        acceptChallenge,
        rejectChallenge,
        sendTimerHeartbeat,
        stopTimerHeartbeat,
        dismissNotifications,
        triggerAISuggestion,
        timerIsRunning,
        setTimerIsRunning,
        timerType,
        setTimerType,
        timerTimeRemaining,
        setTimerTimeRemaining,
        timerElapsedSeconds,
        setTimerElapsedSeconds,
        timerSelectedSubject,
        setTimerSelectedSubject,
        timerTopicName,
        setTimerTopicName,
        timerMoodBefore,
        setTimerMoodBefore,
        timerFocusTheme,
        setTimerFocusTheme,
        timerAmbientSound,
        setTimerAmbientSound,
        timerIsReflectionOpen,
        setTimerIsReflectionOpen,
        timerPendingSession,
        setTimerPendingSession,
        // New Life OS Features
        dailyMetrics,
        saveDailyMetric,
        adoptPet,
        interactWithPet,
        joinGroup,
        leaveGroup,
        updateAccountability,
        sendEncouragement,
        askAICoach,
        resetAccountToZero,
        resetAllUsersToZero,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
