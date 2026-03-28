import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import UploadResumes from "./pages/UploadResumes";
import JobDescriptionPage from "./pages/JobDescriptionPage";
import CandidateRanking from "./pages/CandidateRanking";
import CandidateDetail from "./pages/CandidateDetail";

export default function App() {
  return (
    <>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="upload" element={<UploadResumes />} />
          <Route path="job" element={<JobDescriptionPage />} />
          <Route path="ranking" element={<CandidateRanking />} />
          <Route path="candidates/:id" element={<CandidateDetail />} />
        </Route>
      </Routes>
    </>
  );
}
