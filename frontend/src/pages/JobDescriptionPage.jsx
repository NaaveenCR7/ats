import React, { useState, useEffect } from "react";
import { Briefcase, Plus, ChevronDown, ChevronUp } from "lucide-react";
import toast from "react-hot-toast";
import { createJob, getJobs } from "../services/api";

export default function JobDescriptionPage() {
  const [form, setForm] = useState({
    job_title: "",
    job_description: "",
    required_skills: "",
    min_experience: 0,
  });
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const fetchJobs = () =>
    getJobs()
      .then((r) => setJobs(r.data))
      .catch(console.error);

  useEffect(() => {
    fetchJobs();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.job_title || !form.job_description)
      return toast.error("Job title and description are required.");

    setLoading(true);
    try {
      const skills = form.required_skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await createJob({ ...form, required_skills: skills });
      toast.success("Job description saved.");
      setForm({ job_title: "", job_description: "", required_skills: "", min_experience: 0 });
      fetchJobs();
    } catch (err) {
      const msg =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        (typeof err.response?.data === "string" ? err.response.data : null) ||
        err.message ||
        "Failed to save job.";
      console.error("Save job error:", err.response?.data || err);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Job Description</h1>
        <p className="text-gray-500 text-sm mt-1">
          Define the role requirements. The AI will use this to rank candidates.
        </p>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Job Title *
            </label>
            <input
              type="text"
              value={form.job_title}
              onChange={(e) => setForm({ ...form, job_title: e.target.value })}
              placeholder="e.g. Senior Python Developer"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Minimum Experience (years)
            </label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={form.min_experience}
              onChange={(e) =>
                setForm({ ...form, min_experience: parseFloat(e.target.value) || 0 })
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Required Skills (comma-separated)
          </label>
          <input
            type="text"
            value={form.required_skills}
            onChange={(e) => setForm({ ...form, required_skills: e.target.value })}
            placeholder="e.g. Python, FastAPI, PostgreSQL, Docker"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Job Description *
          </label>
          <textarea
            rows={6}
            value={form.job_description}
            onChange={(e) => setForm({ ...form, job_description: e.target.value })}
            placeholder="Describe the role, responsibilities, and requirements..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
        >
          <Plus className="w-4 h-4" />
          {loading ? "Saving..." : "Save Job Description"}
        </button>
      </form>

      {/* Existing jobs */}
      {jobs.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-800">Saved Job Descriptions</h2>
          {jobs.map((j) => (
            <div
              key={j.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden"
            >
              <button
                onClick={() => setExpanded(expanded === j.id ? null : j.id)}
                className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50"
              >
                <div className="flex items-center gap-3">
                  <Briefcase className="w-5 h-5 text-blue-500" />
                  <div>
                    <p className="font-medium text-gray-800">{j.job_title}</p>
                    <p className="text-xs text-gray-500">
                      Min {j.min_experience} yrs · {j.required_skills?.length || 0} skills
                    </p>
                  </div>
                </div>
                {expanded === j.id ? (
                  <ChevronUp className="w-4 h-4 text-gray-400" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                )}
              </button>
              {expanded === j.id && (
                <div className="px-4 pb-4 border-t border-gray-100 pt-3 space-y-2 text-sm text-gray-600">
                  <p>{j.job_description}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(j.required_skills || []).map((s) => (
                      <span
                        key={s}
                        className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded-full border border-blue-200"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
