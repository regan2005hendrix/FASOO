"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { User, Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export type AuthModalView = "signin" | "signup" | "forgot" | "verify_notice" | "phone_otp";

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
  authPromptMessage: string | null;
  openAuthModal: (view?: AuthModalView, promptMessage?: string) => void;
  closeAuthModal: () => void;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signInWithPhoneOtp: (phone: string) => Promise<{ error: string | null; message?: string }>;
  verifyPhoneOtp: (phone: string, token: string) => Promise<{ error: string | null }>;
  signUp: (params: SignUpParams) => Promise<{ error: string | null; needsEmailVerification: boolean }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  updateProfile: (updates: { full_name?: string; phone_number?: string; avatar_url?: string }) => Promise<{ error: string | null }>;
  updateProfilePic: (avatarUrl: string) => Promise<{ error: string | null }>;
  refreshProfile: () => Promise<void>;
  getUserDisplayName: () => string;
  getUserInitials: () => string;
  getUserPhone: () => string;
  getUserAvatarUrl: () => string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Presentational consumers do not need session-loading or modal-form updates.
// Route guards and authentication forms continue to use the full useAuth context.
type AccountIdentity = Pick<AuthContextType,
  "user" | "openAuthModal" | "signOut" | "getUserDisplayName" | "getUserInitials" |
  "getUserPhone" | "getUserAvatarUrl" | "updateProfilePic">;
const AccountIdentityContext = createContext<AccountIdentity | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [supabase] = useState(() => createClient());
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalView, setAuthModalView] = useState<AuthModalView>("signin");
  const [authPromptMessage, setAuthPromptMessage] = useState<string | null>(null);

  const fetchProfile = useCallback(
    async (currentUser: User) => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", currentUser.id)
          .maybeSingle();

        const meta = currentUser.user_metadata;
        const avatarFromMeta = (meta?.avatar_url as string) || (meta?.picture as string) || null;

        // Auto-purge legacy oversized base64 data URLs from auth user_metadata to keep JWT and cookies tiny (<1KB)
        if (
          currentUser.user_metadata?.avatar_url?.startsWith("data:") ||
          currentUser.user_metadata?.picture?.startsWith("data:")
        ) {
          try {
            await supabase.auth.updateUser({
              data: { avatar_url: null, picture: null },
            });
          } catch {
            // ignore
          }
        }

        if (data && !error) {
          const loadedProfile = data as UserProfile;
          if (!loadedProfile.avatar_url && avatarFromMeta && !avatarFromMeta.startsWith("data:")) {
            loadedProfile.avatar_url = avatarFromMeta;
            await supabase.from("profiles").update({ avatar_url: avatarFromMeta }).eq("id", currentUser.id);
          }
          setProfile(loadedProfile);
        } else {
          // If profile row does not exist yet, build from metadata
          const fallback: UserProfile = {
            id: currentUser.id,
            role: "customer",
            phone_number: (meta?.phone as string) || currentUser.phone || null,
            full_name: (meta?.full_name as string) || (meta?.name as string) || "FASOO Foodie",
            email: currentUser.email || null,
            avatar_url: avatarFromMeta && !avatarFromMeta.startsWith("data:") ? avatarFromMeta : null,
            is_gold_member: false,
          };

          // Do not overwrite a profile created concurrently by the signup trigger.
          await supabase.from("profiles").upsert(fallback, { onConflict: "id", ignoreDuplicates: true });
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

    // Prune stale or duplicate cookies on startup to prevent header overflow (HTTP 494)
    if (typeof document !== "undefined") {
      try {
        const rawCookies = document.cookie.split(";");
        const verifiers = rawCookies
          .map((c) => c.trim().split("=")[0])
          .filter((name) => name.includes("code-verifier") || name.includes("auth-token-code-verifier"));
        if (verifiers.length > 1) {
          verifiers.slice(0, verifiers.length - 1).forEach((name) => {
            document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;`;
          });
        }
      } catch {}
    }

    // Check for auth error in URL params (e.g. from OAuth redirect)
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const errorDesc = params.get("error_description");
      const authErr = params.get("auth_error");
      const err = params.get("error");

      if (errorDesc || authErr || err) {
        const readable = errorDesc
          ? decodeURIComponent(errorDesc.replace(/\+/g, " "))
          : authErr === "oauth_failed"
          ? "Authentication failed during Google OAuth sign in."
          : (err || "Authentication failed.");
        setAuthPromptMessage(readable);
        setIsAuthModalOpen(true);
        // Clean URL query string without reloading
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
      }
    }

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

  const openAuthModal = useCallback((view: AuthModalView = "signin", promptMessage?: string) => {
    setAuthModalView(view);
    setAuthPromptMessage(promptMessage || null);
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setAuthPromptMessage(null);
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
          setAuthPromptMessage(null);
        }

        return { error: null };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
        return { error: msg };
      }
    },
    [supabase, fetchProfile]
  );

  const signInWithGoogle = useCallback(async (): Promise<{ error: string | null }> => {
    try {
      const redirectTo = typeof window !== "undefined"
        ? `${window.location.origin}/auth/callback`
        : undefined;

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });

      if (error) {
        return { error: error.message };
      }

      if (data?.url) {
        // Direct redirection: NEVER pre-fetch data.url with fetch(),
        // because the PKCE state parameter is single-use on Supabase's auth server.
        // Pre-fetching consumes the state and triggers 'flow_state_already_used'.
        window.location.href = data.url;
      }

      return { error: null };
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to initiate Google authentication.";
      return { error: msg };
    }
  }, [supabase]);

  const signInWithPhoneOtp = useCallback(
    async (phone: string): Promise<{ error: string | null; message?: string }> => {
      try {
        const cleanPhone = phone.trim().replace(/\s+/g, "");
        const formattedPhone = cleanPhone.startsWith("+") ? cleanPhone : `+91${cleanPhone}`;

        // Send official Supabase Phone OTP
        const { error } = await supabase.auth.signInWithOtp({
          phone: formattedPhone,
        });

        if (error) {
          const lower = error.message.toLowerCase();
          if (
            lower.includes("unsupported phone provider") ||
            lower.includes("phone_provider_disabled") ||
            lower.includes("provider is not enabled")
          ) {
            return {
              error:
                "Phone authentication is currently disabled in your Supabase project. In your Supabase Dashboard, go to Authentication > Providers > Phone and turn it ON. You can connect Twilio or add your number under 'Phone Numbers for Testing'.",
            };
          }
          if (
            lower.includes("trial accounts can only use predefined sms templates") ||
            lower.includes("572006") ||
            lower.includes("template name")
          ) {
            return {
              error:
                "SMS sign-in is temporarily unavailable. Please use email or Google sign-in.",
            };
          }
          return { error: error.message };
        }

        return {
          error: null,
          message: `6-digit verification code sent to ${formattedPhone}. Please enter it below.`,
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to request phone OTP.";
        return { error: msg };
      }
    },
    [supabase]
  );

  const verifyPhoneOtp = useCallback(
    async (phone: string, token: string): Promise<{ error: string | null }> => {
      try {
        const cleanPhone = phone.trim().replace(/\s+/g, "");
        const formattedPhone = cleanPhone.startsWith("+") ? cleanPhone : `+91${cleanPhone}`;

        // Live Supabase SMS OTP Verification
        const { data, error } = await supabase.auth.verifyOtp({
          phone: formattedPhone,
          token: token.trim(),
          type: "sms",
        });

        if (error) {
          return { error: error.message };
        }

        if (data.session) {
          setSession(data.session);
          setUser(data.session.user);
          await fetchProfile(data.session.user);
          setIsAuthModalOpen(false);
          setAuthPromptMessage(null);
        }

        return { error: null };
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to verify phone OTP.";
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
          if (error.message.toLowerCase().includes("database error")) {
            return {
              error: "Supabase database trigger requires migration. Please run 'supabase/migrations/20261106_fix_auth_trigger.sql' in your Supabase SQL editor to enable user registration.",
              needsEmailVerification: false,
            };
          }
          return { error: error.message, needsEmailVerification: false };
        }

        if (data.session) {
          setSession(data.session);
          setUser(data.session.user);
          await fetchProfile(data.session.user);
          setIsAuthModalOpen(false);
          setAuthPromptMessage(null);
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
    async (updates: { full_name?: string; phone_number?: string; avatar_url?: string }): Promise<{ error: string | null }> => {
      if (!user) return { error: "Please sign in to update your profile." };

      try {
        const payload: { full_name?: string; phone_number?: string; avatar_url?: string; updated_at: string } = {
          updated_at: new Date().toISOString(),
        };
        if (updates.full_name !== undefined) payload.full_name = updates.full_name;
        if (updates.phone_number !== undefined) payload.phone_number = updates.phone_number;
        if (updates.avatar_url !== undefined) payload.avatar_url = updates.avatar_url;

        const { error: dbError } = await supabase
          .from("profiles")
          .update(payload)
          .eq("id", user.id);

        if (dbError) {
          return { error: dbError.message };
        }

        // CRITICAL: Update auth user metadata ONLY with standard metadata, NEVER with raw data URLs!
        // Supabase encodes user_metadata directly into the JWT session cookie.
        // Storing a data: URL in user_metadata causes the Cookie header to exceed 16KB and triggers Vercel 494 REQUEST_HEADER_TOO_LARGE!
        const authMetaUpdate: { full_name?: string; phone?: string; avatar_url?: string | null } = {};
        if (updates.full_name !== undefined) authMetaUpdate.full_name = updates.full_name;
        if (updates.phone_number !== undefined) authMetaUpdate.phone = updates.phone_number;

        if (updates.avatar_url !== undefined) {
          if (updates.avatar_url && !updates.avatar_url.startsWith("data:") && updates.avatar_url.length < 500) {
            authMetaUpdate.avatar_url = updates.avatar_url;
          } else {
            authMetaUpdate.avatar_url = null;
          }
        }

        await supabase.auth.updateUser({
          data: authMetaUpdate,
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

  const updateProfilePic = useCallback(
    async (avatarUrl: string): Promise<{ error: string | null }> => {
      return updateProfile({ avatar_url: avatarUrl });
    },
    [updateProfile]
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
    if (meta?.name && typeof meta.name === "string" && meta.name.trim()) {
      return meta.name.trim();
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

  const getUserAvatarUrl = useCallback((): string | null => {
    if (profile?.avatar_url) return profile.avatar_url;
    if (!user) return null;
    const meta = user.user_metadata;
    const metaAvatar = (meta?.avatar_url as string) || (meta?.picture as string) || null;
    if (metaAvatar && !metaAvatar.startsWith("data:")) return metaAvatar;
    return null;
  }, [user, profile]);

  const accountIdentity = useMemo(() => ({
    user, openAuthModal, signOut, getUserDisplayName, getUserInitials,
    getUserPhone, getUserAvatarUrl, updateProfilePic,
  }), [user, openAuthModal, signOut, getUserDisplayName, getUserInitials,
    getUserPhone, getUserAvatarUrl, updateProfilePic]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isLoading,
        isAuthModalOpen,
        authModalView,
        authPromptMessage,
        openAuthModal,
        closeAuthModal,
        signIn,
        signInWithGoogle,
        signInWithPhoneOtp,
        verifyPhoneOtp,
        signUp,
        resetPassword,
        signOut,
        updateProfile,
        updateProfilePic,
        refreshProfile,
        getUserDisplayName,
        getUserInitials,
        getUserPhone,
        getUserAvatarUrl,
      }}
    >
      <AccountIdentityContext.Provider value={accountIdentity}>
        {children}
      </AccountIdentityContext.Provider>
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

export function useAccountIdentity(): AccountIdentity {
  const context = useContext(AccountIdentityContext);
  if (!context) throw new Error("useAccountIdentity must be used within an AuthProvider");
  return context;
}
