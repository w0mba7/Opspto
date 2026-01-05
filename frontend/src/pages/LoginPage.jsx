import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar, Lock, User, ArrowRight } from "lucide-react";
import { API } from "@/App";

export default function LoginPage({ onLogin, onAdminLogin }) {
  const [firstName, setFirstName] = useState("");
  const [adminPin, setAdminPin] = useState("");
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleEmployeeLogin = async (e) => {
    e.preventDefault();
    if (!firstName.trim()) {
      toast.error("Please enter your first name");
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API}/login`, {
        first_name: firstName.trim()
      });
      toast.success(`Welcome, ${response.data.name}!`);
      onLogin(response.data);
    } catch (error) {
      const message = error.response?.data?.detail || "Employee not found";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (!adminPin.trim()) {
      toast.error("Please enter admin PIN");
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/admin/login`, {
        pin: adminPin.trim()
      });
      toast.success("Admin access granted");
      onAdminLogin();
      window.location.href = "/admin";
    } catch (error) {
      toast.error("Invalid PIN");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg min-h-screen">
      <div className="login-overlay min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md animate-fadeIn">
          {/* Logo/Brand */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#0f172a] border border-[#1e293b] mb-4 glow-primary">
              <Calendar className="w-8 h-8 text-[#38bdf8]" />
            </div>
            <h1 className="text-3xl font-bold text-white font-['Outfit']">TeamSync PTO</h1>
            <p className="text-[#94a3b8] mt-2">Manage your time off with ease</p>
          </div>

          {/* Login Card */}
          <Card className="glass border-0 shadow-2xl" data-testid="login-card">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl text-white font-['Outfit']">
                {isAdminMode ? "Admin Access" : "Welcome Back"}
              </CardTitle>
              <CardDescription className="text-[#94a3b8]">
                {isAdminMode 
                  ? "Enter your admin PIN to continue" 
                  : "Enter your first name to view the calendar"
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isAdminMode ? (
                <form onSubmit={handleAdminLogin} className="space-y-6">
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748b]" />
                    <Input
                      data-testid="admin-pin-input"
                      type="password"
                      placeholder="Enter PIN"
                      value={adminPin}
                      onChange={(e) => setAdminPin(e.target.value)}
                      className="pl-11 h-12 bg-[#0f172a] border-[#1e293b] text-white placeholder:text-[#64748b] focus:border-[#38bdf8] focus:ring-[#38bdf8]/20"
                      autoComplete="off"
                    />
                  </div>
                  <Button
                    data-testid="admin-login-btn"
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617] font-semibold btn-glow transition-all duration-300"
                  >
                    {loading ? "Authenticating..." : "Access Admin Panel"}
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleEmployeeLogin} className="space-y-6">
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748b]" />
                    <Input
                      data-testid="first-name-input"
                      type="text"
                      placeholder="Your first name"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="pl-11 h-12 bg-[#0f172a] border-[#1e293b] text-white placeholder:text-[#64748b] focus:border-[#38bdf8] focus:ring-[#38bdf8]/20"
                      autoComplete="off"
                    />
                  </div>
                  <Button
                    data-testid="employee-login-btn"
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617] font-semibold btn-glow transition-all duration-300"
                  >
                    {loading ? "Logging in..." : "View Calendar"}
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </form>
              )}

              <div className="mt-6 pt-6 border-t border-[#1e293b]">
                <button
                  data-testid="toggle-admin-mode"
                  type="button"
                  onClick={() => {
                    setIsAdminMode(!isAdminMode);
                    setFirstName("");
                    setAdminPin("");
                  }}
                  className="w-full text-center text-sm text-[#64748b] hover:text-[#94a3b8] transition-colors duration-200"
                >
                  {isAdminMode ? "← Back to employee login" : "Admin? Click here"}
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Employee list hint */}
          {!isAdminMode && (
            <p className="text-center text-[#64748b] text-sm mt-6">
              Team members: Alex, Dino, Grant, Kris, Leon, Mike, Nicole, Rob, Sam
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
