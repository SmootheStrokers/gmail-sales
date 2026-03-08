import React from "react";
import type { Stats } from "../api/client";

interface StatsBarProps {
  stats: Stats | null;
  loading: boolean;
}

const CATEGORY_COLORS: Record<string, string> = {
  HOT_LEAD: "bg-signal-red",
  EXISTING_CLIENT: "bg-signal-blue",
  FOLLOW_UP_NEEDED: "bg-signal-orange",
  PROPOSAL_RESPONSE: "bg-ice-400",
  MEETING_REQUEST: "bg-purple-400",
  OBJECTION: "bg-rose-500",
  CLOSED_WON: "bg-signal-green",
  CLOSED_LOST: "bg-zinc-500",
  INTERNAL: "bg-slate-400",
  MARKETING: "bg-violet-400",
  SPAM_NOISE: "bg-zinc-600",
  UNKNOWN: "bg-zinc-700",
};

export default function StatsBar({ stats, loading }: StatsBarProps) {
  if (loading || !stats) {
    return (
      <div className="animate-in grid grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-24 bg-surface-200 rounded-lg border border-surface-300 animate-pulse" />
        ))}
      </div>
    );
  }

  const statCards = [
    {
      label: "EMAILS TODAY",
      value: stats.totalToday,
      accent: "text-ice-400",
      border: "border-ice-400/20",
      icon: "◆",
    },
    {
      label: "AVG PRIORITY",
      value: stats.avgPriority,
      accent: stats.avgPriority >= 7 ? "text-signal-red" : stats.avgPriority >= 4 ? "text-signal-yellow" : "text-signal-green",
      border: stats.avgPriority >= 7 ? "border-signal-red/20" : stats.avgPriority >= 4 ? "border-signal-yellow/20" : "border-signal-green/20",
      icon: "▲",
    },
    {
      label: "ACTION REQ'D",
      value: stats.actionRequired,
      accent: stats.actionRequired > 0 ? "text-ember-400" : "text-signal-green",
      border: stats.actionRequired > 0 ? "border-ember-400/20" : "border-signal-green/20",
      icon: "●",
    },
    {
      label: "CATEGORIES",
      value: stats.categories.length,
      accent: "text-acid-400",
      border: "border-acid-400/15",
      icon: "■",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Stat cards row */}
      <div className="grid grid-cols-4 gap-3">
        {statCards.map((card, i) => (
          <div
            key={card.label}
            className={`animate-in bg-surface-200/60 backdrop-blur-sm rounded-lg border ${card.border} p-4
              hover:bg-surface-300/60 transition-all duration-300 group`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[10px] tracking-[0.2em] text-zinc-500 uppercase">{card.label}</span>
              <span className={`${card.accent} text-xs opacity-50 group-hover:opacity-100 transition-opacity`}>{card.icon}</span>
            </div>
            <div className={`font-mono text-3xl font-light ${card.accent} tracking-tight`}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Category breakdown strip */}
      {stats.categories.length > 0 && (
        <div className="animate-in flex items-center gap-2 px-1" style={{ animationDelay: "350ms" }}>
          <span className="font-mono text-[9px] tracking-[0.25em] text-zinc-600 uppercase mr-2">BREAKDOWN</span>
          <div className="flex-1 flex h-1.5 rounded-full overflow-hidden bg-surface-300">
            {stats.categories
              .sort((a, b) => b.count - a.count)
              .map((cat, i) => {
                const total = stats.categories.reduce((sum, c) => sum + c.count, 0);
                const pct = total > 0 ? (cat.count / total) * 100 : 0;
                return (
                  <div
                    key={cat.category}
                    className={`${CATEGORY_COLORS[cat.category] || "bg-zinc-600"} transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                    title={`${cat.category}: ${cat.count}`}
                  />
                );
              })}
          </div>
          <div className="flex items-center gap-1.5 ml-2">
            {stats.categories
              .sort((a, b) => b.count - a.count)
              .slice(0, 5)
              .map((cat) => (
                <div key={cat.category} className="flex items-center gap-1" title={`${cat.category}: ${cat.count}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${CATEGORY_COLORS[cat.category] || "bg-zinc-600"}`} />
                  <span className="font-mono text-[9px] text-zinc-500">{cat.count}</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
