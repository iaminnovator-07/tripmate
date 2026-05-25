import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { Logo } from "@/components/AppShell";

export default function Splash() {
  const navigate = useNavigate();
  const { user, loading } = useAuthStore();
  useEffect(() => {
    const t = setTimeout(() => {
      if (loading) return;
      navigate(user ? "/dashboard" : "/landing", { replace: true });
    }, 900);
    return () => clearTimeout(t);
  }, [user, loading, navigate]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 animate-in fade-in duration-700">
      <div className="animate-pulse">
        <Logo size={72} />
      </div>
      <h1 className="font-display text-3xl font-semibold tracking-tight">
        Trip<span className="gradient-text">Mate</span>
      </h1>
      <p className="text-xs uppercase tracking-[0.3em] text-[var(--muted-foreground)]">
        Made by Sygnix 
      </p>
    </div>
  );
}
