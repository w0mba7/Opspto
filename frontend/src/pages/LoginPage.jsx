import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Lock, User, ArrowRight, Gamepad2, Volume2, VolumeX } from "lucide-react";
import { API } from "@/App";
import { retroSound } from "@/utils/retroSound";

export default function LoginPage({ onLogin, onAdminLogin }) {
  const [firstName, setFirstName] = useState("");
  const [adminPin, setAdminPin] = useState("");
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [retroMode, setRetroMode] = useState(() => {
    return localStorage.getItem('retroMode') === 'true';
  });
  const [showGlove, setShowGlove] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  useEffect(() => {
    localStorage.setItem('retroMode', retroMode);
    // Don't auto-stop here - let the Dashboard handle music transition
  }, [retroMode]);

  // Handle sound toggle
  const handleSoundToggle = () => {
    const newSoundEnabled = !soundEnabled;
    setSoundEnabled(newSoundEnabled);
    retroSound.enabled = newSoundEnabled;
    if (!newSoundEnabled) {
      retroSound.stopBgMusic();
    }
  };

  // Handle retro mode toggle - starts music on user click
  const handleRetroModeOn = () => {
    setRetroMode(true);
    localStorage.setItem('retroMode', 'true');
    if (soundEnabled) {
      retroSound.startBgMusic('intro', false);
    }
  };

  const handleEmployeeLogin = async (e) => {
    e.preventDefault();
    if (!firstName.trim()) {
      toast.error(retroMode ? "ENTER NAME!" : "Please enter your first name");
      return;
    }

    // Check for guest login
    if (firstName.trim().toLowerCase() === 'guest') {
      if (retroMode) {
        await retroSound.unlock();
        retroSound.playStart();
        setShowGlove(true);
        setTimeout(() => {
          toast.success("SPECTATOR MODE!");
          onLogin({ 
            id: 'guest', 
            name: 'Guest', 
            first_name: 'Guest',
            isGuest: true,
            vacation_balance: 0,
            mydays_balance: 0,
            caregiving_balance: 0,
            bereavement_balance: 0
          });
        }, 500);
      } else {
        toast.success("Welcome, Guest!");
        onLogin({ 
          id: 'guest', 
          name: 'Guest', 
          first_name: 'Guest',
          isGuest: true,
          vacation_balance: 0,
          mydays_balance: 0,
          caregiving_balance: 0,
          bereavement_balance: 0
        });
      }
      return;
    }

    // Unlock audio on user interaction
    if (retroMode) {
      await retroSound.unlock();
    }

    setLoading(true);
    if (retroMode) {
      retroSound.playStart();
      setShowGlove(true);
    }
    
    try {
      const response = await axios.post(`${API}/login`, {
        first_name: firstName.trim()
      });
      
      if (retroMode) {
        setTimeout(() => {
          retroSound.playPunch();
          toast.success(`FIGHT! ${response.data.name.toUpperCase()}!`);
          onLogin(response.data);
        }, 500);
      } else {
        toast.success(`Welcome, ${response.data.name}!`);
        onLogin(response.data);
      }
    } catch (error) {
      setShowGlove(false);
      if (retroMode) {
        retroSound.playError();
      }
      const message = error.response?.data?.detail || "Employee not found";
      toast.error(retroMode ? "TKO! NOT FOUND!" : message);
    } finally {
      setLoading(false);
    }
  };;
      if (retroMode) {
        retroSound.playError();
      }
      const message = error.response?.data?.detail || "Employee not found";
      toast.error(retroMode ? "TKO! NOT FOUND!" : message);
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    if (!adminPin.trim()) {
      toast.error(retroMode ? "ENTER PIN!" : "Please enter admin PIN");
      return;
    }

    // Unlock audio on user interaction
    if (retroMode) {
      await retroSound.unlock();
    }

    setLoading(true);
    if (retroMode) {
      retroSound.playStart();
      setShowGlove(true);
    }

    try {
      await axios.post(`${API}/admin/login`, {
        pin: adminPin.trim()
      });
      
      if (retroMode) {
        setTimeout(() => {
          retroSound.playVictory();
          toast.success("CHAMPION ACCESS!");
          onAdminLogin();
        }, 600);
      } else {
        toast.success("Admin access granted");
        onAdminLogin();
      }
    } catch (error) {
      setShowGlove(false);
      if (retroMode) {
        retroSound.playError();
      }
      toast.error(retroMode ? "TKO! WRONG PIN!" : "Invalid PIN");
    } finally {
      setLoading(false);
    }
  };

  // Retro Mode Layout
  if (retroMode) {
    return (
      <div className={`retro-mode retro-bg min-h-screen flex items-center justify-center p-6 ${showGlove ? 'punch-impact' : ''}`}>
        <div className="w-full max-w-lg animate-fadeIn relative z-20">
          
          {/* Boxing Glove Punch Animation - Punch-Out!! Style */}
          {showGlove && (
            <div className="retro-glove-container screen-flash">
              <div className="text-center">
                <div className="retro-glove text-[120px] leading-none">🥊</div>
                <div className="fight-text mt-4">FIGHT!</div>
              </div>
            </div>
          )}

          {/* Sound & Mode Toggle - repositioned for mobile */}
          <div className="absolute top-4 right-4 z-30 flex items-center gap-2 sm:flex-row flex-col-reverse">
            <button
              onClick={handleSoundToggle}
              className="text-[#64748b] hover:text-white border border-[#1e293b] hover:border-[#38bdf8] p-2 rounded transition-colors"
              title={soundEnabled ? "Mute sounds" : "Enable sounds"}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setRetroMode(false)}
              className="flex items-center gap-2 text-xs px-3 py-2 text-[#64748b] hover:text-white border border-[#1e293b] hover:border-[#38bdf8] rounded transition-colors font-['Inter']"
            >
              Classic
            </button>
          </div>

          {/* Title - with more top padding on mobile to avoid button overlap */}
          <div className="text-center mb-8 pt-12 sm:pt-0">
            <div className="text-7xl mb-6">🥊</div>
            <h1 className="retro-title text-2xl md:text-3xl mb-3">IDENTITY OPS</h1>
            <h2 className="retro-subtitle text-base md:text-lg mb-6">PUNCH OUT! (VACATION)</h2>
            <p className="retro-blink text-[10px]">
              {isAdminMode ? "- ENTER PIN -" : "- ENTER YOUR NAME -"}
            </p>
          </div>

          {/* Retro Card - Punch-Out!! Style */}
          <div className="retro-card p-6 rounded-sm">
            {isAdminMode ? (
              <form onSubmit={handleAdminLogin} className="space-y-6">
                <div>
                  <label className="retro-label text-[10px] block mb-3">COACH PIN</label>
                  <Input
                    data-testid="admin-pin-input"
                    type="password"
                    placeholder="* * * *"
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value)}
                    className="retro-input h-14 rounded-none text-center tracking-widest"
                    autoComplete="off"
                  />
                </div>
                <Button
                  data-testid="admin-login-btn"
                  type="submit"
                  disabled={loading}
                  className="retro-btn w-full h-16 rounded-sm text-sm"
                >
                  {loading ? "..." : "★ START ★"}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleEmployeeLogin} className="space-y-6">
                <div>
                  <label className="retro-label text-[10px] block mb-3">FIGHTER NAME</label>
                  <Input
                    data-testid="first-name-input"
                    type="text"
                    placeholder="ENTER NAME"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value.toUpperCase())}
                    className="retro-input h-14 rounded-none text-center uppercase tracking-wider"
                    autoComplete="off"
                  />
                </div>
                <Button
                  data-testid="employee-login-btn"
                  type="submit"
                  disabled={loading}
                  className="retro-btn w-full h-16 rounded-sm text-sm"
                >
                  {loading ? "..." : "★ START ★"}
                </Button>
                <button
                  type="button"
                  onClick={handleGuestLogin}
                  className="retro-link w-full text-center text-[10px] mt-2"
                >
                  👁 SPECTATOR MODE
                </button>
              </form>
            )}

            <div className="mt-6 pt-4 border-t-2 border-[#00FFCC]/30">
              <button
                data-testid="toggle-admin-mode"
                type="button"
                onClick={() => {
                  setIsAdminMode(!isAdminMode);
                  setFirstName("");
                  setAdminPin("");
                }}
                className="retro-link w-full text-center text-[10px]"
              >
                {isAdminMode ? "◄ BACK TO RING" : "COACH ACCESS ►"}
              </button>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-[8px] text-[#445566] mt-8">
            © 2026 NBCUNIVERSAL • ALL RIGHTS RESERVED
          </p>
        </div>
      </div>
    );
  }

  // Classic Mode Layout (Original)
  return (
    <div className="login-bg min-h-screen">
      <div className="login-overlay min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md animate-fadeIn">
          
          {/* Retro Toggle - subtle with orange accent */}
          <div className="absolute top-4 right-4">
            <button
              onClick={handleRetroModeOn}
              className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 text-[#FF6600] hover:text-[#FF8833] border border-[#1e293b] hover:border-[#FF6600] rounded transition-all"
              title="Enable Retro Mode"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span className="text-[10px]">Retro</span>
            </button>
          </div>

          {/* Logo/Brand */}
          <div className="text-center mb-10">
            <img 
              src="https://customer-assets.emergentagent.com/job_pto-calendar-1/artifacts/yx4v460l_NBCUniversal%20rgb_COL-neg_with%20shine_DIGITAL%20ONLY_S.png" 
              alt="NBCUniversal" 
              className="h-20 mx-auto mb-4"
            />
            <h1 className="text-3xl font-bold text-white font-['Outfit']">Identity Ops PTO</h1>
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
                  <button
                    type="button"
                    onClick={handleGuestLogin}
                    className="w-full text-center text-sm text-[#64748b] hover:text-[#94a3b8] transition-colors"
                  >
                    Continue as Guest (View Only)
                  </button>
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
        </div>
      </div>
    </div>
  );
}
