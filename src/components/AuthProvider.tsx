import { useEffect, type ReactNode } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, firebaseConfigured } from "../lib/firebase";
import { useAuthStore } from "../store/auth";
import type { AppUser } from "../lib/types";

export function AuthProvider({ children }: { children: ReactNode }) {
  const setUser = useAuthStore((s) => s.setUser);
  const setLoading = useAuthStore((s) => s.setLoading);

  useEffect(() => {
    if (!firebaseConfigured) {
      setLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }
      try {
        const ref = doc(db, "users", fbUser.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setUser({ uid: fbUser.uid, ...(snap.data() as Omit<AppUser, "uid">) });
        } else {
          // Backfill — should not normally happen after signup, but be safe.
          const u: AppUser = {
            uid: fbUser.uid,
            fullName: fbUser.displayName ?? fbUser.email?.split("@")[0] ?? "User",
            email: fbUser.email ?? "",
            photoURL: fbUser.photoURL ?? undefined,
          };
          await setDoc(ref, { ...u, createdAt: serverTimestamp() });
          setUser(u);
        }
      } catch (e) {
        console.error("Failed loading user doc:", e);
        setUser({
          uid: fbUser.uid,
          fullName: fbUser.displayName ?? "User",
          email: fbUser.email ?? "",
        });
      } finally {
        setLoading(false);
      }
    });
    return () => unsub();
  }, [setUser, setLoading]);

  return <>{children}</>;
}
