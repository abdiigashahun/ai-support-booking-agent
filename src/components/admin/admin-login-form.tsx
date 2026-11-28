'use client';

import { ArrowLeft, Lock, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';

export function AdminLoginForm({ isConfigured }: { isConfigured: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        setError(data.message || 'Authentication failed.');
        setLoading(false);
        return;
      }

      router.refresh();
    } catch {
      setError('Network error while verifying password.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6 h-16">
          <Link href="/">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Chat</span>
            </Button>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary mb-2">
              <Lock className="h-5 w-5" />
            </div>
            <CardTitle className="text-lg">BrightSmile Admin Dashboard</CardTitle>
            <CardDescription>
              Enter the administrator password to view bookings, conversations,
              escalations, tickets, and agent tool-call logs.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {!isConfigured && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
                <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  <code>ADMIN_PASSWORD</code> is not configured in environment
                  variables yet.
                </span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password"
                  className="text-xs font-medium text-foreground"
                >
                  Admin Password
                </label>
                <Input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter ADMIN_PASSWORD"
                  autoComplete="current-password"
                  disabled={!isConfigured || loading}
                />
              </div>

              {error && (
                <p className="text-xs text-destructive font-medium">{error}</p>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={!isConfigured || !password.trim() || loading}
              >
                {loading ? 'Signing in...' : 'Sign In to Dashboard'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
