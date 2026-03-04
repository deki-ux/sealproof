import React, { useEffect, useState } from "react";
import "./MyFiles.css";

function MyFiles() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    fetch("http://localhost:5000/api/documents/user-documents", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch files");
        return res.json();
      })
      .then((data) => {        setFiles(data || []);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  const handleView = (file) => setSelectedFile(file);

  if (loading) return <div className="loading">Loading your files…</div>;
  if (error) return <div className="error">Error: {error}</div>;

  return (
    <div className="myfiles-container">
      <h2 className="page-title">My Uploaded Files</h2>

      {files.length === 0 ? (
        <div className="no-files">No files uploaded yet.</div>
      ) : (
        <table className="file-table">
          <thead>
            <tr>
              <th>File Name</th>
              <th>Uploaded At</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {files.map((file) => (
              <tr key={file._id}>
                <td>{file.filename}</td>
                <td>
                  {file.signedAt
                    ? new Date(file.signedAt).toLocaleString()
                    : "-"}
                </td>
                <td>
                  <a
                    href={`http://localhost:5000/uploads/${encodeURIComponent(
                      file.filename
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="download-link"
                  >
                    Download
                  </a>
                  <button
                    onClick={() => handleView(file)}
                    className="view-button"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {selectedFile && (
        <div className="preview-area">
          <h3>Preview: {selectedFile.filename}</h3>
          <iframe
            src={`http://localhost:5000/uploads/${encodeURIComponent(
              selectedFile.filename
            )}`}
            title="File Preview"
          />

          <div className="signature">
            <h4>Digital Signature</h4>
            <textarea readOnly value={selectedFile.signature} />
          </div>

          <div className="certificate">
            <h4>Certificate</h4>
            <textarea readOnly value={selectedFile.certificate} />
          </div>
        </div>
      )}
    </div>
  );
}

export default MyFiles;
