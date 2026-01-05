import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  RefreshCw
} from "lucide-react";
import { API } from "@/App";
import { format } from "date-fns";

const PTO_CONFIG = {
  vacation: { label: "Vacation", icon: Palmtree, color: "#22d3ee" },
  mydays: { label: "MyDays", icon: Sparkles, color: "#c084fc" },
  caregiving: { label: "Caregiving", icon: Heart, color: "#f472b6" },
};

export default function AdminDashboard({ onLogout }) {
  const [pendingRequests, setPendingRequests] = useState([]);
  const [allRequests, setAllRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: null, request: null });

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [pendingRes, allRes, employeesRes] = await Promise.all([
        axios.get(`${API}/admin/pending`),
        axios.get(`${API}/pto-requests`),
        axios.get(`${API}/employees`)
      ]);
      setPendingRequests(pendingRes.data);
      setAllRequests(allRes.data);
      setEmployees(employeesRes.data);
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

  const formatDates = (dates) => {
    if (dates.length === 1) {
      return format(new Date(dates[0]), "MMM d, yyyy");
    }
    const sorted = [...dates].sort();
    return `${format(new Date(sorted[0]), "MMM d")} - ${format(new Date(sorted[sorted.length - 1]), "MMM d, yyyy")}`;
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/50">Approved</Badge>;
      case "rejected":
        return <Badge className="bg-red-500/20 text-red-400 border-red-500/50">Rejected</Badge>;
      default:
        return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/50">Pending</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-[#020617]" data-testid="admin-dashboard">
      {/* Header */}
      <header className="bg-[#0f172a] border-b border-[#1e293b] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1e293b] flex items-center justify-center">
                <Calendar className="w-5 h-5 text-[#38bdf8]" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-white font-['Outfit']">Admin Panel</h1>
                <p className="text-xs text-[#64748b]">Manage PTO Requests</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button
                data-testid="refresh-btn"
                variant="ghost"
                size="icon"
                onClick={fetchData}
                disabled={loading}
                className="text-[#94a3b8] hover:text-white hover:bg-[#1e293b]"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
              <Button
                data-testid="admin-logout-btn"
                variant="ghost"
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="pending-count-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#94a3b8] mb-1">Pending Requests</p>
                  <p className="text-3xl font-bold text-[#facc15] font-['Outfit']">
                    {pendingRequests.length}
                  </p>
                </div>
                <Clock className="w-8 h-8 text-[#facc15]" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="total-requests-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#94a3b8] mb-1">Total Requests</p>
                  <p className="text-3xl font-bold text-white font-['Outfit']">
                    {allRequests.length}
                  </p>
                </div>
                <Calendar className="w-8 h-8 text-[#38bdf8]" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="employees-count-card">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#94a3b8] mb-1">Team Members</p>
                  <p className="text-3xl font-bold text-white font-['Outfit']">
                    {employees.length}
                  </p>
                </div>
                <Users className="w-8 h-8 text-[#818cf8]" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Pending Requests */}
        <Card className="bg-[#0f172a] border-[#1e293b] mb-8" data-testid="pending-requests-card">
          <CardHeader className="border-b border-[#1e293b]">
            <CardTitle className="text-xl font-['Outfit'] text-white flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#facc15]" />
              Pending Approvals
              {pendingRequests.length > 0 && (
                <span className="ml-2 px-2 py-0.5 text-sm bg-[#facc15]/20 text-[#facc15] rounded-full">
                  {pendingRequests.length}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {pendingRequests.length === 0 ? (
              <div className="p-8 text-center text-[#64748b]">
                <Check className="w-12 h-12 mx-auto mb-3 text-emerald-500" />
                <p>All caught up! No pending requests.</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[400px]">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Type</th>
                      <th>Dates</th>
                      <th>Days</th>
                      <th>Requested</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingRequests.map(request => {
                      const config = PTO_CONFIG[request.pto_type];
                      const Icon = config?.icon || Calendar;
                      return (
                        <tr key={request.id} data-testid={`pending-request-${request.id}`}>
                          <td>
                            <span className="text-white font-medium">{request.employee_name}</span>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <Icon className="w-4 h-4" style={{ color: config?.color }} />
                              <span style={{ color: config?.color }}>{config?.label}</span>
                            </div>
                          </td>
                          <td className="text-[#f8fafc]">{formatDates(request.dates)}</td>
                          <td className="text-[#f8fafc]">{request.dates.length}</td>
                          <td className="text-[#94a3b8] text-sm">
                            {format(new Date(request.created_at), "MMM d, h:mm a")}
                          </td>
                          <td className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                data-testid={`approve-btn-${request.id}`}
                                size="sm"
                                onClick={() => setConfirmDialog({ open: true, type: "approve", request })}
                                disabled={actionLoading === request.id}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                <Check className="w-4 h-4 mr-1" />
                                Approve
                              </Button>
                              <Button
                                data-testid={`reject-btn-${request.id}`}
                                size="sm"
                                variant="outline"
                                onClick={() => setConfirmDialog({ open: true, type: "reject", request })}
                                disabled={actionLoading === request.id}
                                className="border-red-500/50 text-red-400 hover:bg-red-500/20"
                              >
                                <X className="w-4 h-4 mr-1" />
                                Reject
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

        {/* All Requests History */}
        <Card className="bg-[#0f172a] border-[#1e293b]" data-testid="all-requests-card">
          <CardHeader className="border-b border-[#1e293b]">
            <CardTitle className="text-xl font-['Outfit'] text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-[#38bdf8]" />
              Request History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {allRequests.length === 0 ? (
              <div className="p-8 text-center text-[#64748b]">
                <Calendar className="w-12 h-12 mx-auto mb-3 text-[#334155]" />
                <p>No requests yet.</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[400px]">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th>Type</th>
                      <th>Dates</th>
                      <th>Days</th>
                      <th>Status</th>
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
                              <span className="text-white font-medium">{request.employee_name}</span>
                            </td>
                            <td>
                              <div className="flex items-center gap-2">
                                <Icon className="w-4 h-4" style={{ color: config?.color }} />
                                <span style={{ color: config?.color }}>{config?.label}</span>
                              </div>
                            </td>
                            <td className="text-[#f8fafc]">{formatDates(request.dates)}</td>
                            <td className="text-[#f8fafc]">{request.dates.length}</td>
                            <td>{getStatusBadge(request.status)}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Employee Balances */}
        <Card className="bg-[#0f172a] border-[#1e293b] mt-8" data-testid="employee-balances-card">
          <CardHeader className="border-b border-[#1e293b]">
            <CardTitle className="text-xl font-['Outfit'] text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-[#818cf8]" />
              Employee Balances
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="max-h-[400px]">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th className="text-center">Vacation</th>
                    <th className="text-center">MyDays</th>
                    <th className="text-center">Caregiving</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map(emp => (
                    <tr key={emp.id} data-testid={`employee-balance-${emp.id}`}>
                      <td>
                        <span className="text-white font-medium">{emp.name}</span>
                      </td>
                      <td className="text-center">
                        <span className="text-[#22d3ee] font-semibold">{emp.vacation_balance}</span>
                        <span className="text-[#64748b]"> / 15</span>
                      </td>
                      <td className="text-center">
                        <span className="text-[#c084fc] font-semibold">{emp.mydays_balance}</span>
                        <span className="text-[#64748b]"> / 7</span>
                      </td>
                      <td className="text-center">
                        <span className="text-[#f472b6] font-semibold">{emp.caregiving_balance}</span>
                        <span className="text-[#64748b]"> / 5</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </ScrollArea>
          </CardContent>
        </Card>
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
                    ? `This will approve ${confirmDialog.request.employee_name}'s ${confirmDialog.request.dates.length}-day ${confirmDialog.request.pto_type} request and deduct from their balance.`
                    : `This will reject ${confirmDialog.request.employee_name}'s request. They can submit a new request later.`
                  }
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel 
              className="border-[#1e293b] text-[#94a3b8] hover:bg-[#1e293b]"
              data-testid="cancel-confirm-btn"
            >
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
    </div>
  );
}
