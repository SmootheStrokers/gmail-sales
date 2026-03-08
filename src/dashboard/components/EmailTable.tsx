import React, { useState, useMemo } from "react";
import PriorityBadge from "./PriorityBadge";
import type { EmailRow } from "../api/client";

interface EmailTableProps {
  emails: EmailRow[];
  loading: boolean;
}

type SortKey = "priority" | "date" | "category";
type SortDir = "asc" | "desc";

const CATEGORY_STYLES: Record<string, { bg: string; text: string }> = {
  HOT_LEAD: { bg: "bg-signal-red/12", text: "text-signal-red" },
  EXISTING_CLIENT: { bg: "bg-signal-blue/12", text: "text-signal-blue" },
  FOLLOW_UP_NEEDED: { bg: "bg-signal-orange/12", text: "text-signal-orange" },
  PROPOSAL_RESPONSE: { bg: "bg-ice-400/12", text: "text-ice-400" },
  MEETING_REQUEST: { bg: "bg-purple-400/12", text: "text-purple-400" },
  OBJECTION: { bg: "bg-rose-500/12", text: "text-rose-500" },
  CLOSED_WON: { bg: "bg-signal-green/12", text: "text-signal-green" },
  CLOSED_LOST: { bg: "bg-zinc-500/12", text: "text-zinc-400" },
  INTERNAL: { bg: "bg-slate-400/12", text: "text-slate-400" },
  MARKETING: { bg: "bg-violet-400/12", text: "text-violet-400" },
  SPAM_NOISE: { bg: "bg-zinc-600/12", text: "text-zinc-500" },
  UNKNOWN: { bg: "bg-zinc-700/15", text: "text-zinc-500" },
};

function formatCategory(cat: string): string {
  return cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffHrs = diffMs / (1000 * 60 * 60);

    if (diffHrs < 1) return `${Math.round(diffMs / 60000)}m ago`;
    if (diffHrs < 24) return `${Math.round(diffHrs)}h ago`;
    if (diffHrs < 48) return "Yesterday";
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  } catch {
    return dateStr;
  }
}

function extractName(from: string): string {
  const match = from.match(/^"?([^"<]+)"?\s*</);
  if (match) return match[1].trim();
  return from.split("@")[0];
}

export default function EmailTable({ emails, loading }: EmailTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("priority");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const sorted = useMemo(() => {
    return [...emails].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "priority":
          cmp = a.priority - b.priority;
          break;
        case "date":
          cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
          break;
        case "category":
          cmp = a.category.localeCompare(b.category);
          break;
      }
      return sortDir === "desc" ? -cmp : cmp;
    });
  }, [emails, sortKey, sortDir]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === "desc" ? "asc" : "desc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const SortHeader = ({ label, sortKeyName }: { label: string; sortKeyName: SortKey }) => (
    <button
      onClick={() => handleSort(sortKeyName)}
      className={`font-mono text-[10px] tracking-[0.2em] uppercase flex items-center gap-1 transition-colors
        ${sortKey === sortKeyName ? "text-ice-400" : "text-zinc-500 hover:text-zinc-300"}`}
    >
      {label}
      {sortKey === sortKeyName && (
        <span className="text-[8px]">{sortDir === "desc" ? "▼" : "▲"}</span>
      )}
    </button>
  );

  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(6)].map((_, i) => (
          <div
            key={i}
            className="h-14 bg-surface-200/40 rounded-lg border border-surface-300/50 animate-pulse"
            style={{ animationDelay: `${i * 100}ms` }}
          />
        ))}
      </div>
    );
  }

  if (emails.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
        <span className="text-4xl mb-4 opacity-30">◇</span>
        <span className="font-mono text-sm">No emails found</span>
        <span className="font-mono text-xs text-zinc-600 mt-1">Run the pipeline or adjust filters</span>
      </div>
    );
  }

  return (
    <div className="space-y-px">
      {/* Table header */}
      <div className="grid grid-cols-[48px_120px_1fr_180px_80px_80px] gap-3 px-4 py-3 items-center">
        <SortHeader label="PRI" sortKeyName="priority" />
        <SortHeader label="Category" sortKeyName="category" />
        <span className="font-mono text-[10px] tracking-[0.2em] text-zinc-500 uppercase">Subject</span>
        <span className="font-mono text-[10px] tracking-[0.2em] text-zinc-500 uppercase">From</span>
        <SortHeader label="Date" sortKeyName="date" />
        <span className="font-mono text-[10px] tracking-[0.2em] text-zinc-500 uppercase text-center">Action</span>
      </div>

      {/* Rows */}
      {sorted.map((email, i) => {
        const catStyle = CATEGORY_STYLES[email.category] || CATEGORY_STYLES.UNKNOWN;
        const isExpanded = expandedId === email.id;
        const tags: string[] = (() => { try { return JSON.parse(email.tags || "[]"); } catch { return []; } })();

        return (
          <div key={email.id} className="animate-in" style={{ animationDelay: `${i * 30}ms` }}>
            {/* Main row */}
            <button
              onClick={() => setExpandedId(isExpanded ? null : email.id)}
              className={`
                w-full grid grid-cols-[48px_120px_1fr_180px_80px_80px] gap-3 px-4 py-3 items-center
                rounded-lg text-left transition-all duration-200
                ${isExpanded
                  ? "bg-surface-300/80 ring-1 ring-surface-400"
                  : "bg-surface-200/30 hover:bg-surface-200/60 border border-transparent hover:border-surface-300/50"
                }
              `}
            >
              <PriorityBadge priority={email.priority} size="sm" />

              <span className={`${catStyle.bg} ${catStyle.text} text-[11px] font-mono font-medium px-2 py-1 rounded text-center truncate`}>
                {formatCategory(email.category)}
              </span>

              <div className="min-w-0">
                <span className={`text-[13px] font-body truncate block ${email.action_required ? "text-zinc-100" : "text-zinc-300"}`}>
                  {email.subject}
                </span>
              </div>

              <span className="font-mono text-xs text-zinc-400 truncate">
                {extractName(email.from_address)}
              </span>

              <span className="font-mono text-[11px] text-zinc-500">
                {formatDate(email.date)}
              </span>

              <div className="flex justify-center">
                {email.action_required ? (
                  <span className="w-2 h-2 rounded-full bg-ember-400 pulse-dot" title="Action required" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-surface-400" />
                )}
              </div>
            </button>

            {/* Expanded detail */}
            {isExpanded && (
              <div className="row-expand mx-4 mb-1 mt-px">
                <div className="bg-surface-300/40 rounded-b-lg border border-t-0 border-surface-400/50 p-5">
                  <div className="grid grid-cols-2 gap-6">
                    {/* AI Reasoning */}
                    <div>
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-1 h-4 bg-ice-400 rounded-full" />
                        <span className="font-mono text-[10px] tracking-[0.2em] text-ice-400 uppercase">AI Reasoning</span>
                      </div>
                      <p className="text-[13px] text-zinc-300 leading-relaxed font-body">
                        {email.reasoning || "No reasoning provided."}
                      </p>
                      <p className="text-xs text-zinc-500 mt-3 font-body">
                        {email.snippet}
                      </p>
                    </div>

                    {/* Suggested Reply + Meta */}
                    <div>
                      {email.suggested_reply && (
                        <div className="mb-4">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-1 h-4 bg-acid-400 rounded-full" />
                            <span className="font-mono text-[10px] tracking-[0.2em] text-acid-400 uppercase">Suggested Reply</span>
                          </div>
                          <p className="text-[13px] text-zinc-300 italic leading-relaxed font-body bg-surface-200/60 rounded p-3 border border-surface-400/30">
                            "{email.suggested_reply}"
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2 mt-3">
                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded border
                          ${email.sentiment === "positive" ? "border-signal-green/30 text-signal-green bg-signal-green/8"
                            : email.sentiment === "negative" ? "border-signal-red/30 text-signal-red bg-signal-red/8"
                            : "border-zinc-600 text-zinc-400 bg-zinc-700/30"
                          }`}>
                          {email.sentiment}
                        </span>
                        {tags.map((tag) => (
                          <span key={tag} className="text-[10px] font-mono px-2 py-0.5 rounded border border-surface-400 text-zinc-500 bg-surface-300/50">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
