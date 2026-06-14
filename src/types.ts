/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  username: string;
  email: string;
  avatar: string;
  xp: number;
  level: number;
  streak: number;
  lastActive: string; // ISO string
  createdAt: string; // ISO string
  monthlyChampionCount?: number; // count of monthly crown wins
  studyXp: number;
  studyLevel: number;
  growthXp: number;
  growthLevel: number;
  lastActiveDateStr?: string; // YYYY-MM-DD
}

export interface UserProfile extends User {
  totalHours: number;
  focusScore: number;
  productivityScore: number;
}

export interface Friendship {
  id: string;
  user1Id: string;
  user2Id: string;
  status: 'pending' | 'accepted';
  actionUserId: string; // who sent the request
  duoStreak?: number; // shared duo streak
  lastStudyUser1?: string; // ISO string 
  lastStudyUser2?: string; // ISO string
}

export interface Reflection {
  learned: string;
  wins: string;
  struggles: string;
}

export interface StudySession {
  id: string;
  userId: string;
  subject: string;
  topic: string;
  duration: number; // in seconds
  type: 'pomodoro' | 'stopwatch';
  createdAt: string; // ISO string
  moodBefore?: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm';
  moodAfter?: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm';
  reflection?: Reflection;
}

export interface Challenge {
  id: string;
  creatorId: string;
  friendId: string;
  creatorName: string;
  friendName: string;
  type: 'hours' | 'problems' | 'chapter' | 'weekly' | 'sprint';
  status: 'pending' | 'active' | 'creator_won' | 'friend_won' | 'draw';
  creatorScore: number; // study minutes or count
  friendScore: number; // study minutes or count
  targetValue: number; // goal threshold (e.g. 120 minutes, 10 problems)
  expiresAt: string; // ISO string
  createdAt: string; // ISO string
}

export interface ChampionHistory {
  id: string;
  month: string; // e.g. "June 2026"
  winnerId: string;
  winnerName: string;
  winnerAvatar: string;
  totalHours: number;
}

export interface Goal {
  id: string;
  userId: string;
  subject: string;
  targetMinutes: number;
  currentMinutes: number;
  status: 'active' | 'completed';
  deadline: string;
}

export interface Task {
  id: string;
  text: string;
  completed: boolean;
}

export interface Subject {
  id: string;
  userId: string;
  name: string;
  color: string;
  tasks: Task[];
  notes?: string;
}

export interface Achievement {
  id: string;
  userId: string;
  badgeId: string;
  title: string;
  description: string;
  icon: string;
  unlockedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: 'friend_request' | 'friend_accept' | 'achievement' | 'goal_reached' | 'system';
  content: string;
  read: boolean;
  createdAt: string;
}

export interface LiveSession {
  userId: string;
  username: string;
  avatar: string;
  subject: string;
  topic: string;
  startTime: string; // ISO string of startup or current resume
  isPaused: boolean;
  accumulatedSeconds: number;
}

export interface ActivityFeedItem {
  id: string;
  userId: string;
  username: string;
  avatar: string;
  type: 'session' | 'achievement' | 'streak' | 'goal';
  detail: string;
  timestamp: string;
}

// AI Related Types
export interface AISuggestion {
  insights: string[];
  weakAreas: string;
  scheduleAdvice: string;
  motivationalQuote: string;
}

// Life Growth & Health trackers
export interface DailyLifeMetrics {
  id: string; // YYYY-MM-DD
  sleepTime?: string; // bedtime, e.g. "23:05"
  wakeTime?: string; // wake, e.g. "07:15"
  sleepDuration?: number; // total raw hours, e.g. 8.2
  sleepQuality?: number; // 1-5 rating
  wakeEnergy?: number; // 1-5 rating
  sleepScore?: number; // calculated score 0-100

  dietAteBreakfast?: boolean;
  dietFruits?: boolean;
  dietVegetables?: boolean;
  dietProtein?: boolean;
  dietWaterIntakeMl?: number; // current logged ml
  dietAvoidedJunk?: boolean;
  dietAvoidedSugar?: boolean;
  dietScore?: number; // 0-100

  hydrationGoalMl?: number; // default e.g. 3000
  hydrationLoggedMl?: number;
  hydrationStreak?: number;

  moodMorning?: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm';
  moodEvening?: 'tired' | 'okay' | 'energetic' | 'distracted' | 'calm';
  dailyEnergy?: 'very_low' | 'low' | 'average' | 'good' | 'excellent';

  habitsCompleted?: string[]; // array of completed habit ids: ['reading', 'exercise', 'drinking_water', 'journaling']

  workoutMinutes?: number;
  workoutType?: string; // e.g. "Gym", "Running", "Yoga"
  workoutStreak?: number;

  stepsCount?: number;
  stepsGoal?: number;

  screenTimeSocial?: number; // in mins
  screenTimeEnt?: number; // in mins
  screenTimeProd?: number; // in mins
  screenTimeScore?: number; // 0-100

  reflectionWentWell?: string;
  reflectionDidNotGoWell?: string;
  reflectionLearned?: string;
  reflectionImproveTomorrow?: string;

  biggestWin?: string;
  createdAt?: string;
}

export interface PetState {
  type: 'cat' | 'dog' | 'owl' | 'fox' | 'panda';
  name: string;
  level: number;
  xp: number;
  happiness: number; // 0-100
  lastInteracted?: string; // ISO
}

export interface TeamGroup {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  sharedGoal: string;
}

export interface DailyQuest {
  id: string;
  text: string;
  type: 'study' | 'water' | 'steps' | 'workout' | 'reading';
  targetValue: number;
  currentValue: number;
  completed: boolean;
  xpReward: number;
}
