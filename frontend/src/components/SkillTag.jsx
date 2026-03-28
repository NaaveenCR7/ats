import React from "react";

/** Small pill for a skill */
export default function SkillTag({ skill }) {
  return (
    <span className="inline-block bg-blue-50 text-blue-700 text-xs font-medium px-2 py-0.5 rounded-full border border-blue-200">
      {skill}
    </span>
  );
}
