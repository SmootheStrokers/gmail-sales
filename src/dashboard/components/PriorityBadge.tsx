import React from "react";

interface PriorityBadgeProps {
  priority: number;
  size?: "sm" | "md" | "lg";
}

export default function PriorityBadge({ priority, size = "md" }: PriorityBadgeProps) {
  const getColor = () => {
    if (priority >= 8) return { bg: "bg-signal-red/15", text: "text-signal-red", border: "border-signal-red/30", glow: "shadow-[0_0_8px_rgba(255,59,92,0.2)]" };
    if (priority >= 5) return { bg: "bg-signal-yellow/12", text: "text-signal-yellow", border: "border-signal-yellow/25", glow: "shadow-[0_0_8px_rgba(255,210,61,0.15)]" };
    return { bg: "bg-signal-green/10", text: "text-signal-green", border: "border-signal-green/20", glow: "" };
  };

  const sizeClasses = {
    sm: "w-6 h-6 text-[10px]",
    md: "w-8 h-8 text-xs",
    lg: "w-10 h-10 text-sm",
  };

  const colors = getColor();

  return (
    <div
      className={`
        ${sizeClasses[size]} ${colors.bg} ${colors.text} ${colors.border} ${colors.glow}
        rounded border font-mono font-semibold
        flex items-center justify-center
        transition-all duration-200
      `}
    >
      {priority}
    </div>
  );
}
