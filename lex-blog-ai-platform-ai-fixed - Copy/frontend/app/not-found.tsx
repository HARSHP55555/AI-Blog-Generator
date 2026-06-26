'use client';

import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
// TEMP DEVELOPMENT AUTH — swap for the backend session check when ready.
import { isAuthenticated } from '@/lib/temp-auth';

// Graceful catch-all for unknown URLs (e.g. /teams, /admin, /settings/admin).
// Instead of exposing a generic browser 404, silently redirect: authenticated
// users land on the dashboard ("/"), everyone else on the login page ("/auth").
// This keeps direct-URL access consistent with the in-app route guards — no
// blank screen, no error, no flash of restricted content.
export default function NotFound() {
  useEffect(() => {
    window.location.replace(isAuthenticated() ? '/' : '/auth');
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
      <Loader2 className="h-6 w-6 animate-spin" />
    </div>
  );
}
