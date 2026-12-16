"use client";

import React from "react";
import {
  Layers,
  Sparkles,
  BellRing,
  MailCheck,
  ShieldCheck,
  Zap,
  ArrowUpRight,
  Check,
} from "lucide-react";

const features = [
  {
    icon: <Layers className="h-5 w-5" />,
    title: "Omni-app connection",
    description:
      "Link Gmail, WhatsApp, Slack, Telegram, LinkedIn and Outlook into one centralized database. Every channel, one calm surface.",
    span: "lg:col-span-6",
    tone: "surface",
    index: "01",
  },
  {
    icon: <Sparkles className="h-5 w-5" />,
    title: "Contextual AI summaries",
    description:
      "Turn messy threads, chat backlogs and email loops into crisp, readable bullet points.",
    span: "lg:col-span-3",
    tone: "pink",
    index: "02",
  },
  {
    icon: <BellRing className="h-5 w-5" />,
    title: "Predictive reminders",
    description:
      "Capri detects commitments and dates, then logs tasks and reminders before you do.",
    span: "lg:col-span-3",
    tone: "lime",
    index: "03",
  },
  {
    icon: <MailCheck className="h-5 w-5" />,
    title: "Daily morning briefs",
    description:
      "Wake up to a synthesized overview of schedules, urgent pings and deadlines across every app.",
    span: "lg:col-span-4",
    tone: "ink",
    index: "04",
  },
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    title: "Secure gateways",
    description:
      "OAuth protocols and AES-256 storage keep your session keys private. Your messages stay yours.",
    span: "lg:col-span-4",
    tone: "lav",
    index: "05",
  },
  {
    icon: <Zap className="h-5 w-5" />,
    title: "Custom workflows",
    description:
      "“If a client mentions billing on WhatsApp, notify Slack and draft an Outlook reply.” Done in seconds.",
    span: "lg:col-span-4",
    tone: "blue",
    index: "06",
  },
];

const toneStyles: Record<string, string> = {
  surface: "bg-surface text-ink border-line hover:border-ink",
  pink: "bg-pink/15 text-ink border-pink/30 hover:border-pink",
  lime: "bg-lime/25 text-ink border-lime/50 hover:border-lime",
  ink: "bg-ink text-canvas border-ink hover:border-primary",
  lav: "bg-lav/25 text-ink border-lav/60 hover:border-lav",
  blue: "bg-primary text-white border-primary hover:bg-primary-deep",
};

export default function Features() {
  return (
    <section id="features" className="relative bg-canvas py-20 sm:py-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-14 grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <span className="eyebrow mb-5 block text-ink-muted">
              Why Capri
            </span>
            <h2 className="display-xl">
              A calmer internet,
              <br />
              <span className="serif-accent text-primary">assembled</span> for you.
            </h2>
          </div>
          <div className="md:col-span-5 md:pb-2">
            <p className="body-lg">
              Stop tab-hopping to check notifications. Capri aggregates your
              channels, synthesizes the noise, and hands you the next best
              action.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
          {features.map((f) => {
            const dark = f.tone === "ink" || f.tone === "blue";
            return (
              <article
                key={f.title}
                className={`group relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 ${f.span} ${toneStyles[f.tone]}`}
              >
                <div className="mb-6 flex items-start justify-between">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
                      dark
                        ? "border-white/20 bg-white/10"
                        : "border-line bg-canvas/60"
                    }`}
                  >
                    {f.icon}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${
                      dark ? "text-white/50" : "text-ink-muted/60"
                    }`}
                  >
                    {f.index}
                  </span>
                </div>
                <h3
                  className="display-md"
                  style={dark ? { color: "inherit" } : undefined}
                >
                  {f.title}
                </h3>
                <p
                  className={`mt-2.5 text-sm leading-relaxed ${
                    dark ? "text-white/70" : "text-ink-muted"
                  }`}
                >
                  {f.description}
                </p>

                {f.tone === "surface" && (
                  <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {["Gmail", "Slack", "WhatsApp", "Telegram", "LinkedIn", "Outlook"].map(
                      (app) => (
                        <div
                          key={app}
                          className="flex items-center gap-2 rounded-lg border border-line bg-canvas px-2.5 py-2"
                        >
                          <Check className="h-3 w-3 text-arcblue" />
                          <span className="text-[10px] font-bold">{app}</span>
                        </div>
                      )
                    )}
                  </div>
                )}

                {f.tone === "lime" && (
                  <div className="mt-6 flex items-center gap-2 rounded-xl bg-canvas/70 px-3 py-2.5">
                    <span className="text-[10px] font-bold">
                      “Feedback due Friday 3 PM”
                    </span>
                  </div>
                )}

                {f.tone === "ink" && (
                  <div className="mt-6 space-y-2">
                    {["08:00 Brief ready", "09:30 Standup", "15:00 Client review"].map(
                      (row) => (
                        <div
                          key={row}
                          className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-3 py-2 font-mono text-[9px] text-white/70"
                        >
                          <span>{row}</span>
                        </div>
                      )
                    )}
                  </div>
                )}

                {f.tone === "blue" && (
                  <div className="mt-6 rounded-xl border border-white/20 bg-white/10 p-3 font-mono text-[9px] leading-relaxed text-white/80">
                    IF whatsapp contains “invoice”
                    <br />
                    → notify #billing on Slack
                    <br />
                    → draft Outlook reply
                  </div>
                )}

                <ArrowUpRight
                  className={`absolute right-5 top-5 h-4 w-4 opacity-0 transition-all group-hover:opacity-100 ${
                    dark ? "text-current" : "text-ink"
                  }`}
                />
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
