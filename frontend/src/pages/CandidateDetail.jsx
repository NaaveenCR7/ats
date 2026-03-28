import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, User, Mail, Phone, Briefcase, GraduationCap } from "lucide-react";
import { getCandidate } from "../services/api";
import SkillTag from "../components/SkillTag";

export default function CandidateDetail() {
  const { id } = useParams();
  const [candidate, setCandidate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getCandidate(id)
      .then((r) => setCandidate(r.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  if (loading)
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        Loading...
      </div>
    );

  if (!candidate)
    return (
      <div className="text-center py-12 text-gray-400">
        Candidate not found.{" "}
        <Link to="/dashboard" className="text-blue-600 hover:underline">
          Go back
        </Link>
      </div>
    );

  return (
    <div className="space-y-6 max-w-3xl">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      {/* Header card */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center">
            <User className="w-7 h-7 text-blue-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {candidate.name || "Unknown Candidate"}
            </h1>
            <p className="text-gray-500 text-sm">Candidate #{candidate.id}</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2 text-gray-600">
            <Mail className="w-4 h-4 text-gray-400" />
            {candidate.email || "No email"}
          </div>
          <div className="flex items-center gap-2 text-gray-600">
            <Phone className="w-4 h-4 text-gray-400" />
            {candidate.phone || "No phone"}
          </div>
          <div className="flex items-center gap-2 text-gray-600">
            <Briefcase className="w-4 h-4 text-gray-400" />
            {candidate.experience_years} years of experience
          </div>
          <div className="flex items-center gap-2 text-gray-600">
            <GraduationCap className="w-4 h-4 text-gray-400" />
            {candidate.education || "Education not detected"}
          </div>
        </div>
      </div>

      {/* Skills */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-semibold text-gray-800 mb-3">Skills</h2>
        {candidate.skills?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {candidate.skills.map((s) => (
              <SkillTag key={s} skill={s} />
            ))}
          </div>
        ) : (
          <p className="text-gray-400 text-sm">No skills detected.</p>
        )}
      </div>

      {/* Resumes */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <h2 className="font-semibold text-gray-800 mb-3">Uploaded Resumes</h2>
        {candidate.resumes?.length > 0 ? (
          <ul className="space-y-2">
            {candidate.resumes.map((r) => (
              <li
                key={r.id}
                className="flex items-center gap-2 text-sm text-gray-600 p-2 rounded-lg bg-gray-50"
              >
                <span className="text-blue-500">📄</span>
                {r.original_filename}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-gray-400 text-sm">No resumes on file.</p>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Link
          to="/ranking"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          View Rankings
        </Link>
        <Link
          to="/upload"
          className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
        >
          Upload More Resumes
        </Link>
      </div>
    </div>
  );
}
