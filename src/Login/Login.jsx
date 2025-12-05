import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  // ------------------------------
  // GOOGLE LOGIN INTEGRACIÓN
  // ------------------------------
  useEffect(() => {
    /* global google */
    if (window.google) {
      google.accounts.id.initialize({
        client_id: "282618021004-bk8bclhap1oukse5rm1t24a45gnj0pc2.apps.googleusercontent.com", 
        callback: handleGoogleCredentialResponse,
      });

      google.accounts.id.renderButton(
        document.getElementById("googleLoginBtn"),
        {
          theme: "outline",
          size: "large",
          width: "100%",
        }
      );
    }
  }, []);

  async function handleGoogleCredentialResponse(response) {
    console.log("Google Token:", response.credential);

    const res = await fetch("https://manelteacher.pythonanywhere.com/api/accounts/google-login/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: response.credential }),
    });

    const data = await res.json();
    console.log("Backend Google Login Response:", data);

    if (data.token) {
      localStorage.setItem("token", data.token);
      window.dispatchEvent(new Event("login"));
      navigate("/");
    } else {
      setError("Google authentication failed");
    }
  }

  // ------------------------------
  // LOGIN NORMAL
  // ------------------------------
  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    try {
      const res = await fetch("https://manelteacher.pythonanywhere.com/api/users/login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      
      const data = await res.json();

      if (res.ok && data.token) {
        localStorage.setItem("token", data.token);
        if (data.user) localStorage.setItem("user", JSON.stringify(data.user));
        window.dispatchEvent(new Event("login"));
        navigate("/");
      } else {
        setError(data.error || "Login failed. Check your credentials.");
      }
    } catch (error) {
      setError("Connection error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[78vh] bg-[#F8C169] flex items-center justify-center py-8 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-xl shadow-2xl p-8">
          <div className="text-center mb-6">
            <h2 className="text-3xl font-bold text-blue-600 mb-2">Sign In</h2>
            <p className="text-gray-500">Access your account</p>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-gray-700 text-sm font-medium mb-1">
                  Username or Email
                </label>
                <input
                  type="text"
                  placeholder="Enter username or email"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full p-3 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-gray-700 text-sm font-medium mb-1">
                  Password
                </label>
                <input
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full p-3 border rounded-lg"
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-600 text-sm font-medium">{error}</p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white p-3 rounded-lg font-semibold"
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* ----------- GOOGLE LOGIN BUTTON ----------- */}
          <div className="mt-6">
            <div id="googleLoginBtn" className="w-full flex justify-center"></div>
          </div>

          <div className="text-center mt-6 space-y-4">
            <p>
              Don't have an account?{" "}
              <Link to="/register" className="text-blue-600 font-semibold">
                Create Account
              </Link>
            </p>
            <Link to="/password-reset" className="text-blue-500 text-sm">
              Forgot password?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
