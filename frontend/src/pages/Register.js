// import React, { useState } from "react";
// import axios from "axios";

// function Register() {
//   const [form, setForm] = useState({ name: "", email: "", password: "" });
//   const [privateKey, setPrivateKey] = useState("");
//   const [certificate, setCertificate] = useState("");
//   const [response, setResponse] = useState("");

//   const handleChange = (e) =>
//     setForm({ ...form, [e.target.name]: e.target.value });

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setResponse("");
//     try {
//       const res = await axios.post(
//         "http://localhost:5000/api/auth/register",
//         form
//       );
//       setPrivateKey(res.data.privateKey);
//       setCertificate(res.data.certificate);
//       setResponse(
//         "Registration successful! Download and store your private key and certificate securely. They will not be shown again."
//       );
//     } catch (err) {
//       setResponse(err.response?.data?.msg || "Registration failed");
//     }
//   };

//   const downloadKey = (data, filename) => {
//     const blob = new Blob([data], { type: "application/x-pem-file" });
//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement("a");
//     a.href = url;
//     a.download = filename;
//     a.click();
//     window.URL.revokeObjectURL(url);
//   };

//   return (
//     <div>
//       <h2>Register</h2>
//       <form onSubmit={handleSubmit}>
//         <input
//           name="name"
//           placeholder="Name"
//           onChange={handleChange}
//           required
//         />
//         <br />
//         <input
//           name="email"
//           placeholder="Email"
//           onChange={handleChange}
//           required
//         />
//         <br />
//         <input
//           name="password"
//           type="password"
//           placeholder="Password"
//           onChange={handleChange}
//           required
//         />
//         <br />
//         <button type="submit">Register</button>
//       </form>
//       <p>{response}</p>
//       {privateKey && (
//         <>
//           <button onClick={() => downloadKey(privateKey, "private-key.pem")}>
//             Download Private Key
//           </button>
//           <br />
//           <button onClick={() => downloadKey(certificate, "certificate.pem")}>
//             Download Certificate
//           </button>
//         </>
//       )}
//     </div>
//   );
// }

// export default Register;

// src/pages/Register.js
import React, { useState } from "react";
import { Link } from "react-router-dom";

function validatePassword(password) {
  return {
    length: password.length >= 8,
    lower: /[a-z]/.test(password),
    upper: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
}

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [keystoreB64, setKeystoreB64] = useState("");
  const [certificate, setCertificate] = useState("");
  const [response, setResponse] = useState("");
  const [passwordTouched, setPasswordTouched] = useState(false);
  const passwordValid = validatePassword(password);
  const allValid = Object.values(passwordValid).every(Boolean);

  // Download helpers
  const downloadText = (filename, content) => {
    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadP12 = (filename, base64) => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: "application/x-pkcs12" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResponse("");
    if (!allValid) {
      setPasswordTouched(true);
      setResponse("Password does not meet requirements.");
      return;
    }
    try {
      const res = await fetch("http://localhost:5000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Registration failed");

      // Save artifacts in state
      setKeystoreB64(data.keystoreP12Base64);
      setCertificate(data.certificate);

      // Optional: store certificate for later convenience
      localStorage.setItem("certificate", data.certificate);

      setResponse("✅ Registered! Download your certificate + keystore (.p12) below.\n\nNote: Your keystore password is the SAME as the password you just created.");
    } catch (err) {
      setResponse(err.message);
    }
  };

  return (
    <div className="page-center">
      <div className="container">
        <h2>Create an Account</h2>

        {/* Registration form */}
        {!keystoreB64 && (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Username:</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Email:</label>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Password:</label>
              <input
                type="password"
                value={password}
                onChange={e => { setPassword(e.target.value); setPasswordTouched(true); }}
                onBlur={() => setPasswordTouched(true)}
                required
              />
              {(passwordTouched || password) && (
                <ul className="password-hint">
                  <li style={{ color: passwordValid.length ? 'green' : 'red' }}>
                    {passwordValid.length ? '✔' : '✖'} At least 8 characters
                  </li>
                  <li style={{ color: passwordValid.lower ? 'green' : 'red' }}>
                    {passwordValid.lower ? '✔' : '✖'} Lowercase letter
                  </li>
                  <li style={{ color: passwordValid.upper ? 'green' : 'red' }}>
                    {passwordValid.upper ? '✔' : '✖'} Uppercase letter
                  </li>
                  <li style={{ color: passwordValid.number ? 'green' : 'red' }}>
                    {passwordValid.number ? '✔' : '✖'} Number
                  </li>
                  <li style={{ color: passwordValid.special ? 'green' : 'red' }}>
                    {passwordValid.special ? '✔' : '✖'} Special character
                  </li>
                </ul>
              )}
            </div>
            <button type="submit" className="btn btn-secondary" disabled={!allValid}>
              👤 Register
            </button>
          </form>
        )}

        {/* Response message */}
        {response && <pre className="response-box">{response}</pre>}

        {/* Download buttons */}
        {keystoreB64 && (
          <div style={{ marginTop: "1rem" }}>
            <button
              className="btn btn-primary"
              onClick={() => downloadP12("keystore.p12", keystoreB64)}
            >
              📥 Download Keystore (.p12)
            </button>
            <button
              className="btn btn-primary"
              style={{ marginLeft: "0.5rem" }}
              onClick={() => downloadText("certificate.pem", certificate)}
            >
              📥 Download Certificate
            </button>

            {/* Now let the user decide when to go to login */}
            <Link to="/login" className="switch-link" style={{ display: "block", marginTop: "1rem" }}>
              👉 Go to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
