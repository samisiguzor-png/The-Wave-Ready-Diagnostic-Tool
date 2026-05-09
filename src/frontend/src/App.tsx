import React, { useEffect, useState } from "react";

interface ScoredIssue {
  number: number;
  title: string;
  points: number;
  readiness: "Bronze" | "Silver" | "Gold";
  gaps: string[];
}

const BADGE: Record<string, string> = {
  Gold: "bg-yellow-400 text-yellow-900",
  Silver: "bg-gray-300 text-gray-800",
  Bronze: "bg-orange-400 text-orange-900",
};

export default function App() {
  const [issues, setIssues] = useState<ScoredIssue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/audit")
      .then((r) => r.json())
      .then((data) => { setIssues(data); setLoading(false); });
  }, []);

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <h1 className="text-3xl font-bold mb-2">🌊 Wave-Ready Dashboard</h1>
      <p className="text-gray-400 mb-6">Backlog readiness audit for your Drips Wave</p>

      {loading ? (
        <p className="text-gray-500">Loading issues…</p>
      ) : (
        <div className="grid gap-4">
          {issues.map((issue) => (
            <div key={issue.number} className="bg-gray-900 rounded-xl p-4 flex items-start gap-4">
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${BADGE[issue.readiness]}`}>
                {issue.readiness}
              </span>
              <div className="flex-1">
                <p className="font-semibold">#{issue.number} {issue.title}</p>
                {issue.gaps.length > 0 && (
                  <ul className="mt-1 text-sm text-red-400 list-disc list-inside">
                    {issue.gaps.map((g) => <li key={g}>{g}</li>)}
                  </ul>
                )}
              </div>
              <span className="text-lg font-bold text-indigo-400">{issue.points} pts</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
