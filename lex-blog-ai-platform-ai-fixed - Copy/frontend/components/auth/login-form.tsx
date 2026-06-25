"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2 } from "lucide-react";
import { Input } from "@/components/auth/ui/input";
import { Button } from "@/components/auth/ui/button";
import { FormField } from "@/components/auth/form-field";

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
    if (!validate()) return;
    setSubmitting(true);
    try {
      const response = await fetch("http://localhost:8000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: values.email, password: values.password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrors({ email: data.detail || "Invalid email or password." });
      } else {
        localStorage.setItem("user", JSON.stringify(data.user));
        window.location.href = "/";
      }
    } catch (err) {
      setErrors({ email: "Connection failed. Make sure the backend is running." });
    } finally {
      setSubmitting(false);
    }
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
          Forgot password?
        </button>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Signing in…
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
