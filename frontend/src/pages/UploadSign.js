// src/pages/UploadSign.js
import React, { useState } from "react";
import axios from "axios";

function UploadSign() {
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState("");
  const [signature, setSignature] = useState("");
  const [sigFile, setSigFile] = useState("");
  const [docFile, setDocFile] = useState("");

  const handleSign = async (e) => {
    e.preventDefault();
    setMsg("");
    setSignature(""); setSigFile(""); setDocFile("");
    const username = localStorage.getItem("username");
    if (!username) return setMsg("Please login first.");

    const formData = new FormData();
    formData.append("username", username);
    formData.append("document", file);

    try {
      const res = await axios.post("http://localhost:5000/api/sign", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      setSignature(res.data.signature);
      setSigFile(res.data.signatureFile);
      setDocFile(res.data.documentFile);
      setMsg("Document signed successfully!");
    } catch (err) {
      setMsg(err.response?.data?.error || "Signing failed.");
    }
  };

  return (
    <div>
      <h2>Upload & Sign Document</h2>
      <form onSubmit={handleSign}>
        <input type="file" required onChange={e=>setFile(e.target.files[0])} /><br/>
        <button type="submit">Sign Document</button>
      </form>
      <div style={{ color: "green" }}>{msg}</div>
      {signature && (
        <div>
          <h4>Base64 Signature:</h4>
          <textarea rows={5} cols={60} value={signature} readOnly /><br/>
          <a
            href={`http://localhost:5000/uploads/${sigFile}`}
            download={sigFile}
          >Download Signature File</a><br/>
          <a
            href={`http://localhost:5000/uploads/${docFile}`}
            download={docFile}
          >Download Signed Document</a>
        </div>
      )}
    </div>
  );
}

export default UploadSign;
