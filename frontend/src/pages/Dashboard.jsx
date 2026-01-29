import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  LogOut, 
  Palmtree, 
  Heart, 
  Sparkles,
  X,
  Check,
  AlertTriangle,
  Thermometer,
  Trash2,
  Flower2,
  Volume2,
  VolumeX
} from "lucide-react";
import { API } from "@/App";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, addMonths, subMonths, isToday, startOfWeek, endOfWeek } from "date-fns";
import { retroSound } from "@/utils/retroSound";

// Helper to parse date string without timezone shift
const parseDate = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

const PTO_TYPES = [
  { id: "vacation", label: "Vacation", icon: Palmtree, color: "#22d3ee", bgClass: "pto-vacation" },
  { id: "mydays", label: "MyDays", icon: Sparkles, color: "#c084fc", bgClass: "pto-mydays" },
  { id: "caregiving", label: "Caregiving", icon: Heart, color: "#f472b6", bgClass: "pto-caregiving" },
  { id: "bereavement", label: "Bereavement", icon: Flower2, color: "#64748b", bgClass: "pto-bereavement" },
  { id: "sick", label: "Sick", icon: Thermometer, color: "#fb923c", bgClass: "pto-sick" },
];

export default function Dashboard({ user, onLogout }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDates, setSelectedDates] = useState([]);
  const [ptoRequests, setPtoRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [companyHolidays, setCompanyHolidays] = useState([]);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedPtoType, setSelectedPtoType] = useState("vacation");
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(user);
  const [coverageWarnings, setCoverageWarnings] = useState({});
  const [cancelDialog, setCancelDialog] = useState({ open: false, request: null });
  const [myRequests, setMyRequests] = useState([]);
  
  // Retro mode state
  const [retroMode, setRetroMode] = useState(() => {
    return localStorage.getItem('retroMode') === 'true';
  });
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Start fight music on component mount if in retro mode (user already interacted via login)
  useEffect(() => {
    if (retroMode && soundEnabled) {
      // Small delay to ensure component is mounted
      const timer = setTimeout(() => {
        retroSound.startBgMusic('fight', true);
      }, 100);
      return () => clearTimeout(timer);
    }
    return () => {
      retroSound.stopBgMusic();
    };
  }, []); // Only run once on mount

  // Handle sound toggle
  const handleSoundToggle = () => {
    const newSoundEnabled = !soundEnabled;
    setSoundEnabled(newSoundEnabled);
    retroSound.enabled = newSoundEnabled;
    if (!newSoundEnabled) {
      retroSound.stopBgMusic();
    } else if (retroMode) {
      retroSound.startBgMusic('fight', true);
    }
  };

  // Handle retro mode toggle
  const handleRetroModeToggle = () => {
    const newMode = !retroMode;
    setRetroMode(newMode);
    localStorage.setItem('retroMode', newMode.toString());
    if (newMode && soundEnabled) {
      retroSound.startBgMusic('fight', true);
    } else {
      retroSound.stopBgMusic();
    }
  };

  const fetchData = useCallback(async () => {
    try {
      // For guest users, only fetch public data
      if (user.isGuest) {
        const [requestsRes, employeesRes, holidaysRes] = await Promise.all([
          axios.get(`${API}/pto-requests`),
          axios.get(`${API}/employees`),
          axios.get(`${API}/company-holidays`)
        ]);
        setPtoRequests(requestsRes.data);
        setEmployees(employeesRes.data);
        setCompanyHolidays(holidaysRes.data);
        setMyRequests([]);
      } else {
        const [requestsRes, employeesRes, userRes, holidaysRes, myRequestsRes] = await Promise.all([
          axios.get(`${API}/pto-requests`),
          axios.get(`${API}/employees`),
          axios.get(`${API}/employees/${user.id}`),
          axios.get(`${API}/company-holidays`),
          axios.get(`${API}/pto-requests/employee/${user.id}`)
        ]);
        setPtoRequests(requestsRes.data);
        setEmployees(employeesRes.data);
        setCurrentUser(userRes.data);
        setCompanyHolidays(holidaysRes.data);
        setMyRequests(myRequestsRes.data.filter(r => r.status !== "rejected"));
      }
    } catch (error) {
      toast.error("Failed to load data");
    }
  }, [user.id, user.isGuest]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Check coverage when dates are selected
  useEffect(() => {
    const checkCoverage = async () => {
      if (selectedDates.length > 0) {
        try {
          const response = await axios.post(`${API}/coverage-check`, selectedDates);
          setCoverageWarnings(response.data.conflicts);
        } catch (error) {
          console.error("Failed to check coverage");
        }
      } else {
        setCoverageWarnings({});
      }
    };
    checkCoverage();
  }, [selectedDates]);

  const handleDateClick = (date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    
    // Check if it's a company holiday
    const isHoliday = companyHolidays.some(bd => bd.date === dateStr);
    if (isHoliday) {
      const holiday = companyHolidays.find(bd => bd.date === dateStr);
      toast.error(`${holiday.name} - Company Holiday`);
      if (retroMode) retroSound.playMiss();
      return;
    }
    
    setSelectedDates(prev => {
      const isDeselecting = prev.includes(dateStr);
      
      // Play sounds in retro mode
      if (retroMode) {
        if (isDeselecting) {
          retroSound.playMiss();
        } else {
          retroSound.playHit();
        }
      }
      
      if (isDeselecting) {
        return prev.filter(d => d !== dateStr);
      }
      return [...prev, dateStr].sort();
    });
  };

  const handleSubmitRequest = async () => {
    if (selectedDates.length === 0) {
      toast.error("Please select at least one date");
      return;
    }

    setLoading(true);
    
    // Play big hit sound in retro mode
    if (retroMode) {
      retroSound.playBigHit();
    }
    
    try {
      const response = await axios.post(`${API}/pto-requests`, {
        employee_id: user.id,
        dates: selectedDates,
        pto_type: selectedPtoType,
        is_half_day: isHalfDay
      });
      
      if (response.data.auto_approved) {
        toast.success(retroMode ? "KO! AUTO-APPROVED!" : "Time off auto-approved! No conflicts detected.");
      } else {
        toast.success(retroMode ? "SUBMITTED FOR REVIEW!" : "Time off request submitted for approval!");
      }
      
      setShowRequestModal(false);
      setSelectedDates([]);
      setIsHalfDay(false);
      fetchData();
    } catch (error) {
      const message = error.response?.data?.detail || "Failed to submit request";
      toast.error(retroMode ? "TKO! " + message.toUpperCase() : message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRequest = async (request) => {
    try {
      await axios.delete(`${API}/pto-requests/${request.id}?employee_id=${user.id}`);
      toast.success("Request cancelled");
      setCancelDialog({ open: false, request: null });
      fetchData();
    } catch (error) {
      toast.error("Failed to cancel request");
    }
  };

  const getDaysInMonth = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
    return eachDayOfInterval({ start: calendarStart, end: calendarEnd });
  };

  const getPtoForDate = (date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    const dayRequests = ptoRequests.filter(req => 
      req.dates.includes(dateStr) && req.status !== "rejected"
    );
    
    // Remove duplicates - keep only one entry per employee per type
    const seen = new Set();
    return dayRequests.filter(req => {
      const key = `${req.employee_id}_${req.pto_type}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const isCompanyHoliday = (date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return companyHolidays.some(bd => bd.date === dateStr);
  };

  const getHolidayInfo = (date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return companyHolidays.find(bd => bd.date === dateStr);
  };

  const getPendingDays = (type) => {
    const pending = ptoRequests.filter(
      req => req.employee_id === user.id && req.pto_type === type && req.status === "pending"
    );
    return pending.reduce((sum, req) => sum + req.dates.length, 0);
  };

  const formatBalance = (balance) => {
    return Number.isInteger(balance) ? balance : balance.toFixed(1);
  };

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const retroWeekDays = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  // Handle logout with music stop
  const handleLogout = () => {
    retroSound.stopBgMusic();
    onLogout();
  };

  return (
    <div className={`min-h-screen ${retroMode ? 'retro-mode retro-bg' : 'bg-[#020617]'}`} data-testid="dashboard">
      {/* Header */}
      <header className={`${retroMode ? 'bg-[#000020] border-b-4 border-[#00FFCC]' : 'bg-[#0f172a] border-b border-[#1e293b]'} sticky top-0 z-50`}>
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              {!retroMode && (
                <img 
                  src="https://customer-assets.emergentagent.com/job_pto-calendar-1/artifacts/yx4v460l_NBCUniversal%20rgb_COL-neg_with%20shine_DIGITAL%20ONLY_S.png" 
                  alt="NBCUniversal" 
                  className="h-8"
                />
              )}
              {retroMode && <span className="text-2xl">🥊</span>}
              <div className={`${retroMode ? '' : 'border-l border-[#1e293b]'} pl-3`}>
                <h1 className={`${retroMode ? 'retro-title text-sm' : 'text-base font-semibold text-white font-[\'Outfit\']'}`}>
                  {retroMode ? 'PUNCH OUT!' : 'Identity Ops PTO'}
                </h1>
                <p className={`text-xs ${retroMode ? 'text-[#00FFCC]' : 'text-[#64748b]'}`}>
                  {retroMode ? user.name.toUpperCase() : `Welcome, ${user.name}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Sound toggle in retro mode */}
              {retroMode && (
                <button
                  onClick={handleSoundToggle}
                  className="retro-link text-[8px] border border-gray-700 px-2 py-2 rounded hover:border-[#00FFCC]"
                  title={soundEnabled ? "Mute" : "Unmute"}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              )}
              {/* Retro mode toggle */}
              <button
                onClick={handleRetroModeToggle}
                className={`text-xs px-3 py-1.5 rounded ${retroMode ? 'retro-link border border-gray-700 hover:border-[#00FFCC]' : 'text-gray-500 hover:text-[#38bdf8]'}`}
              >
                {retroMode ? 'CLASSIC' : '🎮 Retro'}
              </button>
              <Button
                data-testid="logout-btn"
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className={`${retroMode ? 'retro-btn text-[10px] h-8 px-3' : 'text-[#94a3b8] hover:text-white hover:bg-[#1e293b]'}`}
              >
                <LogOut className="w-4 h-4 mr-2" />
                {retroMode ? 'EXIT' : 'Sign Out'}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className={`max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-4 ${retroMode ? 'relative z-20' : ''}`}>
        {/* Guest Banner */}
        {user.isGuest && (
          <div className={`mb-4 p-3 rounded text-center ${retroMode ? 'retro-card' : 'bg-[#1e293b] border border-[#38bdf8]'}`}>
            <p className={`text-sm ${retroMode ? 'text-[#00FFCC]' : 'text-[#94a3b8]'}`}>
              {retroMode ? '👁 SPECTATOR MODE - VIEW ONLY' : '👁 Viewing as Guest - Calendar is read-only'}
            </p>
          </div>
        )}
        
        {/* Compact Balance Cards - Hidden for guests */}
        {!user.isGuest && (retroMode ? (
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="retro-card p-3 rounded-sm">
              <p className="text-[8px] text-[#FFCC00] mb-1">VACATION</p>
              <div className="retro-health-bar">
                <div 
                  className="retro-health-fill" 
                  style={{ width: `${(currentUser.vacation_balance / 15) * 100}%`, background: 'linear-gradient(180deg, #22d3ee 0%, #0891b2 100%)' }}
                />
              </div>
              <p className="text-[10px] text-[#00FFCC] mt-1">{formatBalance(currentUser.vacation_balance)}/15</p>
            </div>
            <div className="retro-card p-3 rounded-sm">
              <p className="text-[8px] text-[#FFCC00] mb-1">MYDAYS</p>
              <div className="retro-health-bar">
                <div 
                  className="retro-health-fill" 
                  style={{ width: `${(currentUser.mydays_balance / 7) * 100}%`, background: 'linear-gradient(180deg, #c084fc 0%, #7c3aed 100%)' }}
                />
              </div>
              <p className="text-[10px] text-[#00FFCC] mt-1">{formatBalance(currentUser.mydays_balance)}/7</p>
            </div>
            <div className="retro-card p-3 rounded-sm">
              <p className="text-[8px] text-[#FFCC00] mb-1">CAREGIVING</p>
              <div className="retro-health-bar">
                <div 
                  className="retro-health-fill" 
                  style={{ width: `${(currentUser.caregiving_balance / 5) * 100}%`, background: 'linear-gradient(180deg, #f472b6 0%, #db2777 100%)' }}
                />
              </div>
              <p className="text-[10px] text-[#00FFCC] mt-1">{formatBalance(currentUser.caregiving_balance)}/5</p>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-3 gap-3 mb-4">
          <Card className="bg-[#0f172a] border-[#1e293b] border-l-2 border-l-[#22d3ee]" data-testid="vacation-balance-card">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#94a3b8]">Vacation</p>
                  <p className="text-lg font-bold text-white font-['Outfit']">
                    {formatBalance(currentUser.vacation_balance)}<span className="text-xs font-normal text-[#64748b]">/15</span>
                  </p>
                  {getPendingDays("vacation") > 0 && (
                    <p className="text-xs text-[#facc15]">{getPendingDays("vacation")} pending</p>
                  )}
                </div>
                <Palmtree className="w-5 h-5 text-[#22d3ee]" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f172a] border-[#1e293b] border-l-2 border-l-[#c084fc]" data-testid="mydays-balance-card">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#94a3b8]">MyDays</p>
                  <p className="text-lg font-bold text-white font-['Outfit']">
                    {formatBalance(currentUser.mydays_balance)}<span className="text-xs font-normal text-[#64748b]">/7</span>
                  </p>
                  {getPendingDays("mydays") > 0 && (
                    <p className="text-xs text-[#facc15]">{getPendingDays("mydays")} pending</p>
                  )}
                </div>
                <Sparkles className="w-5 h-5 text-[#c084fc]" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f172a] border-[#1e293b] border-l-2 border-l-[#f472b6]" data-testid="caregiving-balance-card">
            <CardContent className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#94a3b8]">Caregiving</p>
                  <p className="text-lg font-bold text-white font-['Outfit']">
                    {formatBalance(currentUser.caregiving_balance)}<span className="text-xs font-normal text-[#64748b]">/5</span>
                  </p>
                  {getPendingDays("caregiving") > 0 && (
                    <p className="text-xs text-[#facc15]">{getPendingDays("caregiving")} pending</p>
                  )}
                </div>
                <Heart className="w-5 h-5 text-[#f472b6]" />
              </div>
            </CardContent>
          </Card>
        </div>
        ))}

        {/* Coverage Warning */}
        {Object.keys(coverageWarnings).length > 0 && (
          <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg flex items-start gap-3" data-testid="coverage-warning">
            <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-500">Coverage Warning</p>
              <p className="text-xs text-[#94a3b8]">
                Others are already off on: {Object.entries(coverageWarnings).map(([date, names]) => 
                  `${format(new Date(date), "MMM d")} (${names.join(", ")})`
                ).join("; ")}
              </p>
            </div>
          </div>
        )}

        {/* Calendar Section - Larger */}
        <Card className={`${retroMode ? 'retro-card' : 'bg-[#0f172a] border-[#1e293b]'}`} data-testid="calendar-card">
          <div className={`${retroMode ? 'border-b-2 border-[#00FFCC]' : 'border-b border-[#1e293b]'} px-4 py-3`}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center justify-center sm:justify-start gap-3">
                <Button
                  data-testid="prev-month-btn"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  className={`${retroMode ? 'retro-btn h-8 w-8 text-[10px]' : 'text-[#94a3b8] hover:text-white hover:bg-[#1e293b]'} h-8 w-8`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <h2 className={`${retroMode ? 'text-[#00FFCC] text-sm' : 'text-lg text-white font-[\'Outfit\']'} font-semibold min-w-[140px] sm:min-w-[160px] text-center`}>
                  {retroMode ? format(currentMonth, "MMM yyyy").toUpperCase() : format(currentMonth, "MMMM yyyy")}
                </h2>
                <Button
                  data-testid="next-month-btn"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className={`${retroMode ? 'retro-btn h-8 w-8 text-[10px]' : 'text-[#94a3b8] hover:text-white hover:bg-[#1e293b]'} h-8 w-8`}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex items-center justify-center sm:justify-end gap-2 flex-wrap">
                {selectedDates.length > 0 && (
                  <>
                    <span className={`text-sm ${retroMode ? 'text-[#FFCC00]' : 'text-[#94a3b8]'}`}>
                      {selectedDates.length} day{selectedDates.length > 1 ? "s" : ""}
                    </span>
                    <Button
                      data-testid="clear-selection-btn"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedDates([])}
                      className={`${retroMode ? 'retro-link border-gray-700 text-[10px] h-8' : 'border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]'} h-8`}
                    >
                      <X className="w-3 h-3 mr-1" />
                      {retroMode ? 'CLR' : 'Clear'}
                    </Button>
                  </>
                )}
                {!user.isGuest && (
                  <Button
                    data-testid="request-time-off-btn"
                    onClick={() => setShowRequestModal(true)}
                    disabled={selectedDates.length === 0}
                    size="sm"
                    className={`${retroMode ? 'retro-btn text-[10px] h-8 px-3' : 'bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617] font-semibold btn-glow'} h-8`}
                  >
                    {retroMode ? 'REQUEST' : 'Request Time Off'}
                  </Button>
                )}
              </div>
            </div>
          </div>
          
          <div className="p-4">
            {/* Legend */}
            <div className="flex flex-wrap gap-4 mb-4 text-xs">
              {PTO_TYPES.map(type => (
                <div key={type.id} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: type.color }} />
                  <span className="text-[#94a3b8]">{type.label}</span>
                </div>
              ))}
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full border-2 border-dashed border-[#facc15]" />
                <span className="text-[#94a3b8]">Pending</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded bg-yellow-500/30" />
                <span className="text-[#94a3b8]">Holiday</span>
              </div>
            </div>

            {/* Week Day Headers */}
            <div className="calendar-header">
              {weekDays.map(day => (
                <div key={day} className="text-center text-xs font-medium text-[#64748b] py-2">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid - Larger Cells */}
            <div className="calendar-grid" data-testid="calendar-grid">
              {getDaysInMonth().map((day, index) => {
                const dateStr = format(day, "yyyy-MM-dd");
                const ptoEvents = getPtoForDate(day);
                const isSelected = selectedDates.includes(dateStr);
                const isCurrentMonth = isSameMonth(day, currentMonth);
                const holiday = isCompanyHoliday(day);
                const holidayInfo = getHolidayInfo(day);

                return (
                  <div
                    key={index}
                    data-testid={`calendar-day-${dateStr}`}
                    onClick={() => isCurrentMonth && !holiday && handleDateClick(day)}
                    className={`day-cell-large ${isSelected ? "selected" : ""} ${
                      isToday(day) ? "today" : ""
                    } ${!isCurrentMonth ? "other-month" : ""} ${holiday ? "blackout" : ""}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className={`text-sm font-medium ${
                        holiday ? "text-yellow-500" : isToday(day) ? "text-[#818cf8]" : "text-[#f8fafc]"
                      }`}>
                        {format(day, "d")}
                      </span>
                      {isSelected && <Check className="w-3 h-3 text-[#38bdf8]" />}
                    </div>
                    {holiday && (
                      <div className="text-[10px] text-yellow-500 truncate mb-1" title={holidayInfo?.name}>
                        {holidayInfo?.name}
                      </div>
                    )}
                    <ScrollArea className="h-[80px]">
                      <div className="space-y-1">
                        {ptoEvents.slice(0, 4).map((event, idx) => {
                          const typeConfig = PTO_TYPES.find(t => t.id === event.pto_type);
                          const firstName = event.employee_name.split(" ")[0];
                          const isPending = event.status === "pending";
                          
                          return (
                            <div
                              key={idx}
                              className={`pto-pill text-[10px] px-1.5 py-0.5 rounded truncate ${
                                isPending ? "pto-pending pending-pulse" : typeConfig?.bgClass
                              }`}
                              title={`${event.employee_name} - ${event.pto_type}${event.is_half_day ? " (½ day)" : ""}${isPending ? " (pending)" : ""}`}
                            >
                              {firstName}{event.is_half_day ? " ½" : ""}
                            </div>
                          );
                        })}
                        {ptoEvents.length > 4 && (
                          <div className="text-[10px] text-[#64748b] px-1">
                            +{ptoEvents.length - 4} more
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        {/* My Requests */}
        {myRequests.length > 0 && (
          <Card className="bg-[#0f172a] border-[#1e293b] mt-4" data-testid="my-requests-card">
            <div className="border-b border-[#1e293b] px-4 py-3">
              <h3 className="text-sm font-semibold text-white font-['Outfit']">My Requests</h3>
            </div>
            <div className="p-3">
              <div className="space-y-2">
                {myRequests.slice(0, 5).map(req => {
                  const typeConfig = PTO_TYPES.find(t => t.id === req.pto_type);
                  return (
                    <div key={req.id} className="flex items-center justify-between p-2 bg-[#1e293b]/50 rounded-lg" data-testid={`my-request-${req.id}`}>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          {typeConfig && <typeConfig.icon className="w-3.5 h-3.5" style={{ color: typeConfig.color }} />}
                          <span className="text-sm text-white">{typeConfig?.label}</span>
                        </div>
                        <span className="text-xs text-[#64748b]">
                          {req.dates.length} day{req.dates.length > 1 ? "s" : ""} • {format(parseDate(req.dates[0]), "MMM d")}
                          {req.dates.length > 1 && ` - ${format(parseDate(req.dates[req.dates.length - 1]), "MMM d")}`}
                        </span>
                        {req.auto_approved && (
                          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50 text-[10px]">Auto</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={
                          req.status === "approved" 
                            ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/50" 
                            : "bg-yellow-500/20 text-yellow-400 border-yellow-500/50"
                        }>
                          {req.status}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-[#64748b] hover:text-red-400 hover:bg-red-500/10"
                          onClick={() => setCancelDialog({ open: true, request: req })}
                          data-testid={`cancel-request-${req.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        )}
      </main>

      {/* Request Modal */}
      <Dialog open={showRequestModal} onOpenChange={setShowRequestModal}>
        <DialogContent className="bg-[#0f172a] border-[#1e293b] text-white max-w-md" data-testid="request-modal">
          <DialogHeader>
            <DialogTitle className="text-xl font-['Outfit']">Request Time Off</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-5 py-4">
            <div>
              <p className="text-sm text-[#94a3b8] mb-2">Selected Dates</p>
              <div className="flex flex-wrap gap-2">
                {selectedDates.map(date => (
                  <span 
                    key={date}
                    className="px-2 py-1 bg-[#1e293b] rounded-full text-xs text-[#f8fafc]"
                  >
                    {format(parseDate(date), "MMM d")}
                  </span>
                ))}
              </div>
            </div>

            {Object.keys(coverageWarnings).length > 0 && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                <div className="flex items-center gap-2 text-amber-500">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm font-medium">Coverage Conflict</span>
                </div>
                <p className="text-xs text-[#94a3b8] mt-1">
                  Some dates overlap with other team members' time off. Request will need admin approval.
                </p>
              </div>
            )}

            <div>
              <p className="text-sm text-[#94a3b8] mb-3">Type of Time Off</p>
              <RadioGroup 
                value={selectedPtoType} 
                onValueChange={setSelectedPtoType}
                className="grid grid-cols-1 gap-2"
              >
                {PTO_TYPES.map(type => {
                  const Icon = type.icon;
                  const balance = (type.id === "sick" || type.id === "bereavement") ? "∞" : formatBalance(currentUser[`${type.id}_balance`]);
                  return (
                    <Label
                      key={type.id}
                      htmlFor={type.id}
                      data-testid={`pto-type-${type.id}`}
                      className={`type-option flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all duration-200 ${
                        selectedPtoType === type.id
                          ? "border-2 selected"
                          : "border-[#1e293b] hover:border-[#334155]"
                      }`}
                      style={{
                        borderColor: selectedPtoType === type.id ? type.color : undefined,
                        backgroundColor: selectedPtoType === type.id ? `${type.color}10` : "#0f172a"
                      }}
                    >
                      <RadioGroupItem value={type.id} id={type.id} className="sr-only" />
                      <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${type.color}20` }}
                      >
                        <Icon className="w-4 h-4" style={{ color: type.color }} />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-white text-sm">{type.label}</p>
                        <p className="text-xs text-[#64748b]">
                          {(type.id === "sick" || type.id === "bereavement") ? "Unlimited (use responsibly)" : `${balance} days available`}
                        </p>
                      </div>
                      {selectedPtoType === type.id && (
                        <Check className="w-4 h-4" style={{ color: type.color }} />
                      )}
                    </Label>
                  );
                })}
              </RadioGroup>
            </div>

            <div className="flex items-center space-x-3 p-3 bg-[#1e293b]/50 rounded-lg">
              <Checkbox 
                id="half-day" 
                checked={isHalfDay}
                onCheckedChange={setIsHalfDay}
                className="border-[#64748b] data-[state=checked]:bg-[#38bdf8] data-[state=checked]:border-[#38bdf8]"
              />
              <Label htmlFor="half-day" className="text-sm text-white cursor-pointer">
                Half-day request
                <span className="text-xs text-[#64748b] ml-2">(0.5 days per date selected)</span>
              </Label>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              data-testid="cancel-request-btn"
              variant="outline"
              onClick={() => setShowRequestModal(false)}
              className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]"
            >
              Cancel
            </Button>
            <Button
              data-testid="submit-request-btn"
              onClick={handleSubmitRequest}
              disabled={loading || selectedDates.length === 0}
              className="bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617] font-semibold"
            >
              {loading ? "Submitting..." : "Submit Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Request Dialog */}
      <AlertDialog open={cancelDialog.open} onOpenChange={(open) => !open && setCancelDialog({ open: false, request: null })}>
        <AlertDialogContent className="bg-[#0f172a] border-[#1e293b]" data-testid="cancel-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white font-['Outfit']">Cancel Request?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#94a3b8]">
              {cancelDialog.request && (
                <>
                  This will cancel your {cancelDialog.request.pto_type} request for {cancelDialog.request.dates.length} day(s).
                  {cancelDialog.request.status === "approved" && " Your balance will be refunded."}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]">
              Keep Request
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleCancelRequest(cancelDialog.request)}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Cancel Request
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
