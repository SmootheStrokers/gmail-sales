import React, { useState, useEffect, useCallback } from "react";
import StatsBar from "./components/StatsBar";
import CategoryFilter from "./components/CategoryFilter";
import EmailTable from "./components/EmailTable";
import DigestPanel from "./components/DigestPanel";
import {
  fetchEmails,
  fetchStats,
  triggerRun,
  type EmailRow,
  type Stats,
} from "./api/client";

export default function App() {
  const [emails, setEmails] = useState<EmailRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [loadingEmails, setLoadingEmails] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [runningPipeline, setRunningPipeline] = useState(false);
  const [lastRun, setLastRun] = useState<string | null>(null);

  const loadData = useCallback(async (category?: string | null) => {
    setLoadingEmails(true);
    setLoadingStats(true);
    try {
      const [emailsData, statsData] = await Promise.all([
        fetchEmails({ category: category || undefined }),
        fetchStats(),
      ]);
      setEmails(emailsData);
      setStats(statsData);
    } catch (err) {
      console.error("Failed to load data:", err);
    } finally {
      setLoadingEmails(false);
      setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    loadData(selectedCategory);
  }, [selectedCategory, loadData]);

  const handleCategorySelect = (category: string | null) => {
    setSelectedCategory(category);
  };

  const handleRunPipeline = async () => {
    setRunningPipeline(true);
    try {
      const result = await triggerRun();
      setLastRun(`Processed ${result.processed} emails`);
      await loadData(selectedCategory);
    } catch (err: any) {
      setLastRun(`Error: ${err.message}`);
    } finally {
      setRunningPipeline(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <header className="border-b border-surface-300/50 bg-surface-100/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {/* Logo / Title */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded bg-gradient-to-br from-ember-400 to-ember-600 flex items-center justify-center">
                <span className="text-white font-mono text-xs font-bold">S</span>
              </div>
              <div>
                <h1 className="font-display text-xl text-zinc-100 leading-none">
                  Sales Command
                </h1>
                <span className="font-mono text-[9px] tracking-[0.3em] text-zinc-500 uppercase">
                  Gmail Agent Dashboard
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {lastRun && (
              <span className="font-mono text-[10px] text-zinc-500 animate-in">
                {lastRun}
              </span>
            )}
            <button
              onClick={handleRunPipeline}
              disabled={runningPipeline}
              className={`
                px-4 py-2 rounded-md font-mono text-[11px] tracking-wider uppercase
                transition-all duration-200
                ${runningPipeline
                  ? "bg-surface-300 text-zinc-500 cursor-wait"
                  : "bg-ice-400/12 text-ice-400 border border-ice-400/25 hover:bg-ice-400/20 glow-ice"
                }
              `}
            >
              {runningPipeline ? (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 border border-t-transparent border-ice-400 rounded-full animate-spin" />
                  Running...
                </span>
              ) : (
                "Run Pipeline"
              )}
            </button>
            <button
              onClick={() => loadData(selectedCategory)}
              className="w-8 h-8 rounded-md bg-surface-300/50 border border-surface-400/30
                text-zinc-400 hover:text-zinc-200 hover:bg-surface-300 transition-all duration-200
                flex items-center justify-center font-mono text-xs"
              title="Refresh"
            >
              ↻
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto flex">
        {/* Sidebar */}
        <aside className="w-56 shrink-0 border-r border-surface-300/30 bg-surface-100/40 p-4 overflow-y-auto
          sticky top-[73px] h-[calc(100vh-73px)]">
          <CategoryFilter
            stats={stats}
            selectedCategory={selectedCategory}
            onSelect={handleCategorySelect}
          />
        </aside>

        {/* Main panel */}
        <main className="flex-1 p-6 space-y-6 min-w-0">
          {/* Stats */}
          <StatsBar stats={stats} loading={loadingStats} />

          {/* Digest */}
          <DigestPanel />

          {/* Email table */}
          <div>
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] tracking-[0.25em] text-zinc-500 uppercase">
                  {selectedCategory ? selectedCategory.replace(/_/g, " ") : "All Emails"}
                </span>
                <span className="font-mono text-[10px] text-zinc-600">
                  {emails.length} result{emails.length !== 1 ? "s" : ""}
                </span>
              </div>
            </div>
            <EmailTable emails={emails} loading={loadingEmails} />
          </div>
        </main>
      </div>
    </div>
  );
}
