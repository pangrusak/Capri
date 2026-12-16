"use client";

import React from "react";
import { Github, Twitter, MessageSquare, ArrowUpRight } from "lucide-react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden bg-canvas border-t border-line">
      <div className="mx-auto max-w-7xl px-4 pt-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-5 md:col-span-5">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Capri Logo"
                className="h-9 w-9 rounded-xl object-cover border border-line"
              />
              <span className="text-lg font-bold tracking-tight">Capri</span>
            </div>
            <p className="body-lg max-w-sm">
              Your personal AI assistant orchestrating background syncs, smart
              summaries, and proactive reminders across Gmail, Slack, WhatsApp,
              and more.
            </p>
            <div className="flex gap-2">
              {[
                { icon: <Github className="h-4 w-4" />, href: "https://github.com/pangrusak/Capri", label: "GitHub" },
                { icon: <Twitter className="h-4 w-4" />, href: "#", label: "Twitter" },
                { icon: <MessageSquare className="h-4 w-4" />, href: "#", label: "Community" },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-ink hover:bg-ink hover:text-canvas"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 md:col-span-7 md:grid-cols-3">
            <div className="space-y-3">
              <h4 className="eyebrow text-[10px] text-ink-muted">Product</h4>
              <ul className="space-y-2.5">
                {[
                  { l: "Core features", h: "#features" },
                  { l: "App directory", h: "/integrations" },
                  { l: "Playground", h: "#demo" },
                ].map((x) => (
                  <li key={x.l}>
                    <Link
                      href={x.h}
                      className="text-sm text-ink-muted transition-colors hover:text-ink"
                    >
                      {x.l}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="eyebrow text-[10px] text-ink-muted">Developers</h4>
              <ul className="space-y-2.5">
                {[
                  { l: "GitHub repo", h: "https://github.com/pangrusak/Capri" },
                  { l: "API docs", h: "#" },
                  { l: "Changelog", h: "#" },
                ].map((x) => (
                  <li key={x.l}>
                    <a
                      href={x.h}
                      className="text-sm text-ink-muted transition-colors hover:text-ink"
                    >
                      {x.l}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="eyebrow text-[10px] text-ink-muted">Get started</h4>
              <p className="text-sm text-ink-muted">
                Bring every channel into one calm command center.
              </p>
              <Link
                href="/sign-up"
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-bold text-canvas transition-transform hover:-translate-y-0.5"
              >
                Create account
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-16 select-none" aria-hidden="true">
          <p
            className="text-gradient leading-[0.8] font-extrabold tracking-[-0.06em] text-center"
            style={{ fontSize: "clamp(4rem, 18vw, 17rem)" }}
          >
            CAPRI
          </p>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-line py-7 text-[11px] text-ink-muted sm:flex-row">
          <p>© {new Date().getFullYear()} Capri. Built for focus.</p>
          <div className="flex gap-6">
            <a href="#" className="transition-colors hover:text-ink">
              Privacy
            </a>
            <a href="#" className="transition-colors hover:text-ink">
              Terms
            </a>
            <a href="#" className="transition-colors hover:text-ink">
              Status
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
