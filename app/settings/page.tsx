"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowser } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import type { Tracking } from "@/types";
import { calcAccountStats, type AccountStats } from "@/lib/accountStats";
import AccountStatsPanel from "@/components/AccountStatsPanel";

export default function SettingsPage() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [personalStats, setPersonalStats] = useState<AccountStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    setStatsLoading(true);
    fetch(`/api/trackings?user_id=${user.id}&include_archived=true`)
      .then((response) => {
        if (!response.ok) throw new Error("stats");
        return response.json();
      })
      .then((data) => {
        const all: Tracking[] = data.trackings || [];
        setPersonalStats(calcAccountStats(all));
      })
      .catch(() => setPersonalStats(null))
      .finally(() => setStatsLoading(false));
  }, [user?.id]);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (newPassword !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp");
      return;
    }
    if (newPassword.length < 6) {
      setError("Mật khẩu mới phải ít nhất 6 ký tự");
      return;
    }
    setLoading(true);
    const sb = getSupabaseBrowser();
    try {
      const { error: signInError } = await sb.auth.signInWithPassword({
        email: user?.email || "",
        password: currentPassword,
      });
      if (signInError) throw new Error("Mật khẩu hiện tại không đúng");
      const { error: updateError } = await sb.auth.updateUser({ password: newPassword });
      if (updateError) throw updateError;
      setSuccess("Đổi mật khẩu thành công.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.push("/login");
  }

  const inputStyle = {
    background: "var(--color-bg)",
    border: "1px solid var(--color-border)",
    color: "var(--color-primary)",
  };
  const cardStyle = {
    background: "var(--color-surface)",
    border: "1px solid var(--color-border)",
    boxShadow: "var(--shadow-card)",
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--color-bg)" }}>
      <header className="sticky top-0 z-30 glass" style={{ borderBottom: "1px solid var(--color-border)" }}>
        <div style={{ background: "linear-gradient(90deg, var(--color-shopee), #FF6633)", height: "3px" }} />
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <button
            onClick={() => router.push("/")}
            className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors hover:opacity-70"
            style={{ color: "var(--color-muted)", background: "var(--color-border)" }}
            aria-label="Quay lại"
          >
            ←
          </button>
          <h1 className="text-base font-bold" style={{ color: "var(--color-primary)" }}>Cài đặt tài khoản</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <div className="rounded-2xl p-5" style={cardStyle}>
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold text-white"
              style={{ background: "var(--color-accent-blue)" }}
            >
              {user?.email?.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="text-sm font-semibold" style={{ color: "var(--color-primary)" }}>{user?.email}</div>
              <div className="text-xs mt-0.5" style={{ color: "var(--color-muted)" }}>
                Tham gia {user?.created_at ? new Date(user.created_at).toLocaleDateString("vi-VN") : ""}
              </div>
            </div>
          </div>
        </div>

        <AccountStatsPanel stats={personalStats} loading={statsLoading} />

        <div className="rounded-2xl overflow-hidden" style={cardStyle}>
          <div className="px-5 py-4" style={{ borderBottom: "1px solid var(--color-border)" }}>
            <h2 className="text-sm font-semibold" style={{ color: "var(--color-primary)" }}>Đổi mật khẩu</h2>
          </div>
          <form onSubmit={handleChangePassword} className="p-5 space-y-4">
            {[
              { label: "Mật khẩu hiện tại", val: currentPassword, set: setCurrentPassword },
              { label: "Mật khẩu mới", val: newPassword, set: setNewPassword },
              { label: "Xác nhận mật khẩu mới", val: confirmPassword, set: setConfirmPassword },
            ].map(({ label, val, set }) => (
              <div key={label}>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--color-muted)" }}>{label}</label>
                <input
                  type="password"
                  value={val}
                  onChange={(e) => set(e.target.value)}
                  required
                  minLength={label.includes("mới") ? 6 : undefined}
                  className="w-full rounded-xl px-4 py-2.5 text-sm focus:outline-none transition-colors"
                  style={inputStyle}
                />
              </div>
            ))}
            {error && (
              <div
                className="rounded-xl px-4 py-3 text-sm"
                style={{ background: "rgba(220,38,38,0.06)", border: "1px solid rgba(220,38,38,0.25)", color: "var(--color-accent-red)" }}
              >
                {error}
              </div>
            )}
            {success && (
              <div
                className="rounded-xl px-4 py-3 text-sm"
                style={{ background: "rgba(22,163,74,0.06)", border: "1px solid rgba(22,163,74,0.25)", color: "var(--color-accent-green)" }}
              >
                {success}
              </div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl font-semibold text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50 hover:opacity-90"
              style={{ background: "var(--color-accent-blue)", color: "#fff" }}
            >
              {loading
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : "Lưu mật khẩu mới"}
            </button>
          </form>
        </div>

        <div className="rounded-2xl overflow-hidden" style={cardStyle}>
          <div className="px-5 py-4" style={{ borderBottom: "1px solid var(--color-border)" }}>
            <h2 className="text-sm font-semibold" style={{ color: "var(--color-primary)" }}>Vùng nguy hiểm</h2>
          </div>
          <div className="p-5">
            <button
              onClick={handleSignOut}
              className="w-full py-2.5 rounded-xl font-semibold text-sm transition-all hover:opacity-80"
              style={{ background: "rgba(220,38,38,0.06)", border: "1px solid rgba(220,38,38,0.2)", color: "var(--color-accent-red)" }}
            >
              Đăng xuất khỏi tài khoản
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
