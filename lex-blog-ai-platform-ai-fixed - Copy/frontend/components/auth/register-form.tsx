"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  Check,
} from "lucide-react";
import { Input } from "@/components/auth/ui/input";
import { Button } from "@/components/auth/ui/button";
import { FormField } from "@/components/auth/form-field";
import { cn } from "@/lib/utils";

type Field = "firstName" | "lastName" | "email" | "password" | "confirm";
type Errors = Partial<Record<Field, string>>;

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function strength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return score; // 0..4
}

const strengthMeta = [
  { label: "Too short", color: "bg-destructive" },
  { label: "Weak", color: "bg-orange-400" },
  { label: "Fair", color: "bg-amber-400" },
  { label: "Good", color: "bg-lime-500" },
  { label: "Strong", color: "bg-emerald-500" },
];

export function RegisterForm() {
  const [showPw, setShowPw] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [values, setValues] = React.useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [errors, setErrors] = React.useState<Errors>({});

  function set(key: Field, v: string) {
    setValues((s) => ({ ...s, [key]: v }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate(): boolean {
    const next: Errors = {};
    if (!values.firstName.trim()) next.firstName = "Required.";
    if (!values.lastName.trim()) next.lastName = "Required.";
    if (!emailRe.test(values.email))
      next.email = "Enter a valid work email address.";
    if (strength(values.password) < 2)
      next.password = "Use 8+ characters with letters and numbers.";
    if (values.confirm !== values.password)
      next.confirm = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const response = await fetch("http://localhost:8000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: values.firstName,
          last_name: values.lastName,
          email: values.email,
          password: values.password,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrors({ email: data.detail || "Registration failed." });
      } else {
        // Auto login
        const loginResponse = await fetch("http://localhost:8000/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: values.email, password: values.password }),
        });
        const loginData = await loginResponse.json();
        if (loginResponse.ok) {
          localStorage.setItem("user", JSON.stringify(loginData.user));
          window.location.href = "/";
        } else {
          window.location.href = "/auth";
        }
      }
    } catch (err) {
      setErrors({ email: "Connection failed. Make sure the backend is running." });
    } finally {
      setSubmitting(false);
    }
  }

  const pwScore = strength(values.password);
  const confirmMatch =
    values.confirm.length > 0 && values.confirm === values.password;

  return (
    <motion.form
      key="register"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      onSubmit={onSubmit}
      className="space-y-4"
      noValidate
    >
      <div className="grid grid-cols-2 gap-3">
        <FormField
          label="First name"
          htmlFor="reg-first"
          error={errors.firstName}
        >
          <Input
            id="reg-first"
            autoComplete="given-name"
            placeholder="Ada"
            icon={<User className="h-[18px] w-[18px]" />}
            invalid={!!errors.firstName}
            value={values.firstName}
            onChange={(e) => set("firstName", e.target.value)}
          />
        </FormField>
        <FormField
          label="Last name"
          htmlFor="reg-last"
          error={errors.lastName}
        >
          <Input
            id="reg-last"
            autoComplete="family-name"
            placeholder="Lovelace"
            icon={<User className="h-[18px] w-[18px]" />}
            invalid={!!errors.lastName}
            value={values.lastName}
            onChange={(e) => set("lastName", e.target.value)}
          />
        </FormField>
      </div>

      <FormField label="Work email" htmlFor="reg-email" error={errors.email}>
        <Input
          id="reg-email"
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
        htmlFor="reg-password"
        error={errors.password}
      >
        <Input
          id="reg-password"
          type={showPw ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Create a strong password"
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
        {values.password.length > 0 && (
          <div className="space-y-1 pt-1">
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1 flex-1 rounded-full transition-colors",
                    i < pwScore ? strengthMeta[pwScore].color : "bg-border"
                  )}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              {strengthMeta[pwScore].label}
            </p>
          </div>
        )}
      </FormField>

      <FormField
        label="Confirm password"
        htmlFor="reg-confirm"
        error={errors.confirm}
      >
        <Input
          id="reg-confirm"
          type={showPw ? "text" : "password"}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          icon={<Lock className="h-[18px] w-[18px]" />}
          invalid={!!errors.confirm}
          value={values.confirm}
          onChange={(e) => set("confirm", e.target.value)}
          trailing={
            confirmMatch ? (
              <span className="grid h-8 w-8 place-items-center text-emerald-500">
                <Check className="h-[18px] w-[18px]" />
              </span>
            ) : undefined
          }
        />
      </FormField>

      <Button
        type="submit"
        size="lg"
        className="mt-1 w-full"
        disabled={submitting}
      >
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating account…
          </>
        ) : (
          <>
            Create Account
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        By creating an account you agree to our{" "}
        <span className="font-medium text-brand-600">Terms</span> and{" "}
        <span className="font-medium text-brand-600">Privacy Policy</span>.
      </p>
    </motion.form>
  );
}
