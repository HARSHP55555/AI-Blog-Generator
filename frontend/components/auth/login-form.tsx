"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/auth/ui/input";
import { Button } from "@/components/auth/ui/button";
import { FormField } from "@/components/auth/form-field";
// TEMP DEVELOPMENT AUTH — remove this import when the backend Login API is ready.


type Errors = Partial<Record<"email" | "password", string>>;

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm() {
  const [showPw, setShowPw] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [values, setValues] = React.useState({ email: "", password: "" });
  const [errors, setErrors] = React.useState<Errors>({});

  function set<K extends keyof typeof values>(key: K, v: string) {
    setValues((s) => ({ ...s, [key]: v }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate(): boolean {
    const next: Errors = {};
    if (!emailRe.test(values.email)) next.email = "Enter a valid email address.";
    if (values.password.length < 8)
      next.password = "Password must be at least 8 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    if (!validate()) return;
    setSubmitting(true);

    // TEMP DEVELOPMENT AUTH
    // Replace with backend authentication when the Login API is available.
    // The original fetch("/api/auth/login") flow has been swapped for a
    // hardcoded Super Admin check in @/lib/temp-auth. To restore the real
    // flow: delete this block and re-instate the fetch call.
    try {
      const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
      const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: values.email, password: values.password }),
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const message = errorData.detail || "Invalid email or password.";
        setErrors({ email: message });
        toast.error(message);
      } else {
        const data = await res.json();
        // Save security credentials and session profile
        localStorage.setItem("auth_token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("auth_user", JSON.stringify({
          authenticated: true,
          role: data.user.role,
          email: data.user.email
        }));
        
        toast.success("Signed in successfully.");
        // Redirect to main page
        window.location.href = "/";
      }
    } catch (err) {
      console.error("Login failure", err);
      toast.error("Failed to connect to authentication server.");
    } finally {
      setSubmitting(false);
    }
    // END TEMP DEVELOPMENT AUTH
  }

  return (
    <motion.form
      key="login"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      onSubmit={onSubmit}
      className="space-y-4"
      noValidate
    >
      <FormField label="Email" htmlFor="login-email" error={errors.email}>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          icon={<Mail className="h-[18px] w-[18px]" />}
          invalid={!!errors.email}
          value={values.email}
          onChange={(e) => set("email", e.target.value)}
        />
      </FormField>

      <FormField
        label="Password"
        htmlFor="login-password"
        error={errors.password}
      >
        <Input
          id="login-password"
          type={showPw ? "text" : "password"}
          autoComplete="current-password"
          placeholder="Enter your password"
          icon={<Lock className="h-[18px] w-[18px]" />}
          invalid={!!errors.password}
          value={values.password}
          onChange={(e) => set("password", e.target.value)}
          trailing={
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? "Hide password" : "Show password"}
              className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              {showPw ? (
                <EyeOff className="h-[18px] w-[18px]" />
              ) : (
                <Eye className="h-[18px] w-[18px]" />
              )}
            </button>
          }
        />
      </FormField>

      <div className="flex items-center justify-between pt-0.5">
        <label className="flex cursor-pointer select-none items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-input text-brand-600 accent-brand-600 focus:ring-brand-500"
          />
          Remember me
        </label>
        <button
          type="button"
          className="text-sm font-semibold text-brand-600 transition-colors hover:text-brand-700"
        >
          Forgot Your Password?
        </button>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Signing In...
          </>
        ) : (
          <>
            Login
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
    </motion.form>
  );
}
