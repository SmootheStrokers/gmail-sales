import React from "react";
import type { Stats } from "../api/client";

interface CategoryFilterProps {
  stats: Stats | null;
  selectedCategory: string | null;
  onSelect: (category: string | null) => void;
}

interface CategoryMeta {
  key: string;
  label: string;
  icon: string;
  color: string;
  textColor: string;
  bgColor: string;
  hot?: boolean;
}

const CATEGORIES: CategoryMeta[] = [
  { key: "HOT_LEAD", label: "Hot Lead", icon: "🔥", color: "bg-signal-red", textColor: "text-signal-red", bgColor: "bg-signal-red/10", hot: true },
  { key: "FOLLOW_UP_NEEDED", label: "Follow Up", icon: "↩", color: "bg-signal-orange", textColor: "text-signal-orange", bgColor: "bg-signal-orange/10", hot: true },
  { key: "EXISTING_CLIENT", label: "Client", icon: "◆", color: "bg-signal-blue", textColor: "text-signal-blue", bgColor: "bg-signal-blue/10" },
  { key: "PROPOSAL_RESPONSE", label: "Proposal", icon: "◇", color: "bg-ice-400", textColor: "text-ice-400", bgColor: "bg-ice-400/10" },
  { key: "MEETING_REQUEST", label: "Meeting", icon: "▣", color: "bg-purple-400", textColor: "text-purple-400", bgColor: "bg-purple-400/10" },
  { key: "OBJECTION", label: "Objection", icon: "⚡", color: "bg-rose-500", textColor: "text-rose-500", bgColor: "bg-rose-500/10" },
  { key: "CLOSED_WON", label: "Closed Won", icon: "✓", color: "bg-signal-green", textColor: "text-signal-green", bgColor: "bg-signal-green/10" },
  { key: "CLOSED_LOST", label: "Closed Lost", icon: "✕", color: "bg-zinc-500", textColor: "text-zinc-400", bgColor: "bg-zinc-500/10" },
  { key: "INTERNAL", label: "Internal", icon: "⊞", color: "bg-slate-400", textColor: "text-slate-400", bgColor: "bg-slate-400/10" },
  { key: "MARKETING", label: "Marketing", icon: "◎", color: "bg-violet-400", textColor: "text-violet-400", bgColor: "bg-violet-400/10" },
  { key: "SPAM_NOISE", label: "Noise", icon: "○", color: "bg-zinc-600", textColor: "text-zinc-500", bgColor: "bg-zinc-600/10" },
  { key: "UNKNOWN", label: "Unsorted", icon: "?", color: "bg-zinc-700", textColor: "text-zinc-500", bgColor: "bg-zinc-700/10" },
];

export default function CategoryFilter({ stats, selectedCategory, onSelect }: CategoryFilterProps) {
  const countMap = new Map<string, number>();
  stats?.categories.forEach((c) => countMap.set(c.category, c.count));

  return (
    <div className="space-y-1">
      {/* Header */}
      <div className="px-3 py-2 mb-2">
        <span className="font-mono text-[10px] tracking-[0.25em] text-zinc-500 uppercase">Categories</span>
      </div>

      {/* All emails button */}
      <button
        onClick={() => onSelect(null)}
        className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm transition-all duration-200
          ${selectedCategory === null
            ? "bg-surface-400 text-white"
            : "text-zinc-400 hover:bg-surface-300 hover:text-zinc-200"
          }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs opacity-60">※</span>
          <span className="font-body text-[13px]">All Emails</span>
        </div>
        <span className="font-mono text-[11px] text-zinc-500">
          {stats?.totalToday || 0}
        </span>
      </button>

      <div className="h-px bg-surface-300 my-2" />

      {/* Category buttons */}
      {CATEGORIES.map((cat, i) => {
        const count = countMap.get(cat.key) || 0;
        const isSelected = selectedCategory === cat.key;
        const isHot = cat.hot && count > 0;

        return (
          <button
            key={cat.key}
            onClick={() => onSelect(isSelected ? null : cat.key)}
            className={`
              animate-in w-full flex items-center justify-between px-3 py-2 rounded-md text-sm
              transition-all duration-200 group
              ${isSelected
                ? `${cat.bgColor} ${cat.textColor} ring-1 ring-inset ring-current/20`
                : `text-zinc-400 hover:bg-surface-300 hover:text-zinc-200`
              }
              ${isHot && !isSelected ? `border-l-2 ${cat.color.replace("bg-", "border-")}` : "border-l-2 border-transparent"}
            `}
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <div className="flex items-center gap-2.5">
              <span className={`text-xs ${isSelected ? cat.textColor : "opacity-50 group-hover:opacity-80"} transition-opacity`}>
                {cat.icon}
              </span>
              <span className="font-body text-[13px]">{cat.label}</span>
            </div>
            {count > 0 && (
              <span className={`
                font-mono text-[10px] px-1.5 py-0.5 rounded
                ${isSelected
                  ? `${cat.bgColor} ${cat.textColor}`
                  : isHot
                    ? `${cat.bgColor} ${cat.textColor}`
                    : "bg-surface-300 text-zinc-500"
                }
              `}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
