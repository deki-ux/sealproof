// src/pages/SignAndUpload.js
import React, { useState, useEffect } from "react";
// Signing is performed server-side using the user's PKCS#12 keystore (password-protected)

export default function SignAndUpload() {
  const [file, setFile] = useState(null);
  const [keystorePassword, setKeystorePassword] = useState("");
  const [response, setResponse] = useState("");
  const [userDocs, setUserDocs] = useState([]);

  // Store signature + certificate so user can copy/paste into Verify page
  const [signature, setSignature] = useState("");
  const [certificate, setCertificate] = useState("");

  // Fetch user documents
  useEffect(() => {
    const fetchDocs = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;

      try {
        const res = await fetch(
          "http://localhost:5000/api/documents/user-documents",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.ok) setUserDocs(await res.json());
      } catch {
        // ignore
      }
    };

    fetchDocs();
  }, []);

  const handleFileChange = (e) => setFile(e.target.files?.[0] || null);

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      alert("Copied!");
    } catch {
      alert("Copy failed. Please copy manually.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // reset UI
    setResponse("");
    setSignature("");
    setCertificate("");

    if (!file || !keystorePassword) {
      setResponse("File and keystore password are required.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setResponse("You are not logged in. Please log in again.");
      return;
    }

    try {
      // 1) Sign (server-side)
      const signForm = new FormData();
      signForm.append("file", file);
      signForm.append("keystorePassword", keystorePassword);

      const signRes = await fetch("http://localhost:5000/api/crypto/sign", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: signForm,
      });

      const signData = await signRes.json().catch(() => ({}));
      if (!signRes.ok) throw new Error(signData.msg || "Signing failed");

      // Show copy/paste values (these will appear in the two textareas)
      setSignature(signData.signature || "");
      setCertificate(signData.certificate || "");

      // 2) Upload signed doc + metadata for storage
      const uploadForm = new FormData();
      uploadForm.append("file", file);
      uploadForm.append("signature", signData.signature || "");
      uploadForm.append("certificate", signData.certificate || "");

      const upRes = await fetch(
        "http://localhost:5000/api/documents/upload-signed",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: uploadForm,
        }
      );

      const upData = await upRes.json().catch(() => ({}));
      if (!upRes.ok) throw new Error(upData.msg || "Upload failed");

      // ✅ Keep response clean (no long signature/certificate inside JSON)
      setResponse(
        `✅ Signed and uploaded successfully.\nSaved as: ${upData.filename || "(unknown)"}\n\nNow go to Verify and paste the Signature + Certificate from below.`
      );

      // Refresh user docs
      const docsRes = await fetch(
        "http://localhost:5000/api/documents/user-documents",
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (docsRes.ok) setUserDocs(await docsRes.json());
    } catch (err) {
      setResponse(err?.message || "Something went wrong");
    }
  };

  return (
    <div className="page-center">
      <div className="container">
        <h2>Sign & Upload Document</h2>

        {/* User's uploaded files */}
        {userDocs.length > 0 && (
          <div style={{ marginBottom: "2em" }}>
            <h3>Your Uploaded Files</h3>
            <table className="user-docs-table">
              <thead>
                <tr>
                  <th>Filename</th>
                  <th>Uploaded At</th>
                </tr>
              </thead>
              <tbody>
                {userDocs.map((doc) => (
                  <tr key={doc._id}>
                    <td>{doc.filename}</td>
                    <td>{new Date(doc.signedAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Keystore Password:</label>
            <input
              type="password"
              value={keystorePassword}
              onChange={(e) => setKeystorePassword(e.target.value)}
              placeholder="Same password used during registration"
              required
            />
          </div>

          <div className="form-group">
            <label>Select File to Sign:</label>
            <input type="file" onChange={handleFileChange} />
          </div>

          <button type="submit" className="btn btn-primary">
            Sign & Upload
          </button>
        </form>

        {/* Signature + Certificate copy boxes */}
        {signature && (
          <div className="form-group" style={{ marginTop: "1.5em" }}>
            <label>Signature (base64):</label>
            <textarea
              value={signature}
              readOnly
              rows={4}
              style={{ width: "100%", wordBreak: "break-all" }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: "0.5em" }}
              onClick={() => copyToClipboard(signature)}
            >
              Copy Signature
            </button>
          </div>
        )}

        {certificate && (
          <div className="form-group" style={{ marginTop: "1.5em" }}>
            <label>Certificate (PEM):</label>
            <textarea
              value={certificate}
              readOnly
              rows={10}
              style={{ width: "100%", whiteSpace: "pre-wrap" }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: "0.5em" }}
              onClick={() => copyToClipboard(certificate)}
            >
              Copy Certificate
            </button>
          </div>
        )}

        {/* Clean response box */}
        {response && (
          <pre
            className="response-box"
            style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}
          >
            {response}
          </pre>
        )}
      </div>
    </div>
  );
}