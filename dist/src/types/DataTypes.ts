import { User } from 'firebase/auth';

export interface UserProgress {
    xp: number;
    level: number;
    streak: number;
    lastActiveDate: string;
    language: string;
    createdAt: number;
}

export interface IdentityProfile {
    virtuesTargeted: string[];
    weaknesses: string[];
    growthStage: string;
    preferredTone: string;
    currentSelfConcept: string;
    idealSelfConcept: string;
    updatedAt: number;
}

export interface UserMetrics {
    consistencyScore: number;
    disciplineIndex: number;
    eloquenceScore: number;
    socialCourageLevel: number;
    composureScore: number;
    updatedAt: number;
}

export interface AIMemory {
    patternsDetected: string[];
    pastInterventions: string[];
    leveragePoints: string[];
    longTermNotes: string[];
    updatedAt: number;
}

export type ModuleId = 'writing' | 'reading' | 'mentor' | 'cadence' | 'eloquence' | 'social';

export interface ModuleProgress {
    moduleId: ModuleId;
    completedCount: number;
    totalXP: number;
    masteryPercent: number;
    lastCompletedAt?: number;
    /** Scores of the last 10 reps, oldest first. */
    recentScores?: number[];
    /** Ids of the lessons passed at least once. They open the next levels. */
    passed?: string[];
    weaknessTags: string[];
    updatedAt: number;
}

export interface DailyDirective {
    date: string; // YYYY-MM-DD
    title: string;
    directive: string;
    recommendedModuleId?: ModuleId;
    recommendedRoute?: string;
    createdAt: number;
}

export interface QuizQuestion {
    questionId: number;
    type: 'multiple_choice' | 'true_false';
    text: string;
    options?: string[];
    correctAnswer: number | boolean;
    insightExplanation: string;
}

export interface ChatTurn {
    role: 'user' | 'saku';
    text: string;
    timestamp: number;
}

export interface ChatTranscript {
    scenarioId: string;
    timestamp: number;
    language: string;
    turns: ChatTurn[];
}

export interface AppUser {
    auth: User;
    progress: UserProgress;
}

export interface UserDocument {
    // Existing progress fields may live directly on users/{uid}
    xp?: number;
    level?: number;
    streak?: number;
    lastActiveDate?: string;
    language?: string;
    createdAt?: number;

    // New growth system fields (optional until migrated)
    identityProfile?: IdentityProfile;
    metrics?: UserMetrics;
    aiMemory?: AIMemory;
}
