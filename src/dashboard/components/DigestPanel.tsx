import React, { useState } from "react";
import { generateDigest } from "../api/client";

export default function DigestPanel() {
  const [digest, setDigest] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateDigest();
      setDigest(result.content);
    } catch (err: any) {
      setError(err.message || "Failed to generate digest");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (digest) {
      navigator.clipboard.writeText(digest);
    }
  };

  return (
    <div className="animate-in" style={{ animationDelay: "200ms" }}>
      {/* Toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 rounded-lg
          bg-surface-200/40 border border-surface-300/50 hover:bg-surface-200/70
          transition-all duration-200 group"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-ember-500/12 flex items-center justify-center">
            <span className="text-ember-400 text-sm">◈</span>
          </div>
          <div className="text-left">
            <span className="text-[13px] font-body text-zinc-200 block">Daily Digest</span>
            <span className="font-mono text-[10px] text-zinc-500">AI-generated summary of today's pipeline</span>
          </div>
        </div>
        <span className={`text-zinc-500 text-xs transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}>
          ▼
        </span>
      </button>

      {/* Expanded panel */}
      {isOpen && (
        <div className="row-expand mt-2 bg-surface-200/30 rounded-lg border border-surface-300/50 overflow-hidden">
          <div className="p-5">
            {/* Generate button */}
            <div className="flex items-center gap-3 mb-4">
              <button
                onClick={handleGenerate}
                disabled={loading}
                className={`
                  px-4 py-2 rounded-md font-mono text-xs tracking-wider uppercase
                  transition-all duration-200
                  ${loading
                    ? "bg-surface-300 text-zinc-500 cursor-wait"
                    : "bg-ember-500/15 text-ember-400 border border-ember-500/30 hover:bg-ember-500/25 glow-ember"
                  }
                `}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="w-3 h-3 border border-t-transparent border-ember-400 rounded-full animate-spin" />
                    Generating...
                  </span>
                ) : (
                  "Generate Digest"
                )}
              </button>
              {digest && (
                <button
                  onClick={handleCopy}
                  className="px-3 py-2 rounded-md font-mono text-[10px] tracking-wider uppercase
                    text-zinc-500 border border-surface-400 hover:text-zinc-300 hover:border-zinc-500
                    transition-all duration-200"
                >
                  Copy
                </button>
              )}
            </div>

            {/* Error */}
            {error && (
              <div className="px-4 py-3 rounded-md bg-signal-red/8 border border-signal-red/20 mb-4">
                <span className="text-signal-red text-xs font-mono">{error}</span>
              </div>
            )}

            {/* Digest content */}
            {digest && (
              <div className="bg-surface-100 rounded-lg border border-surface-300 p-5 max-h-[500px] overflow-y-auto">
                <pre className="whitespace-pre-wrap text-[13px] text-zinc-300 font-body leading-relaxed">
                  {digest}
                </pre>
              </div>
            )}

            {!digest && !loading && !error && (
              <div className="text-center py-8">
                <span className="text-zinc-600 font-mono text-xs">Click "Generate Digest" to create today's summary</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
