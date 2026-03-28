import React from "react";

/** Color-coded score badge */
export default function ScoreBadge({ score }) {
  const s = parseFloat(score) || 0;
  const color =
    s >= 75 ? "bg-green-100 text-green-700" :
    s >= 50 ? "bg-yellow-100 text-yellow-700" :
    "bg-red-100 text-red-700";

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${color}`}>
      {s.toFixed(1)}%
    </span>
  );
}
