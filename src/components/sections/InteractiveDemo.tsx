"use client";

import React, { useState } from "react";
import {
  Sparkles,
  Power,
  RefreshCw,
  CheckCircle,
  Clock,
  ArrowRight,
  Mail,
  MessageCircle,
  MessageSquare,
  Briefcase,
  Calendar,
  Link2,
} from "lucide-react";

interface DemoApp {
  id: string;
  name: string;
  icon: React.ReactNode;
  isConnected: boolean;
  sampleData: {
    label: string;
    rawText: string;
    summary: string;
    reminders: string[];
  };
}

export default function InteractiveDemo() {
  const [apps, setApps] = useState<DemoApp[]>([
    {
      id: "gmail",
      name: "Gmail",
      icon: <Mail className="h-5 w-5" />,
      isConnected: true,
      sampleData: {
        label: "Inbox: Client Project Scopes",
        rawText:
          "From: Sarah Miller <sarah@millermedia.com>\nSubject: Project specifications for redesign\nHey! Just wanted to follow up on the website redesign spec. We need the final feedback on the figma wireframes by Friday 3 PM so we can start coding.",
        summary:
          "Sarah Miller is requesting design feedback for the website redesign project.",
        reminders: [
          "Submit final feedback on Figma wireframes (Deadline: Friday 3:00 PM)",
        ],
      },
    },
    {
      id: "whatsapp",
      name: "WhatsApp",
      icon: <MessageCircle className="h-5 w-5" />,
      isConnected: false,
      sampleData: {
        label: "Group Chat: Dev & Launch Sprint",
        rawText:
          "Mihsan Alam: 'Hey team, I've pushed the main Next.js layout. Please review it.'\nJohn (QA): 'Looks great on desktop, but need to check mobile hamburger menu bug.'",
        summary:
          "Mihsan pushed the Next.js core layout. John is debugging the mobile hamburger menu tonight.",
        reminders: ["Inspect John's mobile hamburger menu fix on staging"],
      },
    },
    {
      id: "slack",
      name: "Slack",
      icon: <MessageSquare className="h-5 w-5" />,
      isConnected: true,
      sampleData: {
        label: "Mentions: #capri-alerts",
        rawText:
          "system-bot: Alert! DB migration failed for workspace token table.\nLead Architect: 'I'll look into it around noon, let know if anyone else finds the root cause.'",
        summary:
          "A database migration failed for the workspace OAuth token table.",
        reminders: ["Check database migration logs for token table errors"],
      },
    },
    {
      id: "telegram",
      name: "Telegram",
      icon: <Link2 className="h-5 w-5" />,
      isConnected: false,
      sampleData: {
        label: "Inbox: Freelance Requests",
        rawText:
          "David K: 'Hey! Are you open to a new SaaS build next month? Need a fast developer for a stripe integration app.'",
        summary:
          "David K is inquiring about developer availability for a SaaS integration app.",
        reminders: [
          "Reply to David K regarding freelance rates and availability",
        ],
      },
    },
    {
      id: "linkedin",
      name: "LinkedIn",
      icon: <Briefcase className="h-5 w-5" />,
      isConnected: false,
      sampleData: {
        label: "Inbox: Partnership Invites",
        rawText:
          "Elena Rostova: 'Hi Mihsan! We are hosting a technical roundtable panel next Tuesday at 6 PM. We would love to have you as a guest speaker.'",
        summary:
          "Elena Rostova invited Mihsan to guest speak about AI agent coding at a technical panel next Tuesday.",
        reminders: ["Respond to Elena Rostova regarding the speaker invite"],
      },
    },
    {
      id: "outlook",
      name: "Outlook",
      icon: <Calendar className="h-5 w-5" />,
      isConnected: false,
      sampleData: {
        label: "Inbox: Client Invoices",
        rawText:
          "From: accounting@acme.corp\nSubject: Invoice #2035 past due\nDear Contractor, payment for Invoice #2035 of $2,500 is now past due. Please clear the pending balance by Monday June 18.",
        summary:
          "Accounting at Acme Corp sent a past-due notice for Invoice #2035 ($2,500).",
        reminders: [
          "Submit payment/reconcile invoice #2035 (Deadline: Monday, June 18)",
        ],
      },
    },
  ]);

  const [activeAppId, setActiveAppId] = useState("gmail");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedResult, setProcessedResult] = useState<{
    summary: string;
    reminders: string[];
  } | null>(null);

  const toggleConnection = (id: string) => {
    setApps((prev) =>
      prev.map((app) =>
        app.id === id ? { ...app, isConnected: !app.isConnected } : app
      )
    );
    setProcessedResult(null);
  };

  const activeApp = apps.find((app) => app.id === activeAppId) || apps[0];

  const handleProcess = () => {
    if (!activeApp.isConnected) return;
    setIsProcessing(true);
    setProcessedResult(null);
    setTimeout(() => {
      setProcessedResult({
        summary: activeApp.sampleData.summary,
        reminders: activeApp.sampleData.reminders,
      });
      setIsProcessing(false);
    }, 1000);
  };

  return (
    <section id="demo" className="relative bg-canvas-2 py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto mb-12 max-w-3xl text-center">
          <span className="eyebrow mb-5 block text-ink-muted">
            Interactive playground
          </span>
          <h2 className="display-xl">
            Watch the agent
            <br />
            <span className="serif-accent text-primary">think</span> in real time.
          </h2>
          <p className="body-lg mx-auto mt-5 max-w-xl">
            Toggle a channel, feed in a raw notification, and see Capri
            synthesize a summary and schedule the next action.
          </p>
        </div>

        <div className="rounded-[28px] border border-line bg-surface p-4 shadow-[0_30px_60px_-40px_rgba(10,10,10,0.3)] sm:p-6">
          {/* Step 1 */}
          <div className="mb-6">
            <div className="mb-3 flex items-center gap-3">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink font-mono text-[10px] font-bold text-canvas">
                1
              </span>
              <span className="eyebrow text-[10px] text-ink-muted">
                Toggle app authentication
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
              {apps.map((app) => (
                <div
                  key={app.id}
                  className={`rounded-xl border p-3 text-center transition-colors ${
                    app.isConnected
                      ? "border-primary/40 bg-primary/5"
                      : "border-line bg-canvas"
                  }`}
                >
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface mx-auto">
                    {app.icon}
                  </div>
                  <span className="mb-2 block text-[11px] font-bold">
                    {app.name}
                  </span>
                  <button
                    onClick={() => toggleConnection(app.id)}
                    className={`flex w-full items-center justify-center gap-1 rounded-full border px-2 py-1.5 text-[9px] font-bold transition-colors ${
                      app.isConnected
                        ? "border-ink bg-ink text-canvas"
                        : "border-line bg-surface text-ink hover:border-ink"
                    }`}
                  >
                    {app.isConnected ? (
                      <>
                        <CheckCircle className="h-2.5 w-2.5" /> Active
                      </>
                    ) : (
                      <>
                        <Power className="h-2.5 w-2.5" /> Connect
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Step 2 */}
            <div className="lg:col-span-6">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink font-mono text-[10px] font-bold text-canvas">
                  2
                </span>
                <span className="eyebrow text-[10px] text-ink-muted">
                  Choose an active feed
                </span>
              </div>

              <div className="mb-4 flex flex-wrap gap-2">
                {apps.map((app) => (
                  <button
                    key={app.id}
                    onClick={() => {
                      setActiveAppId(app.id);
                      setProcessedResult(null);
                    }}
                    className={`rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      app.id === activeAppId
                        ? "border-ink bg-ink text-canvas"
                        : "border-line bg-canvas text-ink-muted hover:border-ink hover:text-ink"
                    }`}
                  >
                    {app.name}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-line bg-canvas p-5">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-ink-muted">
                    {activeApp.sampleData.label}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-wider ${
                      activeApp.isConnected
                        ? "bg-lime text-ink"
                        : "border border-line text-ink-muted"
                    }`}
                  >
                    {activeApp.isConnected ? "Auth enabled" : "Auth required"}
                  </span>
                </div>
                <div className="min-h-[150px] whitespace-pre-line rounded-xl border border-line bg-surface p-4 font-mono text-[11px] leading-6 text-ink-muted">
                  {activeApp.sampleData.rawText}
                </div>
                <button
                  onClick={handleProcess}
                  disabled={isProcessing || !activeApp.isConnected}
                  className={`btn-primary mt-4 w-full ${
                    !activeApp.isConnected
                      ? "cursor-not-allowed opacity-50"
                      : ""
                  }`}
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      Capri is summarizing...
                    </>
                  ) : !activeApp.isConnected ? (
                    "Authorize app connection above"
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Run AI summarizer
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Output */}
            <div className="lg:col-span-6">
              <div className="mb-3 flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary font-mono text-[10px] font-bold text-white">
                  3
                </span>
                <span className="eyebrow text-[10px] text-ink-muted">
                  Agent output
                </span>
              </div>

              <div className="relative min-h-[360px] overflow-hidden rounded-2xl border border-line bg-canvas p-5">
                {isProcessing && (
                  <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-canvas/85 backdrop-blur-sm">
                    <RefreshCw className="h-8 w-8 animate-spin text-primary" />
                    <span className="text-xs font-medium text-ink-muted">
                      Extracting action items...
                    </span>
                  </div>
                )}
                {!processedResult && !isProcessing && (
                  <div className="relative flex h-full min-h-[300px] flex-col items-center justify-center text-center">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-surface text-ink">
                      <Sparkles className="h-5 w-5 text-primary" />
                    </div>
                    <p className="text-sm font-semibold text-ink">
                      Output stream empty
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-ink-muted">
                      Select a connected app and run the summarizer to see
                      processed logs appear here.
                    </p>
                  </div>
                )}
                {processedResult && !isProcessing && (
                  <div className="relative z-10 space-y-5 animate-reveal">
                    <div className="space-y-2">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-ink-muted">
                        AI summary
                      </span>
                      <p className="rounded-xl border border-line bg-surface p-4 text-sm leading-6 text-ink">
                        {processedResult.summary}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-ink-muted">
                        Smart reminders & schedules
                      </span>
                      <div className="space-y-2">
                        {processedResult.reminders.map((reminder, index) => (
                          <div
                            key={index}
                            className="flex items-start gap-3 rounded-xl border border-line bg-surface p-3"
                          >
                            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <p className="text-xs leading-5 text-ink-muted">
                              {reminder}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-line pt-4 text-[10px] text-ink-muted">
                      <span className="flex items-center gap-1.5 font-bold uppercase tracking-[0.16em]">
                        <CheckCircle className="h-3.5 w-3.5 text-primary" />
                        Processed by Capri
                      </span>
                      <a
                        href="#features"
                        className="inline-flex items-center gap-1 font-semibold text-ink hover:text-primary"
                      >
                        See how it works
                        <ArrowRight className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
