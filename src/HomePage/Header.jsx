// src/HomePage/Header.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useUnreadMessages } from "../contexts/UnreadMessagesContext";

const Header = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const { unreadCount } = useUnreadMessages();

  useEffect(() => {
    const updateLoginStatus = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setIsLoggedIn(false);
        setIsPremium(false);
        setUserRole(null);
        return;
      }

      setIsLoggedIn(true);

      try {
        const res = await fetch("https://manelteacher.pythonanywhere.com/api/users/profile/", {
          headers: { Authorization: `Token ${token}` },
        });

        if (res.ok) {
          const data = await res.json();
          setIsPremium(data.is_premium);
          setUserRole(data.role);
        } else {
          setIsPremium(false);
          setUserRole(null);
        }
      } catch {
        setIsPremium(false);
        setUserRole(null);
      }
    };

    updateLoginStatus();
    window.addEventListener("login", updateLoginStatus);

    return () => window.removeEventListener("login", updateLoginStatus);
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setIsLoggedIn(false);
    setIsPremium(false);
    setUserRole(null);
    setShowMenu(false);
    setMobileMenuOpen(false);
    navigate("/login");
  };

  const handleProtectedClick = (path) => {
    if (!isLoggedIn) navigate("/login");
    else navigate(path);
  };

  // MENU DESKTOP
  const baseMenuItems = [
    { emoji: "", label: "Home", to: "/", protected: false },
    { emoji: "", label: "Calendar", to: "/calendar", protected: true },
    { emoji: "", label: "Chat", to: "/chat", protected: true, showBadge: true },
    { emoji: "", label: "Buy", to: "/comprar", protected: true },
    ...(isLoggedIn ? [{ emoji: "", label: "Profile", to: "/profileU", protected: true }] : []),
  ];

  const menuItems =
    userRole === "teacher"
      ? [...baseMenuItems, { emoji: "", label: "Schedule", to: "/availability", protected: true }]
      : baseMenuItems;

  // MENU MOBILE
  const mobileMenuItems =
    userRole === "teacher"
      ? [
          { emoji: "🏠", label: "Home", to: "/", protected: false },
          { emoji: "📅", label: "Calendar", to: "/calendar", protected: true },
          { emoji: "💬", label: "Chat", to: "/chat", protected: true, showBadge: true },
          { emoji: "🛒", label: "Buy", to: "/comprar", protected: true },
          ...(isLoggedIn ? [{ emoji: "👤", label: "Profile", to: "/profileU", protected: true }] : []),
          { emoji: "⏰", label: "Schedule", to: "/availability", protected: true },
        ]
      : [
          { emoji: "🏠", label: "Home", to: "/", protected: false },
          { emoji: "📅", label: "Calendar", to: "/calendar", protected: true },
          { emoji: "💬", label: "Chat", to: "/chat", protected: true, showBadge: true },
          { emoji: "🛒", label: "Buy", to: "/comprar", protected: true },
          ...(isLoggedIn ? [{ emoji: "👤", label: "Profile", to: "/profileU", protected: true }] : []),
        ];

  return (
    <header className="border-b p-2 px-4 bg-[#2A2B3F] sm:px-8">
      <div className="container mx-auto px-2 sm:px-4 py-4 flex items-center justify-between">
        
        {/* LOGO */}
        <div className="flex items-center space-x-2 w-1/3">
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-xl md:text-[20px] font-semibold text-white">
              Learn Spanish
            </span>
          </Link>
        </div>

        {/* DESKTOP MENU */}
        <nav className="hidden sm:flex justify-center space-x-8 text-gray-300 font-medium text-md p-3">
          {menuItems.map(({ emoji, label, to, showBadge, protected: isProtected }) => {
            const isActive = location.pathname === to;
            return (
              <div key={label} className="relative flex flex-col items-center">
                <button
                  onClick={() => (isProtected ? handleProtectedClick(to) : navigate(to))}
                  className={`flex flex-col items-center text-center hover:text-white transition-colors relative pb-2 ${
                    isActive ? "text-white" : ""
                  }`}
                  style={{ minWidth: "48px" }}
                >
                  <span className="text-lg">{emoji}</span>
                  <span className="text-base mt-1 font-semibold">{label}</span>
                  {isActive && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-white"></div>}
                </button>

                {showBadge && unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 min-w-5 h-5 flex items-center justify-center">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </div>
            );
          })}
        </nav>

        {/* LOGIN / PROFILE DESKTOP */}
        <div className="hidden sm:flex items-center space-x-4 justify-end w-1/3 text-sm relative">
          {isLoggedIn ? (
            <div ref={menuRef} className="relative">
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="ml-2 rounded-full p-1 hover:bg-gray-200 transition"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" viewBox="0 0 24 24" fill="none">
                  <path stroke="currentColor" strokeWidth={2} d="M12 12c2.2 0 4-1.8 4-4s-1.8-4-4-4-4 1.8-4 4 1.8 4 4 4zm-8 8c0-4 4-6 8-6s8 2 8 6" />
                </svg>
              </button>

              {showMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white border rounded-lg shadow-lg z-50">
                  <button
                    onClick={handleLogout}
                    className="block w-full text-left px-4 py-2 text-red-700 hover:bg-red-100 font-semibold"
                  >
                    Log Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="text-purple-600 border border-purple-500 px-4 py-2 rounded-sm font-semibold">
                Log In
              </Link>
              <Link to="/register" className="bg-blue-800 text-white px-4 py-2 rounded-sm font-semibold">
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          className="sm:hidden text-gray-200"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" stroke="currentColor">
            <path strokeWidth={2} d={mobileMenuOpen ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"} />
          </svg>
        </button>
      </div>

      {/* MOBILE MENU */}
      {mobileMenuOpen && (
        <nav className="sm:hidden bg-white border-t shadow-md">
          <div className="flex flex-wrap gap-4 py-4 px-6 text-blue-600">
            {mobileMenuItems.map(({ emoji, label, to, protected: isProtected, showBadge }) => {
              const isActive = location.pathname === to;
              return (
                <div key={label} className="relative w-16">
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      isProtected ? handleProtectedClick(to) : navigate(to);
                    }}
                    className={`flex flex-col items-center w-full text-center ${
                      isActive ? "text-blue-800" : ""
                    }`}
                  >
                    <div className="relative">
                      <span className="text-2xl">{emoji}</span>

                      {showBadge && unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full min-w-4 h-4 flex items-center justify-center">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </div>

                    <span className="text-xs mt-1 font-semibold">{label}</span>
                    {isActive && <div className="w-full h-0.5 bg-blue-800 mt-1"></div>}
                  </button>
                </div>
              );
            })}

            {/* MOBILE AUTH */}
            {!isLoggedIn && (
              <>
                <div className="w-16">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex flex-col items-center"
                  >
                    <span className="text-2xl">🔐</span>
                    <span className="text-xs mt-1 font-semibold">Login</span>
                  </Link>
                </div>

                <div className="w-16">
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex flex-col items-center"
                  >
                    <span className="text-2xl text-blue-700">📝</span>
                    <span className="text-xs mt-1 font-semibold">Sign Up</span>
                  </Link>
                </div>
              </>
            )}

            {isLoggedIn && (
              <div className="w-16">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="flex flex-col items-center"
                >
                  <span className="text-2xl">🚪</span>
                  <span className="text-xs font-semibold">Log out</span>
                </button>
              </div>
            )}
          </div>
        </nav>
      )}
    </header>
  );
};

export default Header;
