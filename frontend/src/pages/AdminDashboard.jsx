import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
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
import { 
  Calendar, 
  LogOut, 
  Check, 
  X, 
  Clock,
  Users,
  Palmtree,
  Sparkles,
  Heart,
  RefreshCw,
  Thermometer,
  CalendarOff,
  Plus,
  Pencil,
  Trash2,
  Zap,
  Flower2,
  CalendarPlus,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Eye
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { API } from "@/App";
import { format } from "date-fns";

const PTO_CONFIG = {
  vacation: { label: "Vacation", icon: Palmtree, color: "#22d3ee" },
  mydays: { label: "MyDays", icon: Sparkles, color: "#c084fc" },
  caregiving: { label: "Caregiving", icon: Heart, color: "#f472b6" },
  bereavement: { label: "Bereavement", icon: Flower2, color: "#a78bfa" },
  sick: { label: "Sick", icon: Thermometer, color: "#fb923c" },
};

export default function AdminDashboard({ onLogout }) {
  const [pendingRequests, setPendingRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [companyHolidays, setCompanyHolidays] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: null, request: null });
  const [deleteRequestDialog, setDeleteRequestDialog] = useState({ open: false, request: null });
  const [holidayModal, setHolidayModal] = useState({ open: false, mode: "add", date: null });
  const [newHoliday, setNewHoliday] = useState({ date: "", name: "" });
  const [deleteHolidayDialog, setDeleteHolidayDialog] = useState({ open: false, holiday: null });
  const [addPtoModal, setAddPtoModal] = useState(false);
  const [newPto, setNewPto] = useState({ employee_id: "", dates: "", pto_type: "vacation", is_half_day: false });
  const [editPtoModal, setEditPtoModal] = useState(false);
  const [editPto, setEditPto] = useState({ request: null, dates: "", pto_type: "vacation", is_half_day: false });
  const [editBalanceModal, setEditBalanceModal] = useState(false);
  const [editBalance, setEditBalance] = useState({ employee: null, vacation: 0, mydays: 0, caregiving: 0, bereavement: 0 });
  const [yearEndDialog, setYearEndDialog] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [pendingRes, allRes, employeesRes, holidaysRes] = await Promise.all([
        axios.get(`${API}/admin/pending`),
        axios.get(`${API}/pto-requests`),
        axios.get(`${API}/employees`),
        axios.get(`${API}/company-holidays`)
      ]);
      setPendingRequests(pendingRes.data);
      setAllRequests(allRes.data);
      setEmployees(employeesRes.data);
      setCompanyHolidays(holidaysRes.data.sort((a, b) => a.date.localeCompare(b.date)));
    } catch (error) {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleApprove = async (request) => {
    setActionLoading(request.id);
    try {
      await axios.put(`${API}/pto-requests/${request.id}/approve`);
      toast.success(`Approved ${request.employee_name}'s request`);
      fetchData();
    } catch (error) {
      const message = error.response?.data?.detail || "Failed to approve request";
      toast.error(message);
    } finally {
      setActionLoading(null);
      setConfirmDialog({ open: false, type: null, request: null });
    }
  };

  const handleReject = async (request) => {
    setActionLoading(request.id);
    try {
      await axios.put(`${API}/pto-requests/${request.id}/reject`);
      toast.success(`Rejected ${request.employee_name}'s request`);
      fetchData();
    } catch (error) {
      toast.error("Failed to reject request");
    } finally {
      setActionLoading(null);
      setConfirmDialog({ open: false, type: null, request: null });
    }
  };

  const handleAddHoliday = async () => {
    if (!newHoliday.date || !newHoliday.name) {
      toast.error("Please fill in all fields");
      return;
    }
    try {
      if (holidayModal.mode === "edit") {
        await axios.put(`${API}/company-holidays/${holidayModal.date.id}`, newHoliday);
        toast.success("Company holiday updated");
      } else {
        await axios.post(`${API}/company-holidays`, newHoliday);
        toast.success("Company holiday added");
      }
      setHolidayModal({ open: false, mode: "add", date: null });
      setNewHoliday({ date: "", name: "" });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to save company holiday");
    }
  };

  const handleDeleteHoliday = async () => {
    try {
      await axios.delete(`${API}/company-holidays/${deleteHolidayDialog.holiday.id}`);
      toast.success("Company holiday deleted");
      setDeleteHolidayDialog({ open: false, holiday: null });
      fetchData();
    } catch (error) {
      toast.error("Failed to delete company holiday");
    }
  };

  const handleAddPto = async () => {
    if (!newPto.employee_id || !newPto.dates) {
      toast.error("Please select an employee and enter dates");
      return;
    }
    
    // Parse dates (comma or space separated) and ensure proper format
    const dates = newPto.dates.split(/[,\s]+/).map(d => d.trim()).filter(d => d);
    
    try {
      await axios.post(`${API}/admin/add-pto`, {
        employee_id: newPto.employee_id,
        dates: dates,
        pto_type: newPto.pto_type,
        is_half_day: newPto.is_half_day
      });
      toast.success("PTO added successfully");
      setAddPtoModal(false);
      setNewPto({ employee_id: "", dates: "", pto_type: "vacation", is_half_day: false });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to add PTO");
    }
  };

  const handleEditPto = async () => {
    if (!editPto.request || !editPto.dates) {
      toast.error("Please enter dates");
      return;
    }
    
    const dates = editPto.dates.split(/[,\s]+/).map(d => d.trim()).filter(d => d);
    
    try {
      await axios.put(`${API}/admin/pto-requests/${editPto.request.id}`, {
        dates: dates,
        pto_type: editPto.pto_type,
        is_half_day: editPto.is_half_day
      });
      toast.success("PTO updated successfully");
      setEditPtoModal(false);
      setEditPto({ request: null, dates: "", pto_type: "vacation", is_half_day: false });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to update PTO");
    }
  };

  const handleEditBalance = async () => {
    try {
      await axios.put(`${API}/admin/employees/${editBalance.employee.id}/balance`, {
        vacation_balance: parseFloat(editBalance.vacation),
        mydays_balance: parseFloat(editBalance.mydays),
        caregiving_balance: parseFloat(editBalance.caregiving),
        bereavement_balance: parseFloat(editBalance.bereavement)
      });
      toast.success(`Updated ${editBalance.employee.name}'s balances`);
      setEditBalanceModal(false);
      fetchData();
    } catch (error) {
      toast.error("Failed to update balance");
    }
  };

  const handleYearEndReset = async () => {
    try {
      const response = await axios.post(`${API}/admin/year-end-reset`);
      toast.success("Year-end reset complete! Vacation days carried over (max 5).");
      setYearEndDialog(false);
      fetchData();
    } catch (error) {
      toast.error("Failed to perform year-end reset");
    }
  };

  const handleDeleteRequest = async (request) => {
    try {
      await axios.delete(`${API}/admin/pto-requests/${request.id}`);
      toast.success(`Deleted ${request.employee_name}'s request`);
      setDeleteRequestDialog({ open: false, request: null });
      fetchData();
    } catch (error) {
      toast.error("Failed to delete request");
    }
  };

  const formatBalance = (balance) => {
    return Number.isInteger(balance) ? balance : balance.toFixed(1);
  };

  // Helper to parse date string without timezone shift
  const parseDate = (dateStr) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const formatDates = (dates, isHalfDay = false) => {
    const suffix = isHalfDay ? " (½)" : "";
    if (dates.length === 1) {
      return format(parseDate(dates[0]), "MMM d, yyyy") + suffix;
    }
    const sorted = [...dates].sort();
    return `${format(parseDate(sorted[0]), "MMM d")} - ${format(parseDate(sorted[sorted.length - 1]), "MMM d, yyyy")}${suffix}`;
  };

  const getStatusBadge = (status, autoApproved = false) => {
    if (status === "approved" && autoApproved) {
      return (
        <div className="flex items-center gap-1">
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50">Approved</Badge>
          <Zap className="w-3 h-3 text-amber-400" title="Auto-approved" />
        </div>
      );
    }
    switch (status) {
      case "approved":
        return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50">Approved</Badge>;
      case "rejected":
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/50">Rejected</Badge>;
      default:
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">Pending</Badge>;
    }
  };

  const autoApprovedCount = allRequests.filter(r => r.auto_approved).length;

  // Find who else is off on any of the given dates (for conflict detection)
  const getConflicts = (requestId, dates) => {
    const conflicts = [];
    allRequests.forEach(r => {
      if (r.id === requestId || r.status === "rejected") return;
      const overlappingDates = r.dates.filter(d => dates.includes(d));
      if (overlappingDates.length > 0) {
        conflicts.push({
          name: r.employee_name,
          type: r.pto_type,
          status: r.status,
          dates: overlappingDates
        });
      }
    });
    return conflicts;
  };

  return (
    <div className="min-h-screen bg-[#020617]" data-testid="admin-dashboard">
      {/* Header */}
      <header className="bg-[#0f172a] border-b border-[#1e293b] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <img 
                src="https://customer-assets.emergentagent.com/job_pto-calendar-1/artifacts/yx4v460l_NBCUniversal%20rgb_COL-neg_with%20shine_DIGITAL%20ONLY_S.png" 
                alt="NBCUniversal" 
                className="h-8"
              />
              <div className="border-l border-[#1e293b] pl-3">
                <h1 className="text-base font-semibold text-white font-['Outfit']">Identity Ops PTO</h1>
                <p className="text-xs text-[#64748b]">Admin Panel</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                data-testid="add-pto-btn"
                size="sm"
                onClick={() => setAddPtoModal(true)}
                className="bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617] font-medium h-8"
              >
                <CalendarPlus className="w-4 h-4 mr-1" />
                Add PTO
              </Button>
              <Button
                data-testid="refresh-btn"
                variant="ghost"
                size="icon"
                onClick={fetchData}
                disabled={loading}
                className="text-[#94a3b8] hover:text-white hover:bg-[#1e293b] h-8 w-8"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
              <Button
                data-testid="admin-logout-btn"
                variant="ghost"
                size="sm"
                onClick={onLogout}
                className="text-[#94a3b8] hover:text-white hover:bg-[#1e293b]"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="pending-count-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#94a3b8]">Pending</p>
                  <p className="text-2xl font-bold text-[#facc15] font-['Outfit']">
                    {pendingRequests.length}
                  </p>
                </div>
                <Clock className="w-6 h-6 text-[#facc15]" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="total-requests-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#94a3b8]">Total Requests</p>
                  <p className="text-2xl font-bold text-white font-['Outfit']">
                    {allRequests.length}
                  </p>
                </div>
                <Calendar className="w-6 h-6 text-[#38bdf8]" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="auto-approved-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#94a3b8]">Auto-Approved</p>
                  <p className="text-2xl font-bold text-amber-400 font-['Outfit']">
                    {autoApprovedCount}
                  </p>
                </div>
                <Zap className="w-6 h-6 text-amber-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="employees-count-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#94a3b8]">Team Members</p>
                  <p className="text-2xl font-bold text-white font-['Outfit']">
                    {employees.length}
                  </p>
                </div>
                <Users className="w-6 h-6 text-[#818cf8]" />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar Preview - Collapsible on mobile */}
          <div className="lg:col-span-3 mb-2">
            <Card className="bg-[#0f172a] border-[#1e293b]">
              <CardHeader className="border-b border-[#1e293b] py-2 px-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-['Outfit'] text-white flex items-center gap-2">
                    <Eye className="w-4 h-4 text-[#38bdf8]" />
                    Calendar Overview
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCalendarPreview(!showCalendarPreview)}
                    className="text-[#64748b] hover:text-white text-xs"
                  >
                    {showCalendarPreview ? 'Hide' : 'Show'}
                  </Button>
                </div>
              </CardHeader>
              {showCalendarPreview && (
                <CardContent className="p-3">
                  {/* Month Navigation */}
                  <div className="flex items-center justify-center gap-3 mb-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}
                      className="text-[#94a3b8] hover:text-white hover:bg-[#1e293b] h-7 w-7"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <span className="text-white font-semibold min-w-[120px] text-center text-sm">
                      {format(calendarMonth, "MMMM yyyy")}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}
                      className="text-[#94a3b8] hover:text-white hover:bg-[#1e293b] h-7 w-7"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                  
                  {/* Mini Calendar Grid */}
                  <div className="grid grid-cols-7 gap-0.5 text-center">
                    {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
                      <div key={i} className="text-[10px] text-[#64748b] font-medium py-1">{day}</div>
                    ))}
                    {(() => {
                      const monthStart = startOfMonth(calendarMonth);
                      const monthEnd = endOfMonth(calendarMonth);
                      const startDate = startOfWeek(monthStart);
                      const endDate = endOfWeek(monthEnd);
                      const days = eachDayOfInterval({ start: startDate, end: endDate });
                      
                      return days.map((day, i) => {
                        const dateStr = format(day, "yyyy-MM-dd");
                        const isCurrentMonth = isSameMonth(day, calendarMonth);
                        const isToday = format(day, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
                        
                        // Find all PTO for this day
                        const dayRequests = allRequests.filter(r => 
                          r.dates.includes(dateStr) && r.status !== "rejected"
                        );
                        
                        // Check if it's a holiday
                        const holiday = companyHolidays.find(h => h.date === dateStr);
                        
                        // Get pending requests for this day
                        const pendingOnDay = dayRequests.filter(r => r.status === "pending");
                        const approvedOnDay = dayRequests.filter(r => r.status === "approved");
                        
                        return (
                          <div
                            key={i}
                            className={`
                              relative p-0.5 min-h-[28px] sm:min-h-[36px] rounded text-[10px] sm:text-xs
                              ${!isCurrentMonth ? 'text-[#334155]' : 'text-white'}
                              ${isToday ? 'ring-1 ring-[#38bdf8]' : ''}
                              ${holiday ? 'bg-red-900/30' : ''}
                              ${pendingOnDay.length > 0 ? 'bg-yellow-900/30' : ''}
                              ${approvedOnDay.length > 0 && !pendingOnDay.length ? 'bg-emerald-900/20' : ''}
                            `}
                            title={holiday ? holiday.name : dayRequests.map(r => `${r.employee_name} (${r.pto_type})`).join(', ')}
                          >
                            <span className="block">{format(day, "d")}</span>
                            {isCurrentMonth && dayRequests.length > 0 && (
                              <div className="flex flex-wrap justify-center gap-0.5 mt-0.5">
                                {dayRequests.slice(0, 3).map((r, idx) => (
                                  <div
                                    key={idx}
                                    className={`w-1.5 h-1.5 rounded-full ${r.status === 'pending' ? 'ring-1 ring-yellow-400' : ''}`}
                                    style={{ backgroundColor: PTO_CONFIG[r.pto_type]?.color || '#64748b' }}
                                  />
                                ))}
                                {dayRequests.length > 3 && (
                                  <span className="text-[8px] text-[#64748b]">+{dayRequests.length - 3}</span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                  
                  {/* Legend */}
                  <div className="flex flex-wrap gap-3 mt-3 pt-3 border-t border-[#1e293b] text-[10px]">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-yellow-900/50 ring-1 ring-yellow-400" />
                      <span className="text-[#94a3b8]">Pending</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-emerald-900/50" />
                      <span className="text-[#94a3b8]">Approved</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-red-900/50" />
                      <span className="text-[#94a3b8]">Holiday</span>
                    </div>
                    {Object.entries(PTO_CONFIG).map(([key, config]) => (
                      <div key={key} className="flex items-center gap-1">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: config.color }} />
                        <span className="text-[#94a3b8]">{config.label}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              )}
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {/* Pending Requests */}
            <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="pending-requests-card">
              <CardHeader className="border-b border-[#1e293b] py-3 px-4">
                <CardTitle className="text-base font-['Outfit'] text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#facc15]" />
                  Pending Approvals
                  {pendingRequests.length > 0 && (
                    <span className="ml-2 px-2 py-0.5 text-xs bg-[#facc15]/20 text-[#facc15] rounded-full">
                      {pendingRequests.length}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {pendingRequests.length === 0 ? (
                  <div className="p-6 text-center text-[#64748b]">
                    <Check className="w-10 h-10 mx-auto mb-2 text-emerald-500" />
                    <p className="text-sm">All caught up!</p>
                  </div>
                ) : (
                  <ScrollArea className="max-h-[300px]">
                    <table className="admin-table">
                      <thead className="hidden md:table-header-group">
                        <tr>
                          <th>Employee</th>
                          <th>Type</th>
                          <th>Dates</th>
                          <th>Days</th>
                          <th className="text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pendingRequests.map(request => {
                          const config = PTO_CONFIG[request.pto_type];
                          const Icon = config?.icon || Calendar;
                          return (
                            <tr key={request.id} data-testid={`pending-request-${request.id}`} className="md:table-row flex flex-col md:flex-row border-b border-[#1e293b] md:border-0 py-3 md:py-0">
                              <td className="md:table-cell flex justify-between items-center md:block py-1 md:py-3">
                                <span className="text-[#64748b] text-xs md:hidden">Employee</span>
                                <span className="text-white font-medium text-sm">{request.employee_name}</span>
                              </td>
                              <td className="md:table-cell flex justify-between items-center md:block py-1 md:py-3">
                                <span className="text-[#64748b] text-xs md:hidden">Type</span>
                                <div className="flex items-center gap-1.5">
                                  <Icon className="w-3.5 h-3.5" style={{ color: config?.color }} />
                                  <span className="text-sm" style={{ color: config?.color }}>{config?.label}</span>
                                </div>
                              </td>
                              <td className="md:table-cell flex justify-between items-center md:block py-1 md:py-3">
                                <span className="text-[#64748b] text-xs md:hidden">Dates</span>
                                <span className="text-[#f8fafc] text-sm">{formatDates(request.dates, request.is_half_day)}</span>
                              </td>
                              <td className="md:table-cell flex justify-between items-center md:block py-1 md:py-3">
                                <span className="text-[#64748b] text-xs md:hidden">Days</span>
                                <span className="text-[#f8fafc] text-sm">{request.dates.length}</span>
                              </td>
                              <td className="md:table-cell flex justify-end items-center md:block py-2 md:py-3 md:text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <Button
                                    data-testid={`approve-btn-${request.id}`}
                                    size="sm"
                                    onClick={() => setConfirmDialog({ open: true, type: "approve", request })}
                                    disabled={actionLoading === request.id}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 md:h-7 px-3 md:px-2 text-xs"
                                  >
                                    <Check className="w-3.5 h-3.5 md:w-3 md:h-3 md:mr-1" />
                                    <span className="hidden md:inline">Approve</span>
                                    <span className="md:hidden ml-1">Approve</span>
                                  </Button>
                                  <Button
                                    data-testid={`reject-btn-${request.id}`}
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setConfirmDialog({ open: true, type: "reject", request })}
                                    disabled={actionLoading === request.id}
                                    className="border-red-500/50 text-red-400 hover:bg-red-500/20 h-8 md:h-7 px-3 md:px-2 text-xs"
                                  >
                                    <X className="w-3.5 h-3.5 md:w-3 md:h-3 md:mr-1" />
                                    <span className="hidden md:inline">Reject</span>
                                    <span className="md:hidden ml-1">Reject</span>
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>

            {/* Request History */}
            <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="all-requests-card">
              <CardHeader className="border-b border-[#1e293b] py-3 px-4">
                <CardTitle className="text-base font-['Outfit'] text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#38bdf8]" />
                  Request History
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {allRequests.length === 0 ? (
                  <div className="p-6 text-center text-[#64748b]">
                    <Calendar className="w-10 h-10 mx-auto mb-2 text-[#334155]" />
                    <p className="text-sm">No requests yet.</p>
                  </div>
                ) : (
                  <ScrollArea className="max-h-[300px]">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Type</th>
                          <th>Dates</th>
                          <th>Status</th>
                          <th className="text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {allRequests
                          .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                          .map(request => {
                            const config = PTO_CONFIG[request.pto_type];
                            const Icon = config?.icon || Calendar;
                            return (
                              <tr key={request.id} data-testid={`request-row-${request.id}`}>
                                <td>
                                  <span className="text-white font-medium text-sm">{request.employee_name}</span>
                                </td>
                                <td>
                                  <div className="flex items-center gap-1.5">
                                    <Icon className="w-3.5 h-3.5" style={{ color: config?.color }} />
                                    <span className="text-sm" style={{ color: config?.color }}>{config?.label}</span>
                                  </div>
                                </td>
                                <td className="text-[#f8fafc] text-sm">{formatDates(request.dates, request.is_half_day)}</td>
                                <td>{getStatusBadge(request.status, request.auto_approved)}</td>
                                <td className="text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-[#64748b] hover:text-white"
                                      onClick={() => {
                                        setEditPto({
                                          request: request,
                                          dates: request.dates.join(", "),
                                          pto_type: request.pto_type,
                                          is_half_day: request.is_half_day || false
                                        });
                                        setEditPtoModal(true);
                                      }}
                                      data-testid={`edit-request-${request.id}`}
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-7 w-7 text-[#64748b] hover:text-red-400"
                                      onClick={() => setDeleteRequestDialog({ open: true, request })}
                                      data-testid={`delete-request-${request.id}`}
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {/* Company Holidays */}
            <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="company-holidays-card">
              <CardHeader className="border-b border-[#1e293b] py-3 px-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-['Outfit'] text-white flex items-center gap-2">
                    <CalendarOff className="w-4 h-4 text-red-400" />
                    Company Holidays
                  </CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setNewHoliday({ date: "", name: "" });
                      setHolidayModal({ open: true, mode: "add", date: null });
                    }}
                    className="h-7 px-2 text-xs border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]"
                    data-testid="add-holiday-btn"
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Add
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-[#1e293b] max-h-[400px] overflow-y-auto md:max-h-none">
                    {companyHolidays.map(bd => (
                      <div key={bd.id} className="flex items-center justify-between p-3 hover:bg-[#1e293b]/50" data-testid={`holiday-${bd.id}`}>
                        <div>
                          <p className="text-sm text-white">{bd.name}</p>
                          <p className="text-xs text-[#64748b]">{format(parseDate(bd.date), "MMM d, yyyy")}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-[#64748b] hover:text-white"
                            onClick={() => {
                              setNewHoliday({ date: bd.date, name: bd.name });
                              setHolidayModal({ open: true, mode: "edit", date: bd });
                            }}
                            data-testid={`edit-holiday-${bd.id}`}
                          >
                            <Pencil className="w-3 h-3" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7 text-[#64748b] hover:text-red-400"
                            onClick={() => setDeleteHolidayDialog({ open: true, holiday: bd })}
                            data-testid={`delete-holiday-${bd.id}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>

            {/* Employee Balances */}
            <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="employee-balances-card">
              <CardHeader className="border-b border-[#1e293b] py-3 px-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-['Outfit'] text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#818cf8]" />
                    Employee Balances
                  </CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setYearEndDialog(true)}
                    className="h-7 px-2 text-xs border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]"
                    data-testid="year-end-reset-btn"
                  >
                    <RotateCcw className="w-3 h-3 mr-1" />
                    Year-End Reset
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="max-h-[500px]">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th className="text-center">V</th>
                        <th className="text-center">M</th>
                        <th className="text-center">C</th>
                        <th className="text-center">B</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employees.map(emp => (
                        <tr key={emp.id} data-testid={`employee-balance-${emp.id}`} className="cursor-pointer hover:bg-[#1e293b]/70"
                          onClick={() => {
                            setEditBalance({
                              employee: emp,
                              vacation: emp.vacation_balance,
                              mydays: emp.mydays_balance,
                              caregiving: emp.caregiving_balance,
                              bereavement: emp.bereavement_balance
                            });
                            setEditBalanceModal(true);
                          }}
                        >
                          <td>
                            <span className="text-white font-medium text-sm">{emp.name}</span>
                          </td>
                          <td className="text-center">
                            <span className="text-[#22d3ee] font-semibold text-sm">{formatBalance(emp.vacation_balance)}</span>
                          </td>
                          <td className="text-center">
                            <span className="text-[#c084fc] font-semibold text-sm">{formatBalance(emp.mydays_balance)}</span>
                          </td>
                          <td className="text-center">
                            <span className="text-[#f472b6] font-semibold text-sm">{formatBalance(emp.caregiving_balance)}</span>
                          </td>
                          <td className="text-center">
                            <span className="text-[#94a3b8] font-semibold text-sm">{formatBalance(emp.bereavement_balance)}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Confirmation Dialog */}
      <AlertDialog 
        open={confirmDialog.open} 
        onOpenChange={(open) => !open && setConfirmDialog({ open: false, type: null, request: null })}
      >
        <AlertDialogContent className="bg-[#0f172a] border-[#1e293b]" data-testid="confirm-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white font-['Outfit']">
              {confirmDialog.type === "approve" ? "Approve Request?" : "Reject Request?"}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[#94a3b8]">
              {confirmDialog.request && (
                <>
                  {confirmDialog.type === "approve" 
                    ? `This will approve ${confirmDialog.request.employee_name}'s ${confirmDialog.request.dates.length}-day ${confirmDialog.request.pto_type} request.`
                    : `This will reject ${confirmDialog.request.employee_name}'s request.`
                  }
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-testid="confirm-action-btn"
              onClick={() => {
                if (confirmDialog.type === "approve") {
                  handleApprove(confirmDialog.request);
                } else {
                  handleReject(confirmDialog.request);
                }
              }}
              className={
                confirmDialog.type === "approve"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-red-600 hover:bg-red-700 text-white"
              }
            >
              {confirmDialog.type === "approve" ? "Approve" : "Reject"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit Balance Modal */}
      <Dialog open={editBalanceModal} onOpenChange={setEditBalanceModal}>
        <DialogContent className="bg-[#0f172a] border-[#1e293b] text-white max-w-sm" data-testid="edit-balance-modal">
          <DialogHeader>
            <DialogTitle className="font-['Outfit']">
              Edit Balances - {editBalance.employee?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">Vacation Days</label>
              <Input
                type="number"
                step="0.5"
                value={editBalance.vacation}
                onChange={(e) => setEditBalance(prev => ({ ...prev, vacation: e.target.value }))}
                className="bg-[#1e293b] border-[#334155] text-white"
              />
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">MyDays</label>
              <Input
                type="number"
                step="0.5"
                value={editBalance.mydays}
                onChange={(e) => setEditBalance(prev => ({ ...prev, mydays: e.target.value }))}
                className="bg-[#1e293b] border-[#334155] text-white"
              />
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">Caregiving Days</label>
              <Input
                type="number"
                step="0.5"
                value={editBalance.caregiving}
                onChange={(e) => setEditBalance(prev => ({ ...prev, caregiving: e.target.value }))}
                className="bg-[#1e293b] border-[#334155] text-white"
              />
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">Bereavement Days</label>
              <Input
                type="number"
                step="0.5"
                value={editBalance.bereavement}
                onChange={(e) => setEditBalance(prev => ({ ...prev, bereavement: e.target.value }))}
                className="bg-[#1e293b] border-[#334155] text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditBalanceModal(false)}
              className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleEditBalance}
              className="bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617]"
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Year-End Reset Confirmation */}
      <AlertDialog open={yearEndDialog} onOpenChange={setYearEndDialog}>
        <AlertDialogContent className="bg-[#0f172a] border-[#1e293b]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white font-['Outfit']">Year-End Reset</AlertDialogTitle>
            <AlertDialogDescription className="text-[#94a3b8]">
              This will reset all employee balances for the new year:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Vacation: 15 days + up to 5 carry-over from unused balance</li>
                <li>MyDays: Reset to 7 days</li>
                <li>Caregiving: Reset to 5 days</li>
                <li>Bereavement: Reset to 5 days</li>
              </ul>
              <p className="mt-3 text-amber-400">This action cannot be undone.</p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleYearEndReset}
              className="bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617]"
            >
              Run Year-End Reset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit PTO Modal */}
      <Dialog open={editPtoModal} onOpenChange={setEditPtoModal}>
        <DialogContent className="bg-[#0f172a] border-[#1e293b] text-white max-w-md" data-testid="edit-pto-modal">
          <DialogHeader>
            <DialogTitle className="font-['Outfit']">
              Edit PTO - {editPto.request?.employee_name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">PTO Type</label>
              <Select value={editPto.pto_type} onValueChange={(val) => setEditPto(prev => ({ ...prev, pto_type: val }))}>
                <SelectTrigger className="bg-[#1e293b] border-[#334155] text-white" data-testid="edit-pto-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1e293b] border-[#334155]">
                  <SelectItem value="vacation" className="text-white hover:bg-[#334155]">Vacation</SelectItem>
                  <SelectItem value="mydays" className="text-white hover:bg-[#334155]">MyDays</SelectItem>
                  <SelectItem value="caregiving" className="text-white hover:bg-[#334155]">Caregiving</SelectItem>
                  <SelectItem value="bereavement" className="text-white hover:bg-[#334155]">Bereavement</SelectItem>
                  <SelectItem value="sick" className="text-white hover:bg-[#334155]">Sick</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">Dates (YYYY-MM-DD, comma separated)</label>
              <Input
                type="text"
                value={editPto.dates}
                onChange={(e) => setEditPto(prev => ({ ...prev, dates: e.target.value }))}
                placeholder="2026-01-15, 2026-01-16"
                className="bg-[#1e293b] border-[#334155] text-white placeholder:text-[#64748b]"
                data-testid="edit-pto-dates-input"
              />
            </div>
            <div className="flex items-center space-x-3">
              <Checkbox 
                id="edit-half-day" 
                checked={editPto.is_half_day}
                onCheckedChange={(checked) => setEditPto(prev => ({ ...prev, is_half_day: checked }))}
                className="border-[#64748b] data-[state=checked]:bg-[#38bdf8] data-[state=checked]:border-[#38bdf8]"
              />
              <Label htmlFor="edit-half-day" className="text-sm text-white cursor-pointer">
                Half-day (0.5 days per date)
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditPtoModal(false)}
              className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleEditPto}
              className="bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617]"
              data-testid="save-edit-pto-btn"
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Request Confirmation */}
      <AlertDialog open={deleteRequestDialog.open} onOpenChange={(open) => !open && setDeleteRequestDialog({ open: false, request: null })}>
        <AlertDialogContent className="bg-[#0f172a] border-[#1e293b]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white font-['Outfit']">Delete Request?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#94a3b8]">
              {deleteRequestDialog.request && (
                <>
                  This will delete {deleteRequestDialog.request.employee_name}'s {deleteRequestDialog.request.pto_type} request.
                  {deleteRequestDialog.request.status === "approved" && " Their balance will be refunded."}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => handleDeleteRequest(deleteRequestDialog.request)}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add PTO Modal */}
      <Dialog open={addPtoModal} onOpenChange={setAddPtoModal}>
        <DialogContent className="bg-[#0f172a] border-[#1e293b] text-white max-w-md" data-testid="add-pto-modal">
          <DialogHeader>
            <DialogTitle className="font-['Outfit']">Add PTO for Employee</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">Employee</label>
              <Select value={newPto.employee_id} onValueChange={(val) => setNewPto(prev => ({ ...prev, employee_id: val }))}>
                <SelectTrigger className="bg-[#1e293b] border-[#334155] text-white" data-testid="employee-select">
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent className="bg-[#1e293b] border-[#334155]">
                  {employees.map(emp => (
                    <SelectItem key={emp.id} value={emp.id} className="text-white hover:bg-[#334155]">
                      {emp.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">PTO Type</label>
              <Select value={newPto.pto_type} onValueChange={(val) => setNewPto(prev => ({ ...prev, pto_type: val }))}>
                <SelectTrigger className="bg-[#1e293b] border-[#334155] text-white" data-testid="pto-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-[#1e293b] border-[#334155]">
                  <SelectItem value="vacation" className="text-white hover:bg-[#334155]">Vacation</SelectItem>
                  <SelectItem value="mydays" className="text-white hover:bg-[#334155]">MyDays</SelectItem>
                  <SelectItem value="caregiving" className="text-white hover:bg-[#334155]">Caregiving</SelectItem>
                  <SelectItem value="bereavement" className="text-white hover:bg-[#334155]">Bereavement</SelectItem>
                  <SelectItem value="sick" className="text-white hover:bg-[#334155]">Sick</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">Dates (YYYY-MM-DD, comma or space separated)</label>
              <Input
                type="text"
                value={newPto.dates}
                onChange={(e) => setNewPto(prev => ({ ...prev, dates: e.target.value }))}
                placeholder="2026-01-15, 2026-01-16"
                className="bg-[#1e293b] border-[#334155] text-white placeholder:text-[#64748b]"
                data-testid="pto-dates-input"
              />
            </div>
            <div className="flex items-center space-x-3">
              <Checkbox 
                id="add-half-day" 
                checked={newPto.is_half_day}
                onCheckedChange={(checked) => setNewPto(prev => ({ ...prev, is_half_day: checked }))}
                className="border-[#64748b] data-[state=checked]:bg-[#38bdf8] data-[state=checked]:border-[#38bdf8]"
              />
              <Label htmlFor="add-half-day" className="text-sm text-white cursor-pointer">
                Half-day (0.5 days per date)
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddPtoModal(false)}
              className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddPto}
              className="bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617]"
              data-testid="save-pto-btn"
            >
              Add PTO
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Company Holiday Modal */}
      <Dialog open={holidayModal.open} onOpenChange={(open) => !open && setHolidayModal({ open: false, mode: "add", date: null })}>
        <DialogContent className="bg-[#0f172a] border-[#1e293b] text-white max-w-sm" data-testid="holiday-modal">
          <DialogHeader>
            <DialogTitle className="font-['Outfit']">
              {holidayModal.mode === "edit" ? "Edit Company Holiday" : "Add Company Holiday"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">Date</label>
              <Input
                type="date"
                value={newHoliday.date}
                onChange={(e) => setNewHoliday(prev => ({ ...prev, date: e.target.value }))}
                className="bg-[#1e293b] border-[#334155] text-white"
                data-testid="holiday-date-input"
              />
            </div>
            <div>
              <label className="text-sm text-[#94a3b8] mb-1.5 block">Name/Reason</label>
              <Input
                type="text"
                value={newHoliday.name}
                onChange={(e) => setNewHoliday(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g., Company Holiday"
                className="bg-[#1e293b] border-[#334155] text-white placeholder:text-[#64748b]"
                data-testid="holiday-name-input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setHolidayModal({ open: false, mode: "add", date: null })}
              className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddHoliday}
              className="bg-[#38bdf8] hover:bg-[#0ea5e9] text-[#020617]"
              data-testid="save-holiday-btn"
            >
              {holidayModal.mode === "edit" ? "Save Changes" : "Add Date"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Holiday Confirmation */}
      <AlertDialog open={deleteHolidayDialog.open} onOpenChange={(open) => !open && setDeleteHolidayDialog({ open: false, holiday: null })}>
        <AlertDialogContent className="bg-[#0f172a] border-[#1e293b]">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white font-['Outfit']">Delete Company Holiday?</AlertDialogTitle>
            <AlertDialogDescription className="text-[#94a3b8]">
              {deleteHolidayDialog.holiday && (
                <>This will remove "{deleteHolidayDialog.holiday.name}" from company holidays.</>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteHoliday}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
