"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AuthToggle, type AuthMode } from "@/components/auth/auth-toggle";
import { LoginForm } from "@/components/auth/login-form";
import { RegisterForm } from "@/components/auth/register-form";
import { SocialLogin } from "@/components/auth/social-login";

export function AuthForm() {
  const [mode, setMode] = React.useState<AuthMode>("login");
  const isLogin = mode === "login";

  return (
    <div className="w-full">
      <AuthToggle mode={mode} onChange={setMode} />

      <div className="mt-7">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${mode}-head`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {isLogin ? "Welcome back" : "Create your account"}
            </h1>
            <p className="mt-1.5 text-[0.92rem] text-muted-foreground">
              {isLogin
                ? "Sign in to continue creating high-ranking blogs."
                : "Start generating SEO-optimized blogs and publish faster with AI."}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-6">
        <AnimatePresence mode="wait" initial={false}>
          {isLogin ? <LoginForm key="login" /> : <RegisterForm key="register" />}
        </AnimatePresence>
      </div>

      <div className="my-6 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          or continue with
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <SocialLogin />

      <p className="mt-7 text-center text-sm text-muted-foreground">
        {isLogin ? "Don't have an account? " : "Already have an account? "}
        <button
          type="button"
          onClick={() => setMode(isLogin ? "signup" : "login")}
          className="font-semibold text-brand-600 transition-colors hover:text-brand-700"
        >
          {isLogin ? "Create Account" : "Login"}
        </button>
      </p>
    </div>
  );
}
