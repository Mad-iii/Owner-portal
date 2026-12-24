"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { button, ErrorNote, field, fieldLabel, ORDER_STATUSES, statusColor } from "@/components/ui";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("credentials", { email, password, redirect: false });
    if (result?.error) {
      setError("Invalid email or password");
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  }

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <div className="flex flex-col justify-between gap-10 bg-plum px-6 py-8 text-white md:w-1/2 md:p-14">
        <p className="font-display text-lg font-bold">Owner Portal</p>
        <div>
          <h1 className="max-w-md font-display text-3xl leading-tight font-bold tracking-tight md:text-5xl">
            Your store, from first order to delivery.
          </h1>
          <p className="mt-4 hidden max-w-sm text-plum-ink md:block">
            Track orders, keep stock up to date and see what your customers are saying.
          </p>
        </div>
        <div className="flex h-1.5 gap-0.5" aria-hidden="true">
          {ORDER_STATUSES.slice(0, 4).map(s => (
            <span key={s} className="flex-1 rounded-full" style={{ background: statusColor(s) }} />
          ))}
        </div>
      </div>

      <div className="flex flex-1 items-start justify-center bg-surface px-6 py-10 md:items-center">
        <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-5">
          <h2 className="font-display text-2xl font-bold">Sign in</h2>

          <div>
            <label htmlFor="email" className={fieldLabel}>Email address</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@mystore.com"
              required
              className={`${field} py-2.5`}
            />
          </div>

          <div>
            <label htmlFor="password" className={fieldLabel}>Password</label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className={`${field} py-2.5 pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 px-3 text-ink-3 hover:text-ink"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          {error && <ErrorNote>{error}</ErrorNote>}

          <button type="submit" disabled={loading} className={`${button.primary} py-2.5`}>
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
