import type React from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  type CloudConfig,
  type DataService,
  getSavedCloudConfig,
  saveCloudConfig,
} from "../services/dataService";
import { createLocalDataService } from "../services/localService";
import { createSupabaseDataService } from "../services/supabaseService";
import type { UserProfile } from "../types/rpg";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  service: DataService;
  cloudConfig: CloudConfig | null;
  signIn: (nickname: string, password: string) => Promise<void>;
  signUp: (nickname: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateCloudConfig: (config: CloudConfig | null) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [cloudConfig, setCloudConfig] = useState<CloudConfig | null>(() => getSavedCloudConfig());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const service = useMemo<DataService>(() => {
    if (cloudConfig) {
      return createSupabaseDataService(cloudConfig);
    }
    return createLocalDataService();
  }, [cloudConfig]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    service
      .getCurrentUser()
      .then((profile) => {
        if (active) setUser(profile);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubAuth = service.onAuthStateChange?.((signedOut) => {
      if (active && signedOut) setUser(null);
    });

    return () => {
      active = false;
      unsubAuth?.();
      service.dispose?.();
    };
  }, [service]);

  const signIn = useCallback(
    async (nickname: string, password: string) => {
      const profile = await service.signIn(nickname, password);
      setUser(profile);
    },
    [service],
  );

  const signUp = useCallback(
    async (nickname: string, password: string) => {
      const profile = await service.signUp(nickname, password);
      setUser(profile);
    },
    [service],
  );

  const signOut = useCallback(async () => {
    await service.signOut();
    setUser(null);
  }, [service]);

  const updateCloudConfig = useCallback(
    async (config: CloudConfig | null) => {
      try {
        await service.signOut();
      } catch {
        // ignore
      }
      saveCloudConfig(config);
      setUser(null);
      setCloudConfig(config);
    },
    [service],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        service,
        cloudConfig,
        signIn,
        signUp,
        signOut,
        updateCloudConfig,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
