import React, { useState } from "react";

export default function SecureMessage() {
  const [recipientEmail, setRecipientEmail] = useState("");
  const [plaintext, setPlaintext] = useState("Hello! This is a forward-secrecy demo message.");
  const [senderPass, setSenderPass] = useState("");
  const [recipientPass, setRecipientPass] = useState("");
  const [messageId, setMessageId] = useState("");
  const [verifyPass, setVerifyPass] = useState("");
  const [response, setResponse] = useState("");
  const [decrypted, setDecrypted] = useState("");

  const send = async (e) => {
    e.preventDefault();
    setResponse("");
    setDecrypted("");

    try {
      const res = await fetch("http://localhost:5000/api/secure/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          recipientEmail,
          plaintext,
          senderKeystorePassword: senderPass,
          recipientKeystorePassword: recipientPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Send failed");
      setMessageId(data.messageId);
      setResponse("Created messageId: " + data.messageId);
    } catch (err) {
      setResponse(err.message);
    }
  };

  const verifyDecrypt = async (e) => {
    e.preventDefault();
    setResponse("");
    setDecrypted("");
    try {
      const res = await fetch("http://localhost:5000/api/secure/verify-decrypt", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          messageId,
          recipientKeystorePassword: verifyPass,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Verify/decrypt failed");
      setResponse(data.msg);
      setDecrypted(data.plaintext);
    } catch (err) {
      setResponse(err.message);
    }
  };

  return (
    <>
      <h2>Secure Message (Forward Secrecy Demo)</h2>

      <div style={{ textAlign: "left", fontSize: ".9rem", opacity: 0.9, marginBottom: "0.75rem" }}>
        This feature demonstrates <b>forward secrecy</b> using ephemeral ECDH + AES-GCM and includes
        replay protection and a signature to mitigate MITM. For coursework demo, the server requires
        both users’ keystore passwords to simulate the full workflow.
      </div>

      <form onSubmit={send}>
        <div className="form-group">
          <label>Recipient Email:</label>
          <input value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} placeholder="recipient@example.com" />
        </div>
        <div className="form-group">
          <label>Plaintext:</label>
          <textarea rows={3} value={plaintext} onChange={(e) => setPlaintext(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Your Keystore Password:</label>
          <input type="password" value={senderPass} onChange={(e) => setSenderPass(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Recipient Keystore Password (demo):</label>
          <input type="password" value={recipientPass} onChange={(e) => setRecipientPass(e.target.value)} />
        </div>
        <button className="btn btn-primary" type="submit">Send Secure Message</button>
      </form>

      <hr style={{ margin: "1rem 0", border: 0, borderTop: "1px solid rgba(0,0,0,.12)" }} />

      <form onSubmit={verifyDecrypt}>
        <div className="form-group">
          <label>Message ID:</label>
          <input value={messageId} onChange={(e) => setMessageId(e.target.value)} placeholder="Paste messageId here" />
        </div>
        <div className="form-group">
          <label>Recipient Keystore Password:</label>
          <input type="password" value={verifyPass} onChange={(e) => setVerifyPass(e.target.value)} />
        </div>
        <button className="btn btn-secondary" type="submit">Verify & Decrypt</button>
      </form>

      {response && <pre className="response-box">{response}</pre>}
      {decrypted && <pre className="response-box">Decrypted: {decrypted}</pre>}
    </>
  );
}
