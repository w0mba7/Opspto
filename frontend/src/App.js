import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster } from "@/components/ui/sonner";
import LoginPage from "@/pages/LoginPage";
import Dashboard from "@/pages/Dashboard";
import AdminDashboard from "@/pages/AdminDashboard";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

function App() {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // Check for stored session
    const storedUser = localStorage.getItem("pto_user");
    const storedAdmin = localStorage.getItem("pto_admin");
    
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
    if (storedAdmin === "true") {
      setIsAdmin(true);
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem("pto_user", JSON.stringify(userData));
  };

  const handleAdminLogin = () => {
    setIsAdmin(true);
    localStorage.setItem("pto_admin", "true");
  };

  const handleLogout = () => {
    setUser(null);
    setIsAdmin(false);
    localStorage.removeItem("pto_user");
    localStorage.removeItem("pto_admin");
  };

  return (
    <div className="min-h-screen bg-[#020617]">
      <Toaster position="top-right" theme="dark" />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              isAdmin ? (
                <Navigate to="/admin" replace />
              ) : user ? (
                <Navigate to="/dashboard" replace />
              ) : (
                <LoginPage 
                  onLogin={handleLogin} 
                  onAdminLogin={handleAdminLogin}
                />
              )
            }
          />
          <Route
            path="/dashboard"
            element={
              user ? (
                <Dashboard user={user} onLogout={handleLogout} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/admin"
            element={
              isAdmin ? (
                <AdminDashboard onLogout={handleLogout} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
