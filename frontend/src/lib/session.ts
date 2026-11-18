"use client";

import { useEffect, useState } from "react";
import type { LoginResponse } from "./types";

export interface Session {
  access_token: string;
  user: LoginResponse["user"];
}

const SESSION_KEY = "novatech_session";
const SESSION_EVENT = "novatech:session";

export function getSession(): Session | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function saveSession(response: LoginResponse): void {
  window.localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      access_token: response.access_token,
      user: response.user,
    } satisfies Session),
  );
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function clearSession(): void {
  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSession(getSession());
      setReady(true);
    };

    sync();
    window.addEventListener(SESSION_EVENT, sync);
    window.addEventListener("storage", sync);

    return () => {
      window.removeEventListener(SESSION_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    session,
    ready,
    logout: clearSession,
  };
}
