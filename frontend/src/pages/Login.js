// import React, { useState } from "react";
// import axios from "axios";

// function Login() {
//   const [form, setForm] = useState({ email: "", password: "" });
//   const [response, setResponse] = useState("");

//   const handleChange = (e) =>
//     setForm({ ...form, [e.target.name]: e.target.value });

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setResponse("");
//     try {
//       const res = await axios.post(
//         "http://localhost:5000/api/auth/login",
//         form
//       );
//       // Store JWT for later requests
//       localStorage.setItem("token", res.data.token);
//       localStorage.setItem("certificate", res.data.user.certificate);
//       setResponse("Login Success! JWT stored.");
//     } catch (err) {
//       setResponse(err.response?.data?.msg || "Login failed");
//     }
//   };

//   return (
//     <div>
//       <h2>Login</h2>
//       <form onSubmit={handleSubmit}>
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
//         <button type="submit">Login</button>
//       </form>
//       <pre style={{ whiteSpace: "pre-wrap", background: "#eee", padding: "1em" }}>
//         {response}
//       </pre>
//     </div>
//   );
// }

// export default Login;

import React, { useState } from "react";

export default function Login({ onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [response, setResponse] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setResponse("");
    try {
      const res = await fetch(
        "http://localhost:5000/api/auth/login",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.msg || "Login failed");
      localStorage.setItem("token", data.token);
      localStorage.setItem("certificate", data.user.certificate);
      onSuccess(data.token, data.user.certificate);
    } catch (err) {
      setResponse(err.message);
    }
  };

  return (
    <>
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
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
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn btn-primary">
          🔑 Login
        </button>
      </form>
      {response && <pre className="response-box">{response}</pre>}
    </>
  );
}

