import React, { createContext, useState, useContext, ReactNode, useEffect } from "react";
import { auth, db } from "../services/FirebaseConfig";

import {
    onAuthStateChanged,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
} from "firebase/auth";

import { doc, onSnapshot, setDoc } from "firebase/firestore";

import { AppUser, UserProgress } from "../types/DataTypes";

// -------------------------------
// Types
// -------------------------------

interface UserStoreType {
    user: AppUser | null;
    loading: boolean;
    setUser: (u: AppUser | null) => void;

    register: (email: string, password: string) => Promise<void>;
    login: (email: string, password: string) => Promise<void>;
    logout: () => Promise<void>;
}

// -------------------------------
// Context
// -------------------------------

const UserContext = createContext<UserStoreType | null>(null);

// -------------------------------
// Hook
// -------------------------------

export function useUserStore() {
    const context = useContext(UserContext);
    if (!context) {
        throw new Error("useUserStore must be used inside UserProvider");
    }
    return context;
}

const newProgress = (): UserProgress => ({
    xp: 0,
    level: 1,
    streak: 0,
    lastActiveDate: new Date().toISOString(),
    language: "English",
    createdAt: Date.now(),
});

/** What went wrong, in words for the sign-in screens. */
export function signInError(e: unknown): string {
    switch ((e as { code?: string } | null)?.code) {
        case "auth/invalid-email":
            return "That email address doesn't look right.";
        case "auth/invalid-credential":
        case "auth/user-not-found":
        case "auth/wrong-password":
            return "Email or password is wrong.";
        case "auth/email-already-in-use":
            return "There is already an account with this email. Log in instead.";
        case "auth/weak-password":
            return "Use at least 6 characters for the password.";
        case "auth/too-many-requests":
            return "Too many attempts. Wait a few minutes and try again.";
        case "auth/network-request-failed":
            return "No connection. Check your internet and try again.";
        default:
            return "That didn't work. Try again in a moment.";
    }
}

// -------------------------------
// Provider
// -------------------------------

export function UserProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AppUser | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        let stopWatching = () => {};
        const unsub = onAuthStateChanged(auth, (firebaseUser) => {
            stopWatching();
            if (!firebaseUser) {
                setUser(null);
                setLoading(false);
                return;
            }

            const show = (progress: UserProgress) => {
                setUser({ auth: firebaseUser, progress });
                setLoading(false);
            };
            const ref = doc(db, "users", firebaseUser.uid);
            // Watched, so XP and streak are up to date on every screen as soon as a rep is recorded.
            stopWatching = onSnapshot(
                ref,
                (snap) => {
                    const data = snap.data() as Partial<UserProgress> | undefined;
                    show({ ...newProgress(), ...data });
                    // Only the server can say that the account is new. Offline, an empty cache looks the same.
                    if (!snap.metadata.fromCache && typeof data?.createdAt !== "number") {
                        setDoc(ref, { ...newProgress(), ...data }, { merge: true }).catch((e) => console.warn("[User] setup failed", e));
                    }
                },
                (e) => {
                    console.warn("[User] progress unavailable", e);
                    show(newProgress());
                }
            );
        });

        return () => {
            stopWatching();
            unsub();
        };
    }, []);

    async function register(email: string, password: string) {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
    }

    async function login(email: string, password: string) {
        await signInWithEmailAndPassword(auth, email.trim(), password);
    }

    async function logout() {
        await signOut(auth);
        setUser(null);
    }

    return (
        <UserContext.Provider value={{
             user, setUser, loading, register, login, logout 
        }}>
            {children}
        </UserContext.Provider>
    );
}
