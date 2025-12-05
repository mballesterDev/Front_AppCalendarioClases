// src/components/Register.jsx
import React, { useState, useEffect } from "react";
import Select from "react-select";
import { GoogleLogin } from "@react-oauth/google";
import { useNavigate } from "react-router-dom";

function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password1, setPassword1] = useState("");
  const [password2, setPassword2] = useState("");
  const [country, setCountry] = useState("ES");
  const [registered, setRegistered] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [countries, setCountries] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("https://manelteacher.pythonanywhere.com/api/users/countries/")
      .then(res => res.json())
      .then(data => setCountries(data));
  }, []);

  // Opciones de país sin emojis, solo con nombres
  const countryOptions = countries.map(c => ({
    value: c.code,
    label: c.name
  }));

  const validateEmail = email =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  
  const validatePassword = password =>
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password);

  const renderFieldErrors = field => {
    if (errors[field]) {
      return errors[field].map((msg, i) => (
        <p key={i} className="text-red-500 text-sm mt-1">{msg}</p>
      ));
    }
    return null;
  };

  async function handleRegister(e) {
    e.preventDefault();
    setLoading(true);
    const newErrors = {};

    if (username.length < 1 || username.length > 150)
      newErrors.username = ["Username must be between 1 and 150 characters"];
    if (!validateEmail(email))
      newErrors.email = ["Invalid email format"];
    if (!validatePassword(password1))
      newErrors.password1 = [
        "Password must be at least 8 characters, include one uppercase, one lowercase, and one number"
      ];
    if (password1 !== password2)
      newErrors.non_field_errors = ["Passwords do not match"];

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) {
      setLoading(false);
      return;
    }

    try {
      // Siempre envía "student" como rol
      const res = await fetch("https://manelteacher.pythonanywhere.com/api/users/register/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          username, 
          email, 
          password1, 
          password2, 
          country,
          role: "student" // Siempre student
        })
      });
      const data = await res.json();

      if (res.ok) {
        setRegistered(true);
        setLoggingIn(true);

        // Login automático después del registro
        const loginRes = await fetch("https://manelteacher.pythonanywhere.com/dj-rest-auth/login/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password: password1 })
        });

        const loginData = await loginRes.json();
        if (loginRes.ok) {
          localStorage.setItem("token", loginData.key);
          window.dispatchEvent(new Event("login"));
          setTimeout(() => { 
            setLoggingIn(false); 
            setLoading(false); 
            navigate("/"); 
          }, 1500);
        } else {
          // Si el login falla, redirigir al login manual
          setErrors({ non_field_errors: ["Registration successful! Please login manually."] });
          setLoggingIn(false); 
          setLoading(false);
        }
      } else {
        setErrors(data);
        setLoading(false);
      }
    } catch (err) {
      setErrors({ non_field_errors: [`Connection error: ${err.message}`] });
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8C169] flex items-center justify-center py-8 px-4">
      <div className="w-full max-w-md">
        
        
        <div className="bg-white rounded-xl shadow-2xl p-8 mt-5 ">
          {loading ? (
            <div className="flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
              <h2 className="text-2xl font-bold text-blue-600 animate-pulse">Please wait...</h2>
            </div>
          ) : !registered && !loggingIn ? (
            <form onSubmit={handleRegister} className="flex flex-col gap-6">
              <div className="text-center">
                <h2 className="text-3xl font-bold text-blue-600 mb-2">Create Account</h2>
                <p className="text-gray-500">Sign up to start your Spanish learning journey</p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-gray-700 text-sm font-medium mb-1">Username</label>
                  <input 
                    type="text" 
                    placeholder="Choose a username" 
                    value={username} 
                    onChange={e => setUsername(e.target.value)} 
                    required 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                  />
                  {renderFieldErrors("username")}
                </div>

                <div>
                  <label className="block text-gray-700 text-sm font-medium mb-1">Email</label>
                  <input 
                    type="email" 
                    placeholder="Your email address" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    required 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                  />
                  {renderFieldErrors("email")}
                </div>

                <div>
                  <label className="block text-gray-700 text-sm font-medium mb-1">Password</label>
                  <input 
                    type="password" 
                    placeholder="Create a strong password" 
                    value={password1} 
                    onChange={e => setPassword1(e.target.value)} 
                    required 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                  />
                  {renderFieldErrors("password1")}
                  <p className="text-xs text-gray-500 mt-1">At least 8 characters with uppercase, lowercase and number</p>
                </div>

                <div>
                  <label className="block text-gray-700 text-sm font-medium mb-1">Confirm Password</label>
                  <input 
                    type="password" 
                    placeholder="Repeat your password" 
                    value={password2} 
                    onChange={e => setPassword2(e.target.value)} 
                    required 
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" 
                  />
                  {renderFieldErrors("password2")}
                </div>

                <div>
                  <label className="block text-gray-700 text-sm font-medium mb-1">Country</label>
                  <Select
                    options={countryOptions}
                    value={countryOptions.find(c => c.value === country)}
                    onChange={c => setCountry(c.value)}
                    placeholder="Select your country"
                    className="text-left"
                    styles={{
                      control: (base) => ({
                        ...base,
                        padding: '6px',
                        borderRadius: '8px',
                        borderColor: '#d1d5db',
                        '&:hover': {
                          borderColor: '#3b82f6'
                        }
                      })
                    }}
                  />
                </div>

                {/* Rol oculto - siempre student */}
                <input type="hidden" name="role" value="student" />

                {renderFieldErrors("non_field_errors")}
              </div>

              <button 
                type="submit" 
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white p-3 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg"
              >
                Create Account
              </button>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300"></div>
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-3 bg-white text-gray-500">Or continue with</span>
                </div>
              </div>

              <div className="flex justify-center">
                <GoogleLogin 
                  onSuccess={() => {}} 
                  onError={() => {}} 
                  theme="filled_blue"
                  size="large"
                />
              </div>

              <div className="text-center mt-6 pt-6 border-t border-gray-200">
                <p className="text-gray-600">
                  Already have an account?{" "}
                  <a href="/login" className="text-blue-600 font-semibold hover:underline">
                    Login
                  </a>
                </p>
                <p className="text-sm text-gray-500 mt-6">
                  By signing up, you agree to our Terms of Service and Privacy Policy
                </p>
              </div>
            </form>
          ) : loggingIn ? (
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <h2 className="text-2xl font-bold text-green-600">Account Created!</h2>
              <p className="mt-2 text-gray-600">Logging you in automatically...</p>
            </div>
          ) : (
            <div className="text-center">
              <div className="text-green-500 text-5xl mb-4">✅</div>
              <h2 className="text-2xl font-bold text-green-600">Registration Successful!</h2>
              <p className="mt-2 text-gray-600">You can now sign in with your credentials.</p>
              <button
                onClick={() => navigate('/login')}
                className="mt-6 bg-blue-600 text-white py-2 px-6 rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                Go to Login
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        
      </div>
    </div>
  );
}

export default Register;