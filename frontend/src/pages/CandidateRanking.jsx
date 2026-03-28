import React, { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Trophy,
  Play,
  Download,
  Search,
  Filter,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";
import { getJobs, matchResumes, getRankings, getExportUrl } from "../services/api";
import ScoreBadge from "../components/ScoreBadge";
import SkillTag from "../components/SkillTag";

export default function CandidateRanking() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(searchParams.get("job_id") || "");
  const [candidates, setCandidates] = useState([]);
  const [jobTitle, setJobTitle] = useState("");
  const [running, setRunning] = useState(false);
  const [search, setSearch] = useState("");
  const [filterSkill, setFilterSkill] = useState("");
  const [filterExp, setFilterExp] = useState("");

  useEffect(() => {
    getJobs()
      .then((r) => setJobs(r.data))
      .catch(console.error);
  }, []);

  // Auto-load rankings if job_id in URL
  useEffect(() => {
    if (selectedJob) {
      getRankings(selectedJob)
        .then((r) => {
          setCandidates(r.data.ranked_candidates || []);
          setJobTitle(r.data.job_title || "");
        })
        .catch(() => {});
    }
  }, [selectedJob]);

  const handleRun = async () => {
    if (!selectedJob) return toast.error("Select a job first.");
    setRunning(true);
    try {
      const res = await matchResumes(parseInt(selectedJob), 10);
      setCandidates(res.data.ranked_candidates || []);
      setJobTitle(res.data.job_title || "");
      toast.success(`Ranked ${res.data.total_candidates} candidates.`);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Matching failed.");
    } finally {
      setRunning(false);
    }
  };

  // Client-side filtering
  const filtered = candidates.filter((c) => {
    const matchSearch =
      !search ||
      (c.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.email || "").toLowerCase().includes(search.toLowerCase());
    const matchSkill =
      !filterSkill ||
      (c.skills || []).some((s) =>
        s.toLowerCase().includes(filterSkill.toLowerCase())
      );
    const matchExp =
      !filterExp || c.experience_years >= parseFloat(filterExp);
    return matchSearch && matchSkill && matchExp;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Candidate Ranking</h1>
        <p className="text-gray-500 text-sm mt-1">
          AI-powered ranking of candidates against a job description.
        </p>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-48">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Select Job
          </label>
          <select
            value={selectedJob}
            onChange={(e) => {
              setSelectedJob(e.target.value);
              setSearchParams({ job_id: e.target.value });
              setCandidates([]);
            }}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">-- Choose a job --</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.job_title}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleRun}
          disabled={running || !selectedJob}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
        >
          {running ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4" />
          )}
          {running ? "Running AI..." : "Run Matching"}
        </button>

        {candidates.length > 0 && (
          <div className="flex gap-2">
            <a
              href={getExportUrl(selectedJob, "csv")}
              className="flex items-center gap-1.5 border border-gray-300 text-gray-700 px-3 py-2 rounded-lg text-sm hover:bg-gray-50"
            >
              <Download className="w-4 h-4" /> CSV
            </a>
            <a
              href={getExportUrl(selectedJob, "excel")}
              className="flex items-center gap-1.5 border border-gray-300 text-gray-700 px-3 py-2 rounded-lg text-sm hover:bg-gray-50"
            >
              <Download className="w-4 h-4" /> Excel
            </a>
          </div>
        )}
      </div>

      {/* Filters */}
      {candidates.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Filter by skill..."
              value={filterSkill}
              onChange={(e) => setFilterSkill(e.target.value)}
              className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <input
            type="number"
            placeholder="Min experience (yrs)"
            value={filterExp}
            onChange={(e) => setFilterExp(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-44"
          />
        </div>
      )}

      {/* Results table */}
      {candidates.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span className="font-semibold text-gray-800">
              Top {candidates.length} Candidates — {jobTitle}
            </span>
            <span className="ml-auto text-sm text-gray-500">
              {filtered.length} shown
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
                <tr>
                  <th className="px-4 py-3 text-left">Rank</th>
                  <th className="px-4 py-3 text-left">Candidate</th>
                  <th className="px-4 py-3 text-left">Skills</th>
                  <th className="px-4 py-3 text-center">Skill Score</th>
                  <th className="px-4 py-3 text-center">Exp Score</th>
                  <th className="px-4 py-3 text-center">Edu Score</th>
                  <th className="px-4 py-3 text-center">Semantic</th>
                  <th className="px-4 py-3 text-center">Final Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((c) => (
                  <tr key={c.candidate_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold ${
                          c.rank === 1
                            ? "bg-amber-100 text-amber-700"
                            : c.rank === 2
                            ? "bg-gray-200 text-gray-700"
                            : c.rank === 3
                            ? "bg-orange-100 text-orange-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {c.rank}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/candidates/${c.candidate_id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {c.name || "Unknown"}
                      </Link>
                      <p className="text-xs text-gray-500">{c.email}</p>
                      <p className="text-xs text-gray-400">
                        {c.experience_years} yrs exp
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(c.skills || []).slice(0, 4).map((s) => (
                          <SkillTag key={s} skill={s} />
                        ))}
                        {c.skills?.length > 4 && (
                          <span className="text-gray-400 text-xs">
                            +{c.skills.length - 4}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <ScoreBadge score={c.skill_score} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <ScoreBadge score={c.experience_score} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <ScoreBadge score={c.education_score} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <ScoreBadge score={c.semantic_score} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-base font-bold text-gray-800">
                        {c.final_score?.toFixed(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!running && candidates.length === 0 && selectedJob && (
        <div className="text-center py-12 text-gray-400">
          <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>Click "Run Matching" to rank candidates for this job.</p>
        </div>
      )}
    </div>
  );
}
