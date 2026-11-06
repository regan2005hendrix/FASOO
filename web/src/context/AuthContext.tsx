"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { User, Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export type AuthModalView = "signin" | "signup" | "forgot" | "verify_notice";

export interface UserProfile {
  id: string;
  role: string;
  phone_number: string | null;
  full_name: string;
  email: string | null;
  avatar_url: string | null;
  is_gold_member: boolean;
  created_at?: string;
  updated_at?: string;
}

interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  phone: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalView: AuthModalView;
  openAuthModal: (view?: AuthModalView) => void;
  closeAuthModal: () => void;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (params: SignUpParams) => Promise<{ error: string | null; needsEmailVerification: boolean }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: { full_name?: string; phone_number?: string }) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
  getUserDisplayName: () => string;
  getUserInitials: () => string;
  getUserPhone: () => string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [supabase] = useState(() => createClient());
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState<AuthModalView>("signin");

  const fetchProfile = useCallback(
    async (currentUser: User) => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", currentUser.id)
          .maybeSingle();

        if (data && !error) {
          setProfile(data as UserProfile);
        } else {
          // If profile row does not exist yet, build from metadata
          const meta = currentUser.user_metadata;
          const fallback: UserProfile = {
            id: currentUser.id,
            role: "customer",
            phone_number: (meta?.phone as string) || currentUser.phone || null,
            full_name: (meta?.full_name as string) || "FASOO Foodie",
            email: currentUser.email || null,
            avatar_url: null,
            is_gold_member: true, // Defaulting gold membership for early users
          };

          // Attempt upsert
          await supabase.from("profiles").upsert(fallback);
          setProfile(fallback);
        }
      } catch {
        // ignore profile error
      }
    },
    [supabase]
  );

  useEffect(() => {
    let mounted = true;

    // Fetch initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        setSession(session);
        const currentUser = session?.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          fetchProfile(currentUser);
        }
        setIsLoading(false);
      }
    });

    // Subscribe to ongoing auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) {
        setSession(session);
        const currentUser = session?.user ?? null;
        setUser(currentUser);
        if (currentUser) {
          fetchProfile(currentUser);
        } else {
          setProfile(null);
        }
        setIsLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, fetchProfile]);

  const openAuthModal = useCallback((view: AuthModalView = "signin") => {
    setAuthModalView(view);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) {
          return { error: error.message };
        }

        if (data.session) {
          setSession(data.session);
          setUser(data.session.user);
          await fetchProfile(data.session.user);
          setIsAuthModalOpen(false);
        }

        return { error: null };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
        return { error: msg };
      }
    },
    [supabase, fetchProfile]
  );

  const signUp = useCallback(
    async ({
      email,
      password,
      fullName,
      phone,
    }: SignUpParams): Promise<{ error: string | null; needsEmailVerification: boolean }> => {
      try {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
            },
          },
        });

        if (error) {
          return { error: error.message, needsEmailVerification: false };
        }

        if (data.session) {
          setSession(data.session);
          setUser(data.session.user);
          await fetchProfile(data.session.user);
          setIsAuthModalOpen(false);
          return { error: null, needsEmailVerification: false };
        }

        return { error: null, needsEmailVerification: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "An unexpected signup error occurred.";
        return { error: msg, needsEmailVerification: false };
      }
    },
    [supabase, fetchProfile]
  );

  const resetPassword = useCallback(
    async (email: string): Promise<{ error: string | null }> => {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: typeof window !== "undefined" ? `${window.location.origin}/reset-password` : undefined,
        });

        if (error) {
          return { error: error.message };
        }

        return { error: null };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to send password reset email.";
        return { error: msg };
      }
    },
    [supabase]
  );

  const updateProfile = useCallback(
    async (updates: { full_name?: string; phone_number?: string }): Promise<{ error: string | null }> => {
      if (!user) return { error: "Please sign in to update your profile." };

      try {
        const { error: dbError } = await supabase
          .from("profiles")
          .update({
            full_name: updates.full_name,
            phone_number: updates.phone_number,
            updated_at: new Date().toISOString(),
          })
          .eq("id", user.id);

        if (dbError) {
          return { error: dbError.message };
        }

        // Also update auth user metadata
        await supabase.auth.updateUser({
          data: {
            full_name: updates.full_name,
            phone: updates.phone_number,
          },
        });

        setProfile((prev) => (prev ? { ...prev, ...updates } : null));
        return { error: null };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to update profile.";
        return { error: msg };
      }
    },
    [supabase, user]
  );

  const refreshProfile = useCallback(async () => {
    if (user) {
      await fetchProfile(user);
    }
  }, [user, fetchProfile]);

  const signOut = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setSession(null);
      setProfile(null);
    } catch {
      // ignore
    }
  }, [supabase]);

  const getUserDisplayName = useCallback((): string => {
    if (profile?.full_name && profile.full_name.trim()) {
      return profile.full_name.trim();
    }
    if (!user) return "Guest";
    const meta = user.user_metadata;
    if (meta?.full_name && typeof meta.full_name === "string" && meta.full_name.trim()) {
      return meta.full_name.trim();
    }
    if (user.email) {
      return user.email.split("@")[0];
    }
    return "FASOO Member";
  }, [user, profile]);

  const getUserInitials = useCallback((): string => {
    const name = getUserDisplayName();
    if (!name || name === "Guest") return "U";
    const parts = name.split(" ").filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }, [getUserDisplayName]);

  const getUserPhone = useCallback((): string => {
    if (profile?.phone_number) return profile.phone_number;
    if (!user) return "";
    return (user.user_metadata?.phone as string) || (user.phone as string) || "";
  }, [user, profile]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isLoading,
        isAuthModalOpen,
        authModalView,
        openAuthModal,
        closeAuthModal,
        signIn,
        signUp,
        resetPassword,
        signOut,
        updateProfile,
        refreshProfile,
        getUserDisplayName,
        getUserInitials,
        getUserPhone,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
