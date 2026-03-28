import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, Briefcase, Trophy, Upload } from "lucide-react";
import { getCandidates, getJobs } from "../services/api";

function StatCard({ icon: Icon, label, value, color, to }) {
  return (
    <Link
      to={to}
      className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4 hover:shadow-md transition-shadow"
    >
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-800">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const [candidates, setCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(true);

  useEffect(() => {
    Promise.all([getCandidates(), getJobs()])
      .then(([c, j]) => {
        setCandidates(c.data);
        setJobs(j.data);
        setBackendOnline(true);
      })
      .catch(() => {
        setBackendOnline(false);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">HR Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">
          AI-powered resume filtration and candidate ranking
        </p>
      </div>

      {/* Backend offline banner */}
      {!backendOnline && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <span className="text-red-500 text-lg">⚠️</span>
          <div>
            <p className="font-semibold text-red-700">Backend is not running</p>
            <p className="text-sm text-red-600 mt-0.5">
              Open a new terminal and run:
            </p>
            <code className="block mt-1 text-xs bg-red-100 text-red-800 px-3 py-1.5 rounded font-mono">
              cd ats-app/backend &nbsp;→&nbsp; venv\Scripts\activate &nbsp;→&nbsp; uvicorn main:app --reload
            </code>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={Users}
          label="Total Candidates"
          value={loading ? "—" : candidates.length}
          color="bg-blue-500"
          to="/upload"
        />
        <StatCard
          icon={Briefcase}
          label="Job Postings"
          value={loading ? "—" : jobs.length}
          color="bg-purple-500"
          to="/job"
        />
        <StatCard
          icon={Trophy}
          label="Rankings Run"
          value={loading ? "—" : jobs.length}
          color="bg-amber-500"
          to="/ranking"
        />
        <StatCard
          icon={Upload}
          label="Upload Resumes"
          value="+"
          color="bg-green-500"
          to="/upload"
        />
      </div>

      {/* Recent candidates */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Recent Candidates</h2>
          <Link to="/upload" className="text-sm text-blue-600 hover:underline">
            Upload more →
          </Link>
        </div>
        {loading ? (
          <p className="text-gray-400 text-sm">Loading...</p>
        ) : candidates.length === 0 ? (
          <p className="text-gray-400 text-sm">
            No candidates yet.{" "}
            <Link to="/upload" className="text-blue-600 hover:underline">
              Upload resumes
            </Link>{" "}
            to get started.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b">
                  <th className="pb-2 font-medium">Name</th>
                  <th className="pb-2 font-medium">Email</th>
                  <th className="pb-2 font-medium">Experience</th>
                  <th className="pb-2 font-medium">Skills</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {candidates.slice(0, 8).map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="py-2.5">
                      <Link
                        to={`/candidates/${c.id}`}
                        className="font-medium text-blue-600 hover:underline"
                      >
                        {c.name || "Unknown"}
                      </Link>
                    </td>
                    <td className="py-2.5 text-gray-600">{c.email || "—"}</td>
                    <td className="py-2.5 text-gray-600">
                      {c.experience_years} yrs
                    </td>
                    <td className="py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {(c.skills || []).slice(0, 3).map((s) => (
                          <span
                            key={s}
                            className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full"
                          >
                            {s}
                          </span>
                        ))}
                        {c.skills?.length > 3 && (
                          <span className="text-gray-400 text-xs">
                            +{c.skills.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent jobs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-800">Recent Job Postings</h2>
          <Link to="/job" className="text-sm text-blue-600 hover:underline">
            Add job →
          </Link>
        </div>
        {loading ? (
          <p className="text-gray-400 text-sm">Loading...</p>
        ) : jobs.length === 0 ? (
          <p className="text-gray-400 text-sm">
            No jobs yet.{" "}
            <Link to="/job" className="text-blue-600 hover:underline">
              Create a job description
            </Link>
            .
          </p>
        ) : (
          <div className="space-y-3">
            {jobs.slice(0, 5).map((j) => (
              <div
                key={j.id}
                className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
              >
                <div>
                  <p className="font-medium text-gray-800">{j.job_title}</p>
                  <p className="text-xs text-gray-500">
                    Min {j.min_experience} yrs · {j.required_skills?.length || 0} skills required
                  </p>
                </div>
                <Link
                  to={`/ranking?job_id=${j.id}`}
                  className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700"
                >
                  View Rankings
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
