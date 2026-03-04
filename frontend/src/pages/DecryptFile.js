import React, { useState } from "react";

export default function DecryptFile() {
  const [bundleText, setBundleText] = useState("");
  const [keystorePassword, setKeystorePassword] = useState("");
  const [response, setResponse] = useState("");
  const [out, setOut] = useState(null);

  const downloadDecrypted = () => {
    if (!out?.plaintextBase64) return;
    const bytes = Uint8Array.from(atob(out.plaintextBase64), (c) => c.charCodeAt(0));
    const blob = new Blob([bytes], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = out.filename || "decrypted.bin";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResponse("");
    setOut(null);
    if (!bundleText.trim() || !keystorePassword) {
      setResponse("Bundle JSON and keystore password are required.");
      return;
    }

    try {
      const res = await fetch("http://localhost:5000/api/crypto/decrypt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          keystorePassword,
          bundle: bundleText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Decryption failed");
      setOut(data);
      setResponse(data.msg);
    } catch (err) {
      setResponse(err.message);
    }
  };

  return (
    <>
      <h2>Decrypt Bundle</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Encrypted Bundle (JSON):</label>
          <textarea
            rows={8}
            value={bundleText}
            onChange={(e) => setBundleText(e.target.value)}
            placeholder="Paste the .sealproof.json content here"
          />
        </div>
        <div className="form-group">
          <label>Keystore Password:</label>
          <input
            type="password"
            value={keystorePassword}
            onChange={(e) => setKeystorePassword(e.target.value)}
            placeholder="Your registration password"
          />
        </div>
        <button className="btn btn-primary" type="submit">
          Decrypt
        </button>
      </form>

      {response && <pre className="response-box">{response}</pre>}

      {out?.plaintextBase64 && (
        <div style={{ marginTop: "1rem" }}>
          <button className="btn btn-secondary" onClick={downloadDecrypted}>
            ⬇ Download Decrypted File
          </button>
        </div>
      )}
    </>
  );
}
