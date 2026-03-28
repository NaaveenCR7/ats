import React, { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, FileText, CheckCircle, XCircle, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { uploadResumes } from "../services/api";
import SkillTag from "../components/SkillTag";

export default function UploadResumes() {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState([]);

  const onDrop = useCallback((accepted) => {
    setFiles((prev) => [...prev, ...accepted]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
    multiple: true,
  });

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (!files.length) return toast.error("Please select at least one file.");
    setUploading(true);
    setProgress(0);
    setResults([]);
    try {
      const res = await uploadResumes(files, setProgress);
      setResults(res.data.results);
      const success = res.data.results.filter((r) => r.status === "success").length;
      toast.success(`${success} resume(s) uploaded and parsed successfully.`);
      setFiles([]);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Upload Resumes</h1>
        <p className="text-gray-500 text-sm mt-1">
          Upload PDF or DOCX files. The system will automatically parse and extract candidate information.
        </p>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
          isDragActive
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 hover:border-blue-400 bg-white"
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-600 font-medium">
          {isDragActive ? "Drop files here..." : "Drag & drop resumes here"}
        </p>
        <p className="text-gray-400 text-sm mt-1">or click to browse — PDF, DOCX supported</p>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-2">
          <p className="text-sm font-medium text-gray-700 mb-2">
            {files.length} file(s) selected
          </p>
          {files.map((f, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-2.5 rounded-lg bg-gray-50"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-500" />
                <span className="text-sm text-gray-700">{f.name}</span>
                <span className="text-xs text-gray-400">
                  ({(f.size / 1024).toFixed(1)} KB)
                </span>
              </div>
              <button
                onClick={() => removeFile(i)}
                className="text-gray-400 hover:text-red-500"
              >
                <XCircle className="w-4 h-4" />
              </button>
            </div>
          ))}

          {/* Progress */}
          {uploading && (
            <div className="mt-2">
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">{progress}% uploaded</p>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={uploading}
            className="mt-2 w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Processing...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" /> Upload & Parse
              </>
            )}
          </button>
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-semibold text-gray-800">Parsing Results</h2>
          {results.map((r, i) => (
            <div
              key={i}
              className={`bg-white rounded-xl border shadow-sm p-4 ${
                r.status === "success" ? "border-green-200" : "border-red-200"
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                {r.status === "success" ? (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-500" />
                )}
                <span className="font-medium text-gray-800">{r.filename}</span>
              </div>
              {r.status === "success" ? (
                <div className="text-sm text-gray-600 space-y-1 ml-7">
                  <p>
                    <span className="font-medium">Name:</span> {r.name || "Not detected"}
                  </p>
                  <p>
                    <span className="font-medium">Email:</span> {r.email || "Not detected"}
                  </p>
                  <p>
                    <span className="font-medium">Experience:</span>{" "}
                    {r.experience_years} years
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(r.skills || []).map((s) => (
                      <SkillTag key={s} skill={s} />
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-red-600 ml-7">{r.detail}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
