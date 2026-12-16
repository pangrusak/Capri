"use client";

import React from "react";
import { Link2, Sparkles, Rocket, ArrowRight } from "lucide-react";

const steps = [
  {
    n: "01",
    icon: <Link2 className="h-5 w-5" />,
    title: "Connect",
    body: "Authorize your channels with OAuth. Capri starts indexing in the background, no setup, no scripts.",
    accent: "var(--salmon)",
  },
  {
    n: "02",
    icon: <Sparkles className="h-5 w-5" />,
    title: "Synthesize",
    body: "The agent reads, clusters, and summarizes. Noise becomes a ranked list of what actually needs you.",
    accent: "var(--lime)",
  },
  {
    n: "03",
    icon: <Rocket className="h-5 w-5" />,
    title: "Act",
    body: "Draft replies, schedule blocks, and fire workflows automatically, or approve in one tap.",
    accent: "var(--primary)",
  },
];

export default function WorkflowSteps() {
  return (
    <section className="relative bg-canvas pb-20 pt-4 sm:pb-28">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="eyebrow mb-4 block text-ink-muted">How it works</span>
            <h2 className="display-lg">
              From chaos to clarity in{" "}
              <span className="serif-accent text-primary">three</span> moves.
            </h2>
          </div>
          <a
            href="#demo"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-ink hover:text-primary"
          >
            Try the playground
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((step, i) => (
            <div
              key={step.n}
              className="group relative rounded-2xl border border-line bg-surface p-6 transition-all hover:-translate-y-1 hover:border-ink"
            >
              <div className="mb-8 flex items-start justify-between">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-xl border border-line text-ink"
                  style={{
                    background:
                      "color-mix(in srgb, " + step.accent + " 22%, transparent)",
                  }}
                >
                  {step.icon}
                </span>
                <span className="font-mono text-3xl font-bold text-ink-muted/25">
                  {step.n}
                </span>
              </div>
              <h3 className="display-md">{step.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">
                {step.body}
              </p>
              {i < steps.length - 1 && (
                <ArrowRight className="absolute -right-3 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-ink-muted/40 md:block" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
