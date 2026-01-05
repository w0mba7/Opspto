import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  LogOut, 
  Palmtree, 
  Heart, 
  Sparkles,
  X,
  Check
} from "lucide-react";
import { API } from "@/App";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isToday, getDay, startOfWeek, endOfWeek } from "date-fns";

const PTO_TYPES = [
  { id: "vacation", label: "Vacation", icon: Palmtree, color: "#22d3ee", bgClass: "pto-vacation" },
  { id: "mydays", label: "MyDays", icon: Sparkles, color: "#c084fc", bgClass: "pto-mydays" },
  { id: "caregiving", label: "Caregiving", icon: Heart, color: "#f472b6", bgClass: "pto-caregiving" },
];

export default function Dashboard({ user, onLogout }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDates, setSelectedDates] = useState([]);
  const [ptoRequests, setPtoRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedPtoType, setSelectedPtoType] = useState("vacation");
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState(user);

  const fetchData = useCallback(async () => {
    try {
      const [requestsRes, employeesRes, userRes] = await Promise.all([
        axios.get(`${API}/pto-requests`),
        axios.get(`${API}/employees`),
        axios.get(`${API}/employees/${user.id}`)
      ]);
      setPtoRequests(requestsRes.data);
      setEmployees(employeesRes.data);
      setCurrentUser(userRes.data);
    } catch (error) {
      toast.error("Failed to load data");
    }
  }, [user.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleDateClick = (date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    setSelectedDates(prev => {
      if (prev.includes(dateStr)) {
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
    try {
      await axios.post(`${API}/pto-requests`, {
        employee_id: user.id,
        dates: selectedDates,
        pto_type: selectedPtoType
      });
      toast.success("Time off request submitted!");
      setShowRequestModal(false);
      setSelectedDates([]);
      fetchData();
    } catch (error) {
      const message = error.response?.data?.detail || "Failed to submit request";
      toast.error(message);
    } finally {
      setLoading(false);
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
    return ptoRequests.filter(req => 
      req.dates.includes(dateStr) && req.status !== "rejected"
    );
  };

  const getBalanceUsed = (type) => {
    const approved = ptoRequests.filter(
      req => req.employee_id === user.id && req.pto_type === type && req.status === "approved"
    );
    return approved.reduce((sum, req) => sum + req.dates.length, 0);
  };

  const getPendingDays = (type) => {
    const pending = ptoRequests.filter(
      req => req.employee_id === user.id && req.pto_type === type && req.status === "pending"
    );
    return pending.reduce((sum, req) => sum + req.dates.length, 0);
  };

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="min-h-screen bg-[#020617]" data-testid="dashboard">
      {/* Header */}
      <header className="bg-[#0f172a] border-b border-[#1e293b] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1e293b] flex items-center justify-center">
                <Calendar className="w-5 h-5 text-[#38bdf8]" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-white font-['Outfit']">TeamSync PTO</h1>
                <p className="text-xs text-[#64748b]">Welcome, {user.name}</p>
              </div>
            </div>
            <Button
              data-testid="logout-btn"
              variant="ghost"
              onClick={onLogout}
              className="text-[#94a3b8] hover:text-white hover:bg-[#1e293b]"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Balance Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 stagger-children">
          <Card className="stat-card vacation" data-testid="vacation-balance-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#94a3b8] mb-1">Vacation Days</p>
                  <p className="text-2xl font-bold text-white font-['Outfit']">
                    {currentUser.vacation_balance}
                    <span className="text-sm font-normal text-[#64748b] ml-1">/ 15</span>
                  </p>
                  {getPendingDays("vacation") > 0 && (
                    <p className="text-xs text-[#facc15] mt-1">{getPendingDays("vacation")} pending</p>
                  )}
                </div>
                <Palmtree className="w-8 h-8 text-[#22d3ee]" />
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card mydays" data-testid="mydays-balance-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#94a3b8] mb-1">MyDays</p>
                  <p className="text-2xl font-bold text-white font-['Outfit']">
                    {currentUser.mydays_balance}
                    <span className="text-sm font-normal text-[#64748b] ml-1">/ 7</span>
                  </p>
                  {getPendingDays("mydays") > 0 && (
                    <p className="text-xs text-[#facc15] mt-1">{getPendingDays("mydays")} pending</p>
                  )}
                </div>
                <Sparkles className="w-8 h-8 text-[#c084fc]" />
              </div>
            </CardContent>
          </Card>

          <Card className="stat-card caregiving" data-testid="caregiving-balance-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#94a3b8] mb-1">Caregiving Days</p>
                  <p className="text-2xl font-bold text-white font-['Outfit']">
                    {currentUser.caregiving_balance}
                    <span className="text-sm font-normal text-[#64748b] ml-1">/ 5</span>
                  </p>
                  {getPendingDays("caregiving") > 0 && (
                    <p className="text-xs text-[#facc15] mt-1">{getPendingDays("caregiving")} pending</p>
                  )}
                </div>
                <Heart className="w-8 h-8 text-[#f472b6]" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Calendar Section */}
        <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="calendar-card">
          <CardHeader className="border-b border-[#1e293b]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  data-testid="prev-month-btn"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                  className="text-[#94a3b8] hover:text-white hover:bg-[#1e293b]"
                >
                  <ChevronLeft className="w-5 h-5" />
                </Button>
                <h2 className="text-xl font-semibold text-white font-['Outfit'] min-w-[180px] text-center">
                  {format(currentMonth, "MMMM yyyy")}
                </h2>
                <Button
                  data-testid="next-month-btn"
                  variant="ghost"
                  size="icon"
                  onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                  className="text-[#94a3b8] hover:text-white hover:bg-[#1e293b]"
                >
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </div>
              <div className="flex items-center gap-3">
                {selectedDates.length > 0 && (
                  <>
                    <span className="text-sm text-[#94a3b8]">
                      {selectedDates.length} day{selectedDates.length > 1 ? "s" : ""} selected
                    </span>
                    <Button
                      data-testid="clear-selection-btn"
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedDates([])}
                      className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]"
                    >
                      <X className="w-4 h-4 mr-1" />
                      Clear
                    </Button>
                  </>
                )}
                <Button
                  data-testid="request-time-off-btn"
                  onClick={() => setShowRequestModal(true)}
                  disabled={selectedDates.length === 0}
                  className="bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617] font-semibold btn-glow"
                >
                  Request Time Off
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {/* Legend */}
            <div className="flex flex-wrap gap-4 mb-6">
              {PTO_TYPES.map(type => (
                <div key={type.id} className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full`} style={{ backgroundColor: type.color }} />
                  <span className="text-sm text-[#94a3b8]">{type.label}</span>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full border-2 border-dashed border-[#facc15]" />
                <span className="text-sm text-[#94a3b8]">Pending</span>
              </div>
            </div>

            {/* Week Day Headers */}
            <div className="calendar-header">
              {weekDays.map(day => (
                <div key={day} className="text-center text-sm font-medium text-[#64748b] py-2">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Grid */}
            <div className="calendar-grid" data-testid="calendar-grid">
              {getDaysInMonth().map((day, index) => {
                const dateStr = format(day, "yyyy-MM-dd");
                const ptoEvents = getPtoForDate(day);
                const isSelected = selectedDates.includes(dateStr);
                const isCurrentMonth = isSameMonth(day, currentMonth);

                return (
                  <div
                    key={index}
                    data-testid={`calendar-day-${dateStr}`}
                    onClick={() => isCurrentMonth && handleDateClick(day)}
                    className={`day-cell ${isSelected ? "selected" : ""} ${
                      isToday(day) ? "today" : ""
                    } ${!isCurrentMonth ? "other-month" : ""}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-sm font-medium ${
                        isToday(day) ? "text-[#818cf8]" : "text-[#f8fafc]"
                      }`}>
                        {format(day, "d")}
                      </span>
                      {isSelected && (
                        <Check className="w-4 h-4 text-[#38bdf8]" />
                      )}
                    </div>
                    <ScrollArea className="h-[60px]">
                      <div className="space-y-1">
                        {ptoEvents.slice(0, 3).map((event, idx) => {
                          const typeConfig = PTO_TYPES.find(t => t.id === event.pto_type);
                          return (
                            <div
                              key={idx}
                              className={`pto-pill text-xs px-2 py-0.5 rounded truncate ${
                                event.status === "pending" ? "pto-pending pending-pulse" : typeConfig?.bgClass
                              }`}
                              title={`${event.employee_name} - ${event.pto_type}${event.status === "pending" ? " (pending)" : ""}`}
                            >
                              {event.employee_name.split(" ")[0]}
                            </div>
                          );
                        })}
                        {ptoEvents.length > 3 && (
                          <div className="text-xs text-[#64748b] px-2">
                            +{ptoEvents.length - 3} more
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </main>

      {/* Request Modal */}
      <Dialog open={showRequestModal} onOpenChange={setShowRequestModal}>
        <DialogContent className="bg-[#0f172a] border-[#1e293b] text-white max-w-md" data-testid="request-modal">
          <DialogHeader>
            <DialogTitle className="text-xl font-['Outfit']">Request Time Off</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            <div>
              <p className="text-sm text-[#94a3b8] mb-2">Selected Dates</p>
              <div className="flex flex-wrap gap-2">
                {selectedDates.map(date => (
                  <span 
                    key={date}
                    className="px-3 py-1 bg-[#1e293b] rounded-full text-sm text-[#f8fafc]"
                  >
                    {format(new Date(date), "MMM d")}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm text-[#94a3b8] mb-3">Type of Time Off</p>
              <RadioGroup 
                value={selectedPtoType} 
                onValueChange={setSelectedPtoType}
                className="grid grid-cols-1 gap-3"
              >
                {PTO_TYPES.map(type => {
                  const Icon = type.icon;
                  const balance = currentUser[`${type.id}_balance`];
                  return (
                    <Label
                      key={type.id}
                      htmlFor={type.id}
                      data-testid={`pto-type-${type.id}`}
                      className={`type-option flex items-center gap-4 p-4 rounded-xl border cursor-pointer transition-all duration-200 ${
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
                        className="w-10 h-10 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${type.color}20` }}
                      >
                        <Icon className="w-5 h-5" style={{ color: type.color }} />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-white">{type.label}</p>
                        <p className="text-sm text-[#64748b]">{balance} days available</p>
                      </div>
                      {selectedPtoType === type.id && (
                        <Check className="w-5 h-5" style={{ color: type.color }} />
                      )}
                    </Label>
                  );
                })}
              </RadioGroup>
            </div>
          </div>

          <DialogFooter className="gap-3">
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
    </div>
  );
}
