"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import ThemeToggle from "@/components/layout/ThemeToggle";
import { VoiceButton } from "@/components/voice-button";
import UnifiedSearchBar from "@/components/layout/UnifiedSearchBar";
import { DashboardProvider, useDashboardContext } from "@/context/DashboardContext";
import { toast } from "sonner";
import {
  LayoutDashboard,
  FileText,
  Bot,
  Sliders,
  Link2,
  Bell,
  Globe,
  Settings,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  User,
  LogOut,
  CheckCircle2,
  Briefcase,
  Menu,
  X,
  ArrowUpRight,
} from "lucide-react";

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const { alerts } = useDashboardContext();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const activeTab = pathname === "/dashboard"
    ? "dashboard"
    : pathname.startsWith("/briefing")
    ? "briefing"
    : pathname.split("/").pop();

  const handleVoiceAction = (action: string, data?: Record<string, string>) => {
    if (action === 'navigate' && data?.page) {
      if (data.page === 'dashboard') router.push('/dashboard');
      else router.push(`/${data.page}`);
    } else if (action === 'news') {
      router.push('/news-reader');
    } else if (action === 'brief') {
      router.push('/briefing');
    } else if (action === 'calendar') {
      router.push('/workspace');
    } else if (action === 'email') {
      router.push('/integrations');
    } else if (action === 'task') {
      router.push('/ai-agent');
    } else if (action === 'whatsapp') {
      const to = data?.to || "";
      const message = data?.message || "";
      if (!to || !message) {
        toast.error("Invalid WhatsApp voice action: recipient or message missing");
        return;
      }

      toast.promise(
        fetch("/api/briefing/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            platform: "whatsapp",
            recipient: to,
            message: message,
            userId: user?.id || null
          })
        }).then(async (res) => {
          const json = await res.json();
          if (!res.ok || !json.success) {
            throw new Error(json.error || "Failed to send message");
          }
          return json;
        }),
        {
          loading: `Sending WhatsApp to ${to}...`,
          success: (resData) => `WhatsApp message sent to ${to}! ${resData.source === 'sandbox' || (resData.result && resData.result.source === 'sandbox') ? '(Sandbox Mode)' : ''}`,
          error: (err) => `Failed to send WhatsApp: ${err.message}`
        }
      );
    } else if (action === 'draft_email') {
      const to = data?.to || "";
      const subject = data?.subject || "Voice Draft Email";
      const message = data?.message || "";
      if (!to || !message) {
        toast.error("Invalid Email voice action: recipient or body missing");
        return;
      }

      const gmailAccessToken = typeof window !== "undefined" ? localStorage.getItem("gmail_access_token") : null;
      const gmailRefreshToken = typeof window !== "undefined" ? localStorage.getItem("gmail_refresh_token") : null;

      toast.promise(
        fetch("/api/briefing/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            platform: "gmail",
            recipient: to,
            message: `Subject: ${subject}\n\n${message}`,
            userId: user?.id || null,
            gmailAccessToken,
            gmailRefreshToken
          })
        }).then(async (res) => {
          const json = await res.json();
          if (!res.ok || !json.success) {
            throw new Error(json.error || "Failed to draft email");
          }
          return json;
        }),
        {
          loading: `Creating email draft to ${to}...`,
          success: (resData) => `Email draft created for ${to}! ${resData.source === 'gmail' ? '' : '(Sandbox Mode)'}`,
          error: (err) => `Failed to draft email: ${err.message}`
        }
      );
    } else if (action === 'draft_social') {
      const topic = data?.topic || "";
      const platform = data?.platform || "LinkedIn";
      if (!topic) {
        toast.error("Invalid Social voice action: topic is missing");
        return;
      }
      router.push(`/ai-agent?action=draft_social&topic=${encodeURIComponent(topic)}&platform=${encodeURIComponent(platform)}`);
      toast.success(`Opening content creator with topic: "${topic}"`);
    }
  };

  const menuItems = [
    { id: "dashboard", label: "Overview", href: "/dashboard", icon: <LayoutDashboard className="w-[18px] h-[18px]" /> },
    { id: "briefing", label: "Briefings", href: "/briefing", icon: <FileText className="w-[18px] h-[18px]" /> },
    { id: "freelance", label: "Freelance CRM", href: "/freelance", icon: <Briefcase className="w-[18px] h-[18px]" /> },
    { id: "ai-agent", label: "AI Agent", href: "/ai-agent", icon: <Bot className="w-[18px] h-[18px]" /> },
    { id: "workspace", label: "Workspace", href: "/workspace", icon: <Sliders className="w-[18px] h-[18px]" /> },
    { id: "integrations", label: "Integrations", href: "/integrations", icon: <Link2 className="w-[18px] h-[18px]" /> },
    { id: "alerts", label: "Alerts", href: "/alerts", icon: <Bell className="w-[18px] h-[18px]" /> },
    { id: "news-reader", label: "News Reader", href: "/news-reader", icon: <Globe className="w-[18px] h-[18px]" /> },
    { id: "settings", label: "Settings", href: "/settings", icon: <Settings className="w-[18px] h-[18px]" /> },
  ];

  const pricingItem = {
    id: "pricing",
    label: "Plan & Billing",
    href: "/pricing",
    icon: <CreditCard className="w-[18px] h-[18px]" />,
  };

  const handleLogout = async () => {
    await signOut();
    router.push("/");
  };

  const pendingAlerts = alerts.filter((a) => a.status === "Pending").length;

  return (
    <div className="h-screen w-full bg-canvas text-ink flex overflow-hidden">
      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-ink/40 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      <aside
        className={`fixed md:relative border-r border-line bg-canvas flex flex-col justify-between transition-all duration-300 z-50 h-full overflow-y-auto ${
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 ${isCollapsed ? "md:w-[84px] w-64" : "w-[264px]"}`}
      >
        <div>
          <div className="flex h-[72px] items-center justify-between px-5 border-b border-line">
            <Link href="/" className="flex items-center gap-3 min-w-0 group">
              <img
                src="/logo.png"
                alt="Capri Logo"
                className="w-9 h-9 rounded-xl object-cover border border-line shrink-0 group-hover:rotate-6 transition-transform"
              />
              {!isCollapsed && (
                <div className="truncate">
                  <span className="text-base font-bold tracking-tight text-ink block leading-none">
                    Capri
                  </span>
                  <span className="block text-[9px] tracking-[0.22em] text-ink-muted font-mono font-bold uppercase mt-1">
                    AI Workspace
                  </span>
                </div>
              )}
            </Link>
            {!isCollapsed && (
              <button
                onClick={() => setIsCollapsed(true)}
                className="hidden md:flex p-1.5 rounded-lg border border-line text-ink-muted hover:text-ink hover:border-ink transition-colors cursor-pointer"
                aria-label="Collapse sidebar"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="md:hidden p-1.5 rounded-lg text-ink-muted hover:text-ink"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {!isCollapsed && (
              <p className="eyebrow px-3 pt-3 pb-2 text-ink-muted">Workspace</p>
            )}
            {menuItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 relative transition-all ${
                    isCollapsed ? "md:justify-center md:px-0" : ""
                  } ${
                    isActive
                      ? "bg-ink text-canvas"
                      : "text-ink-muted hover:bg-canvas-2 hover:text-ink"
                  }`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!isCollapsed && (
                    <span className="text-[13px] font-semibold tracking-wide truncate">
                      {item.label}
                    </span>
                  )}
                  {item.id === "alerts" && pendingAlerts > 0 && (
                    <span
                      className={`text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                        isCollapsed ? "absolute -top-1 -right-1" : "ml-auto"
                      } ${isActive ? "bg-canvas text-ink" : "bg-pink text-white"}`}
                    >
                      {pendingAlerts}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-line space-y-3">
          {!isCollapsed && <VoiceButton onAction={handleVoiceAction} className="mb-1" />}
          <Link
            href={pricingItem.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-all ${
              isCollapsed ? "md:justify-center md:px-0" : ""
            } ${
              activeTab === pricingItem.id
                ? "bg-ink text-canvas"
                : "text-ink-muted hover:bg-canvas-2 hover:text-ink"
            }`}
          >
            <span className="shrink-0">{pricingItem.icon}</span>
            {!isCollapsed && (
              <span className="text-[13px] font-semibold tracking-wide">
                {pricingItem.label}
              </span>
            )}
          </Link>

          {isCollapsed && (
            <button
              onClick={() => setIsCollapsed(false)}
              className="hidden md:flex w-full justify-center py-2 border border-line rounded-xl text-ink-muted hover:text-ink hover:border-ink cursor-pointer"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          {!isCollapsed && user && (
            <div className="flex items-center justify-between p-2.5 rounded-xl border border-line bg-canvas-2/60">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-ink text-canvas flex items-center justify-center shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-bold block truncate">
                    {user.profile?.name || user.email.split("@")[0]}
                  </span>
                  <span className="text-[9px] text-ink-muted block truncate">
                    {user.email}
                  </span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="text-ink-muted hover:text-pink p-1.5 transition-colors cursor-pointer"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col h-full relative z-10">
        <header className="h-[72px] shrink-0 border-b border-line px-4 md:px-8 flex items-center justify-between bg-canvas/80 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-3 md:gap-4">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-lg text-ink-muted hover:bg-canvas-2 transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-bold tracking-tight capitalize">
                {activeTab?.replace("-", " ") || "Dashboard"}
              </h2>
              <span className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-ink-muted">
                Live
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            <div className="hidden md:block">
              <UnifiedSearchBar />
            </div>
            <Link
              href="/alerts"
              className="relative p-2 text-ink-muted hover:text-ink hover:bg-canvas-2 rounded-lg transition-colors"
              aria-label="Alerts"
            >
              <Bell className="w-[18px] h-[18px]" />
              {pendingAlerts > 0 && (
                <span className="absolute top-1 right-1 bg-pink text-white text-[8px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center">
                  {pendingAlerts}
                </span>
              )}
            </Link>
            <ThemeToggle />
            {user ? (
              <div className="hidden sm:flex items-center gap-2 text-[10px] font-bold text-ink-muted border border-line px-3 py-2 rounded-xl">
                <span>Synced</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-lime" />
              </div>
            ) : (
              <Link href="/sign-in" className="btn-primary btn-sm">
                Log In
              </Link>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-y-auto relative z-10 w-full">
          <div className="p-4 md:p-8 max-w-7xl w-full mx-auto space-y-4 md:space-y-8 animate-reveal">
            {!user && (
              <div className="p-4 rounded-2xl bg-canvas-2 border border-line flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <p className="text-xs text-ink-muted">
                    You are viewing in{" "}
                    <span className="font-semibold text-ink">Preview Mode</span>. Sign
                    up to sync workflows to your database.
                  </p>
                </div>
                <Link
                  href="/sign-up"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-primary text-white text-xs font-bold hover:bg-primary-dark transition-colors shrink-0"
                >
                  Sign Up
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </DashboardProvider>
  );
}
