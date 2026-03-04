import React, { useState } from "react";

export default function RevokeCertificate() {
  const [reason, setReason] = useState("Lost device / suspected compromise");
  const [response, setResponse] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResponse("");
    try {
      const res = await fetch("http://localhost:5000/api/pki/revoke", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Revocation failed");
      setResponse(JSON.stringify(data, null, 2));
    } catch (err) {
      setResponse(err.message);
    }
  };

  return (
    <>
      <h2>Revoke My Certificate</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Reason:</label>
          <input value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <button className="btn btn-secondary" type="submit">
          Revoke
        </button>
      </form>
      {response && <pre className="response-box">{response}</pre>}
    </>
  );
}
