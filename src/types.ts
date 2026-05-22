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
}

export interface StudySession {
  id: string;
  userId: string;
  subject: string;
  topic: string;
  duration: number; // in seconds
  type: 'pomodoro' | 'stopwatch';
  createdAt: string; // ISO string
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
