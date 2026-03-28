/**
 * Centralized API service using axios.
 * All requests proxy through /api → http://localhost:8000
 */
import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 60000,
});

// Intercept errors so we get clean messages
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (!err.response) {
      // Network error / backend not running
      err.message = "Cannot connect to backend. Make sure uvicorn is running on port 8000.";
    }
    return Promise.reject(err);
  }
);

// ── Resumes ──────────────────────────────────────────────────────────────────

/** Upload multiple resume files */
export const uploadResumes = (files, onProgress) => {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));
  return api.post("/upload-resumes", form, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (e) => onProgress && onProgress(Math.round((e.loaded * 100) / e.total)),
  });
};

/** List candidates with optional filters */
export const getCandidates = (params = {}) => api.get("/candidates", { params });

/** Get single candidate detail */
export const getCandidate = (id) => api.get(`/candidates/${id}`);

// ── Jobs ─────────────────────────────────────────────────────────────────────

/** Create a new job description */
export const createJob = (data) => api.post("/job-description", data);

/** List all job descriptions */
export const getJobs = () => api.get("/job-descriptions");

/** Get single job description */
export const getJob = (id) => api.get(`/job-descriptions/${id}`);

// ── Matching ─────────────────────────────────────────────────────────────────

/** Run matching for a job, returns top N ranked candidates */
export const matchResumes = (job_id, top_n = 10) =>
  api.post("/match-resumes", { job_id, top_n });

/** Get stored rankings for a job */
export const getRankings = (job_id, top_n = 10) =>
  api.get(`/rankings/${job_id}`, { params: { top_n } });

/** Export candidates as CSV or Excel */
export const getExportUrl = (job_id, format = "csv", top_n = 10) =>
  `/api/export/${job_id}?format=${format}&top_n=${top_n}`;
