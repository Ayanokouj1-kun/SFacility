import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Eye, EyeOff, Lock, User } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useFacilityCare } from "@/context/facilitycare-store";
import { toast } from "sonner";

export function LoginPage() {
  const { state, theme, loginAsUser } = useFacilityCare();
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.classList.remove("dark");
    return () => {
      document.documentElement.classList.toggle("dark", theme === "dark");
    };
  }, [theme]);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleTogglePassword = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowPassword((prev) => !prev);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = username.trim().toLowerCase();
    if (!normalized) {
      toast.error("Username is required");
      return;
    }
    if (!password.trim()) {
      toast.error("Password is required");
      return;
    }

    setIsLoading(true);

    const match = state.users.find((u) => {
      if (!u.active) return false;
      const emailPrefix = u.email.split("@")[0]?.toLowerCase() ?? "";
      const usernameMatch =
        u.username?.trim().toLowerCase() === normalized ||
        emailPrefix === normalized ||
        u.email.trim().toLowerCase() === normalized ||
        u.name.trim().toLowerCase() === normalized;
      if (!usernameMatch) return false;
      if (u.password && u.password !== password) return false;
      return true;
    });

    if (!match) {
      setIsLoading(false);
      toast.error("Invalid credentials or account inactive");
      return;
    }

    setTimeout(() => {
      loginAsUser(match.id);
      setIsLoading(false);
      navigate({ to: "/" });
    }, 200);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
      <div className="pointer-events-none fixed inset-0 bg-[linear-gradient(to_right,var(--color-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-border)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30" />

      <div className="relative z-10 w-full max-w-[420px]">
        <div className="mb-2 flex flex-col items-center justify-center text-center">
          <Link to="/" className="inline-block transition-transform hover:scale-[1.02]">
            <img
              src="/header.png"
              alt="SmartFacility"
              className="h-32 sm:h-36 w-auto max-w-[300px] sm:max-w-[300px] object-contain drop-shadow-sm"
            />
          </Link>
        </div>

        <Card className="rounded-lg border-border bg-card p-6 shadow-xs">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sys-username" className="text-xs font-medium text-foreground">
                Username
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="sys-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="h-9 pl-9 text-xs"
                  autoComplete="username"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="sys-password" className="text-xs font-medium text-foreground">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={handleTogglePassword}
                  className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="sys-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-9 pl-9 pr-9 text-xs"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={handleTogglePassword}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="mt-2 h-9 w-full gap-2 text-xs font-medium"
            >
              {isLoading ? "Signing In..." : "Sign In"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </form>
        </Card>

        <footer className="mt-5 text-center text-[11px] text-muted-foreground">
          <span className="inline-flex items-center justify-center gap-1.5">
            <img src="/favico.png" alt="" className="h-3.5 w-3.5 object-contain" />
            <span>
              SmartFacility · {state.settings.schoolName} ({state.settings.campus})
            </span>
          </span>
        </footer>
      </div>
    </div>
  );
}
