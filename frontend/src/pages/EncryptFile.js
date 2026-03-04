import React, { useState } from "react";

export default function EncryptFile() {
  const [file, setFile] = useState(null);
  const [recipientCert, setRecipientCert] = useState("");
  const [response, setResponse] = useState("");
  const [bundle, setBundle] = useState(null);

  const downloadBundle = () => {
    if (!bundle) return;
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = (bundle.filename || "encrypted") + ".sealproof.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResponse("");
    setBundle(null);
    if (!file || !recipientCert.trim()) {
      setResponse("File and recipient certificate are required.");
      return;
    }

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("recipientCertificate", recipientCert);

      const res = await fetch("http://localhost:5000/api/crypto/encrypt", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Encryption failed");
      setBundle(data.bundle);
      setResponse(data.msg);
    } catch (err) {
      setResponse(err.message);
    }
  };

  return (
    <>
      <h2>Encrypt File (Hybrid Encryption)</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>File to Encrypt:</label>
          <input type="file" onChange={(e) => setFile(e.target.files[0])} />
        </div>
        <div className="form-group">
          <label>Recipient Certificate (PEM):</label>
          <textarea
            rows={6}
            value={recipientCert}
            onChange={(e) => setRecipientCert(e.target.value)}
            placeholder="Paste recipient certificate.pem here"
          />
        </div>
        <button className="btn btn-primary" type="submit">
          Encrypt
        </button>
      </form>

      {response && <pre className="response-box">{response}</pre>}

      {bundle && (
        <div style={{ marginTop: "1rem" }}>
          <button className="btn btn-secondary" onClick={downloadBundle}>
            ⬇ Download Encrypted Bundle (.json)
          </button>
          <pre className="response-box" style={{ marginTop: "0.75rem" }}>
            {JSON.stringify(bundle, null, 2)}
          </pre>
        </div>
      )}
    </>
  );
}
