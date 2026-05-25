import { Link, NavLink, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth, firebaseConfigured } from "../lib/firebase";
import { useAuthStore } from "../store/auth";
import { Avatar } from "./Avatar";
import { LogOut, LayoutDashboard, Plus } from "lucide-react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (!firebaseConfigured) return;
    await signOut(auth);
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-white/5 backdrop-blur-xl bg-[oklch(0.13_0.02_265/0.6)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/dashboard" className="flex items-center gap-2.5">
            <Logo />
            <span className="font-display text-lg font-semibold tracking-tight">Sygnix</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            <NavItem to="/dashboard" icon={<LayoutDashboard size={16} />} label="Dashboard" />
            <NavItem to="/trips/new" icon={<Plus size={16} />} label="New trip" />
          </nav>
          <div className="flex items-center gap-3">
            {user && (
              <div className="flex items-center gap-2">
                <Avatar name={user.fullName} src={user.photoURL} size={32} />
                <div className="hidden text-right sm:block">
                  <div className="text-sm font-medium leading-tight">{user.fullName}</div>
                  <div className="text-xs text-[var(--muted-foreground)] leading-tight">
                    {user.email}
                  </div>
                </div>
              </div>
            )}
            <button onClick={handleLogout} className="btn-ghost !px-2.5 !py-2" title="Log out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 md:py-10">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 py-10 text-center text-xs text-[var(--muted-foreground)]">
        <p className="font-display tracking-wide">Sygnix</p>
        <p>Made by Sygnix </p>
      </footer>
    </div>
  );
}

function NavItem({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
          isActive
            ? "bg-white/10 text-white"
            : "text-[var(--muted-foreground)] hover:bg-white/5 hover:text-white"
        }`
      }
    >
      {icon}
      {label}
    </NavLink>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] shadow-lg"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 24 24"
        width={size * 0.6}
        height={size * 0.6}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[var(--primary-foreground)]"
      >
        <path d="M3 12c4 0 5-7 9-7s5 7 9 7" />
        <path d="M3 18c4 0 5-3 9-3s5 3 9 3" />
      </svg>
    </div>
  );
}
