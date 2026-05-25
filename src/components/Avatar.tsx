import { initials } from "../lib/utils";

export function Avatar({ name, src, size = 36 }: { name?: string; src?: string; size?: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] font-semibold text-[var(--primary-foreground)] shadow"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {src ? (
        <img src={src} alt={name ?? ""} className="h-full w-full rounded-full object-cover" />
      ) : (
        <span>{initials(name)}</span>
      )}
    </div>
  );
}
