// import React, { useState } from "react";

// export default function VerifyDocument() {
//   const [file, setFile] = useState(null);
//   const [signature, setSignature] = useState("");
//   const [certificate, setCertificate] = useState("");
//   const [response, setResponse] = useState("");

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setResponse("");
//     if (!file || !signature || !certificate) {
//       setResponse("All fields are required.");
//       return;
//     }

//     const form = new FormData();
//     form.append("file", file);
//     form.append("signature", signature);
//     form.append("certificate", certificate);

//     try {
//       const res = await fetch(
//         "http://localhost:5000/api/documents/verify",
//         {
//           method: "POST",
//           headers: {
//             Authorization: Bearer ${localStorage.getItem("token")},
//           },
//           body: form,
//         }
//       );
//       const data = await res.json();
//       if (!res.ok) throw new Error(data.msg || "Verification failed");
//       setResponse(data.msg);
//     } catch (err) {
//       setResponse(err.message);
//     }
//   };

//   return (
//     <>
//       <h2>Verify Document</h2>
//       <form onSubmit={handleSubmit}>
//         <div className="form-group">
//           <label>File to Verify:</label>
//           <input type="file" onChange={(e) => setFile(e.target.files[0])} />
//         </div>
//         <div className="form-group">
//           <label>Signature (base64):</label>
//           <textarea
//             rows="4"
//             value={signature}
//             onChange={(e) => setSignature(e.target.value)}
//           />
//         </div>
//         <div className="form-group">
//           <label>Certificate (PEM):</label>
//           <textarea
//             rows="6"
//             value={certificate}
//             onChange={(e) => setCertificate(e.target.value)}
//           />
//         </div>
//         <button type="submit" className="btn btn-primary">
//           Verify
//         </button>
//       </form>
//       {response && <pre className="response-box">{response}</pre>}
//     </>
//   );
// }


import React, { useState } from "react";

export default function VerifyDocument() {
  const [file, setFile] = useState(null);
  const [signature, setSignature] = useState("");
  const [certificate, setCertificate] = useState("");
  const [response, setResponse] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResponse("");
    if (!file || !signature.trim() || !certificate.trim()) {
      setResponse("All fields are required.");
      return;
    }

    const form = new FormData();
    form.append("file", file);
    form.append("signature", signature);
    form.append("certificate", certificate);

    try {
      const res = await fetch(
        "http://localhost:5000/api/documents/verify",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: form,
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Verification failed");
      setResponse(data.msg);
    } catch (err) {
      setResponse(err.message);
    }
  };

  return (
    <>
      <h2>Verify Document</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>File to Verify:</label>
          <input
            type="file"
            onChange={(e) => setFile(e.target.files[0])}
          />
        </div>
        <div className="form-group">
          <label>Signature (base64):</label>
          <textarea
            rows="4"
            value={signature}
            onChange={(e) => setSignature(e.target.value)}
            placeholder="Paste the signature here"
          />
        </div>
        <div className="form-group">
          <label>Certificate (PEM):</label>
          <textarea
            rows="6"
            value={certificate}
            onChange={(e) => setCertificate(e.target.value)}
            placeholder="Paste the PEM certificate here"
          />
        </div>
        <button type="submit" className="btn btn-primary">
          Verify
        </button>
      </form>
      {response && <pre className="response-box">{response}</pre>}
    </>
  );
}
