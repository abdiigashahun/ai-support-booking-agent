'use client';

import {
  Clock,
  LayoutDashboard,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { ChatWidget } from '@/components/chat/chat-widget';
import { ThemeToggle } from '@/components/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const QUICK_TEST_PROMPTS = [
  'Do you accept Delta Dental PPO?',
  'Check open slots for next Monday',
  'Book a cleaning with my name Alex Rivera and email alex@example.com',
  'I chipped a tooth and need urgent help today!',
];

export default function HomePage() {
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 border-b border-border bg-card/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 h-16">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight">
                  BrightSmile Dental
                </span>
                <Badge variant="default" className="hidden sm:inline-flex">
                  Demo Mode
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground hidden sm:block">
                AI Support &amp; Appointment Booking Agent
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link href="/admin">
              <Button variant="outline" size="sm">
                <LayoutDashboard className="h-4 w-4" />
                <span>Admin Dashboard</span>
              </Button>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Clinic Sidebar */}
          <aside className="lg:col-span-4 space-y-4 order-2 lg:order-1">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Clinic Quick Facts
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <div className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">
                      420 Maple Avenue, Suite 210
                    </p>
                    <p>Austin, TX 78701 · Validated parking</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">Clinic Hours</p>
                    <p>Mon–Fri 8:00 AM – 6:00 PM · Sat 9:00 AM – 3:00 PM</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-foreground">(512) 555-0148</p>
                    <p>Same-day emergency slots reserved daily</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Try Agent Capabilities</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {QUICK_TEST_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setQueuedPrompt(prompt)}
                    className="w-full rounded-lg border border-border bg-background/70 px-3 py-2 text-left text-xs text-foreground hover:border-primary/50 hover:bg-accent/30 transition-colors cursor-pointer"
                  >
                    &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  Agent Guardrails
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-1.5">
                <p>• Grounded in Postgres FTS clinic documents</p>
                <p>• Atomic slot locking prevents double-booking</p>
                <p>• Multi-step tool loop capped at 6 steps</p>
                <p>• Prompt-injection data boundary + 20 msg/day rate limit</p>
              </CardContent>
            </Card>
          </aside>

          {/* Streaming Chat Area */}
          <section className="lg:col-span-8 order-1 lg:order-2">
            <ChatWidget
              externalPrompt={queuedPrompt}
              onExternalPromptConsumed={() => setQueuedPrompt(null)}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
