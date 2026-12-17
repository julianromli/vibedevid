/**
 * Client-side analytics utilities for unique visitor tracking
 * Handles session management for view tracking
 */

interface ViewSession {
  createdAt: string;
  id: string;
  lastActivity: string;
}

/**
 * Generate a unique session ID for visitor tracking
 */
function generateSessionId(): string {
  // Use crypto.randomUUID if available, fallback to manual generation
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  // Fallback: Generate UUID v4 manually
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/gu, (c) => {
    // biome-ignore lint/suspicious/noBitwiseOperators: UUID v4 nibble math, truncate to an integer
    const r = (Math.random() * 16) | 0;
    // biome-ignore lint/suspicious/noBitwiseOperators: UUID v4 variant bits (10xx)
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Get or create a session ID for the current visitor
 * Sessions expire after 30 minutes of inactivity
 */
function getOrCreateSession(): ViewSession {
  const SESSION_KEY = "vibedev_session";
  const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes in milliseconds

  try {
    const stored = localStorage.getItem(SESSION_KEY);
    if (stored) {
      const session: ViewSession = JSON.parse(stored);
      const now = new Date();
      const lastActivity = new Date(session.lastActivity);

      // Check if session is still valid (within timeout)
      if (now.getTime() - lastActivity.getTime() < SESSION_TIMEOUT) {
        // Update last activity and return existing session
        session.lastActivity = now.toISOString();
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        return session;
      }
    }
  } catch (error) {
    console.warn("Failed to parse stored session:", error);
  }

  // Create new session
  const newSession: ViewSession = {
    id: generateSessionId(),
    createdAt: new Date().toISOString(),
    lastActivity: new Date().toISOString(),
  };

  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(newSession));
  } catch (error) {
    console.warn("Failed to store session:", error);
  }

  return newSession;
}

/**
 * Get current session ID for server-side tracking
 */
export function getCurrentSessionId(): string {
  const session = getOrCreateSession();
  return session.id;
}
