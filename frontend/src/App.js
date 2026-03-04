// import React from "react";
// import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
// import Register from "./pages/Register";
// import Login from "./pages/Login";
// import SignAndUpload from "./pages/SignAndUpload";
// import VerifyDocument from "./pages/VerifyDocument";  // Add this import
// import "./App.css";

// function App() {
//   return (
//     <BrowserRouter>
//       <div style={{ margin: "2em" }}>
//         <nav style={{ marginBottom: "1em" }}>
//           <Link to="/register" style={{ marginRight: "1em" }}>
//             Register
//           </Link>
//           <Link to="/login" style={{ marginRight: "1em" }}>
//             Login
//           </Link>
//           <Link to="/sign-upload" style={{ marginRight: "1em" }}>
//             Sign & Upload
//           </Link>
//           <Link to="/verify">Verify</Link>
//         </nav>
//         <Routes>
//           <Route path="/register" element={<Register />} />
//           <Route path="/login" element={<Login />} />
//           <Route path="/sign-upload" element={<SignAndUpload />} />
//           <Route path="/verify" element={<VerifyDocument />} />
//         </Routes>
//       </div>
//     </BrowserRouter>
//   );
// }

// export default App;

import React, { useState, useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
} from "react-router-dom";
import Register from "./pages/Register";
import Login from "./pages/Login";
import SignAndUpload from "./pages/SignAndUpload";
import VerifyDocument from "./pages/VerifyDocument";
import MyFiles from "./pages/MyFiles";
import EncryptFile from "./pages/EncryptFile";
import DecryptFile from "./pages/DecryptFile";
import RevokeCertificate from "./pages/RevokeCertificate";
import SecureMessage from "./pages/SecureMessage";
import "./App.css";

function App() {
  const [isAuth, setIsAuth] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    setIsAuth(!!token);
  }, []);

  const handleLoginSuccess = (token, cert) => {
    localStorage.setItem("token", token);
    localStorage.setItem("certificate", cert);
    setIsAuth(true);
    navigate("/sign-upload", { replace: true });
  };

  const handleRegisterSuccess = () => {
    navigate("/login", { replace: true });
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("certificate");
    setIsAuth(false);
    navigate("/login", { replace: true });
  };

  return (
    <div className="page-center">
      <div className="container">
        <h1>SealProof</h1>

        <nav>
          {!isAuth ? (
            <>
              <Link to="/register" className="btn-secondary btn">
                👤 Register
              </Link>
              <Link to="/login" className="btn-primary btn">
                🔑 Login
              </Link>
            </>
          ) : (
            <>
              <Link to="/sign-upload" className="btn-primary btn">
                📄 Sign & Upload
              </Link>
              <Link to="/my-files" className="btn-primary btn">
                🗂️ My Files
              </Link>
              <Link to="/verify" className="btn-primary btn">
                ✔️ Verify
              </Link>
              <Link to="/encrypt" className="btn-primary btn">
                🔒 Encrypt
              </Link>
              <Link to="/decrypt" className="btn-primary btn">
                🔓 Decrypt
              </Link>
              <Link to="/secure-message" className="btn-primary btn">
                🛡️ Secure Msg
              </Link>
              <Link to="/revoke" className="btn-secondary btn">
                🧾 Revoke Cert
              </Link>
              <button onClick={handleLogout} className="btn-secondary btn">
                🚪 Logout
              </button>
            </>
          )}
        </nav>

        <Routes>
          {!isAuth && (
            <>
              <Route
                path="/register"
                element={<Register onSuccess={handleRegisterSuccess} />}
              />
              <Route
                path="/login"
                element={<Login onSuccess={handleLoginSuccess} />}
              />
            </>
          )}

          {isAuth && (
            <>
              <Route path="/sign-upload" element={<SignAndUpload />} />
              <Route path="/my-files" element={<MyFiles />} />
              <Route path="/verify" element={<VerifyDocument />} />
              <Route path="/encrypt" element={<EncryptFile />} />
              <Route path="/decrypt" element={<DecryptFile />} />
              <Route path="/revoke" element={<RevokeCertificate />} />
              <Route path="/secure-message" element={<SecureMessage />} />
            </>
          )}

          {/* Redirect unknowns */}
          <Route
            path="*"
            element={
              <Navigate to={isAuth ? "/sign-upload" : "/login"} replace />
            }
          />
        </Routes>
      </div>
    </div>
  );
}

export default function WrappedApp() {
  return (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
}
