"use client";

import { Button } from "@/components/auth/ui/button";
import { GoogleIcon, MicrosoftIcon } from "@/components/auth/brand/social-icons";

export function SocialLogin() {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button
        type="button"
        variant="outline"
        className="h-11"
        onClick={() => {}}
      >
        <GoogleIcon className="h-[18px] w-[18px]" />
        Google
      </Button>
      <Button
        type="button"
        variant="outline"
        className="h-11"
        onClick={() => {}}
      >
        <MicrosoftIcon className="h-[18px] w-[18px]" />
        Microsoft
      </Button>
    </div>
  );
}
