from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import asyncio
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone
import resend

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configuration
ADMIN_PIN = os.environ.get('ADMIN_PIN', '1234')
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'kristopher.muniz@nbcuni.com')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'Identity Ops PTO <onboarding@resend.dev>')
resend.api_key = os.environ.get('RESEND_API_KEY', '')

# Employee list with PTO balances
EMPLOYEES = [
    {"name": "Alex C", "first_name": "Alex"},
    {"name": "Dino M", "first_name": "Dino"},
    {"name": "Grant T", "first_name": "Grant"},
    {"name": "Kris E", "first_name": "Kris"},
    {"name": "Leon B", "first_name": "Leon"},
    {"name": "Nicole B", "first_name": "Nicole"},
    {"name": "Rob B", "first_name": "Rob"},
    {"name": "Sam T", "first_name": "Sam"},
]

# Default PTO allowances per year
DEFAULT_PTO = {
    "vacation": 15,
    "mydays": 7,
    "caregiving": 5,
    "bereavement": 5
}

# US Holidays for 2026 (pre-populated company holidays)
DEFAULT_COMPANY_HOLIDAYS = [
    {"date": "2026-01-01", "name": "New Year's Day", "is_custom": False},
    {"date": "2026-01-19", "name": "Martin Luther King Jr. Day", "is_custom": False},
    {"date": "2026-02-16", "name": "Presidents' Day", "is_custom": False},
    {"date": "2026-05-25", "name": "Memorial Day", "is_custom": False},
    {"date": "2026-07-03", "name": "Independence Day (Observed)", "is_custom": False},
    {"date": "2026-07-04", "name": "Independence Day", "is_custom": False},
    {"date": "2026-09-07", "name": "Labor Day", "is_custom": False},
    {"date": "2026-10-12", "name": "Columbus Day", "is_custom": False},
    {"date": "2026-11-11", "name": "Veterans Day", "is_custom": False},
    {"date": "2026-11-26", "name": "Thanksgiving Day", "is_custom": False},
    {"date": "2026-11-27", "name": "Day After Thanksgiving", "is_custom": False},
    {"date": "2026-12-24", "name": "Christmas Eve", "is_custom": False},
    {"date": "2026-12-25", "name": "Christmas Day", "is_custom": False},
    {"date": "2026-12-31", "name": "New Year's Eve", "is_custom": False},
]

# Models
class Employee(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    first_name: str
    email: Optional[str] = None
    vacation_balance: float = DEFAULT_PTO["vacation"]
    mydays_balance: float = DEFAULT_PTO["mydays"]
    caregiving_balance: float = DEFAULT_PTO["caregiving"]
    bereavement_balance: float = DEFAULT_PTO["bereavement"]

class EmployeeResponse(BaseModel):
    id: str
    name: str
    first_name: str
    email: Optional[str] = None
    vacation_balance: float
    mydays_balance: float
    caregiving_balance: float
    bereavement_balance: float

class PTORequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    employee_id: str
    employee_name: str
    dates: List[str]
    pto_type: str
    status: str = "pending"
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
    auto_approved: bool = False
    is_half_day: bool = False

class PTORequestCreate(BaseModel):
    employee_id: str
    dates: List[str]
    pto_type: str
    is_half_day: bool = False

class LoginRequest(BaseModel):
    first_name: str

class AdminLoginRequest(BaseModel):
    pin: str

class AdminPTOUpdate(BaseModel):
    dates: List[str]
    pto_type: str
    is_half_day: bool = False

class EmployeeBalanceUpdate(BaseModel):
    vacation_balance: Optional[float] = None
    mydays_balance: Optional[float] = None
    caregiving_balance: Optional[float] = None
    bereavement_balance: Optional[float] = None
    email: Optional[str] = None

class AdminPTOCreate(BaseModel):
    employee_id: str
    dates: List[str]
    pto_type: str
    is_half_day: bool = False

class PTORequestResponse(BaseModel):
    id: str
    employee_id: str
    employee_name: str
    dates: List[str]
    pto_type: str
    status: str
    created_at: str
    auto_approved: bool = False
    is_half_day: bool = False

class CompanyHoliday(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    date: str
    name: str
    is_custom: bool = True

class CompanyHolidayCreate(BaseModel):
    date: str
    name: str

class CompanyHolidayResponse(BaseModel):
    id: str
    date: str
    name: str
    is_custom: bool

# Email helper functions
async def send_email_async(to: str, subject: str, html: str):
    try:
        params = {
            "from": SENDER_EMAIL,
            "to": [to],
            "subject": subject,
            "html": html
        }
        await asyncio.to_thread(resend.Emails.send, params)
        logging.info(f"Email sent to {to}")
    except Exception as e:
        logging.error(f"Failed to send email: {e}")

async def notify_admin_new_request(request: dict):
    admin_url = f"{os.environ.get('APP_URL', 'https://opspto.inbcu.com')}/admin"
    subject = f"🗓️ New PTO Request from {request['employee_name']}"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #38bdf8;">New PTO Request</h2>
        <p><strong>{request['employee_name']}</strong> has requested time off.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Type:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{request['pto_type'].title()}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Days:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{len(request['dates'])} day(s)</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Dates:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{', '.join(request['dates'])}</td></tr>
        </table>
        <p style="margin: 24px 0;">
            <a href="{admin_url}" style="background-color: #38bdf8; color: #020617; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">Review & Approve</a>
        </p>
        <p style="color: #666; font-size: 12px;">Or go to: {admin_url}</p>
    </div>
    """
    await send_email_async(ADMIN_EMAIL, subject, html)

async def notify_admin_auto_approved(request: dict):
    subject = f"✅ Auto-Approved: {request['employee_name']}'s PTO Request"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #22c55e;">PTO Request Auto-Approved</h2>
        <p><strong>{request['employee_name']}</strong>'s request was automatically approved.</p>
        <p style="color: #666; font-size: 14px;">Reason: No conflicts detected and employee has sufficient balance.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Type:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{request['pto_type'].title()}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Days:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{len(request['dates'])} day(s)</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Dates:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{', '.join(request['dates'])}</td></tr>
        </table>
    </div>
    """
    await send_email_async(ADMIN_EMAIL, subject, html)

async def notify_employee_approved(employee_email: Optional[str], employee_name: str, request: dict):
    if not employee_email:
        logging.info(f"No email configured for {employee_name}, skipping approval notification")
        return
    subject = f"✅ Your PTO Request Has Been Approved"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #22c55e;">Request Approved!</h2>
        <p>Hi {employee_name.split()[0]},</p>
        <p>Your time off request has been approved.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Type:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{request['pto_type'].title()}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Dates:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{', '.join(request['dates'])}</td></tr>
        </table>
        <p style="color: #666;">Enjoy your time off!</p>
    </div>
    """
    await send_email_async(employee_email, subject, html)

async def notify_employee_rejected(employee_email: Optional[str], employee_name: str, request: dict):
    if not employee_email:
        logging.info(f"No email configured for {employee_name}, skipping rejection notification")
        return
    subject = f"❌ Your PTO Request Has Been Declined"
    html = f"""
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #ef4444;">Request Declined</h2>
        <p>Hi {employee_name.split()[0]},</p>
        <p>Unfortunately, your time off request has been declined.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Type:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{request['pto_type'].title()}</td></tr>
            <tr><td style="padding: 8px; border-bottom: 1px solid #eee;"><strong>Dates:</strong></td><td style="padding: 8px; border-bottom: 1px solid #eee;">{', '.join(request['dates'])}</td></tr>
        </table>
        <p style="color: #666;">Please speak with your manager if you have questions.</p>
    </div>
    """
    await send_email_async(employee_email, subject, html)

# Initialize data on startup
@app.on_event("startup")
async def startup_db_client():
    # Seed employees if not exist
    count = await db.employees.count_documents({})
    if count == 0:
        for emp in EMPLOYEES:
            employee = Employee(**emp)
            await db.employees.insert_one(employee.model_dump())
        logging.info("Seeded employees into database")
    
    # Seed company holidays if not exist
    holiday_count = await db.company_holidays.count_documents({})
    if holiday_count == 0:
        for bd in DEFAULT_COMPANY_HOLIDAYS:
            holiday = CompanyHoliday(**bd)
            await db.company_holidays.insert_one(holiday.model_dump())
        logging.info("Seeded company holidays into database")
    
    # Add bereavement_balance to existing employees if missing
    await db.employees.update_many(
        {"bereavement_balance": {"$exists": False}},
        {"$set": {"bereavement_balance": DEFAULT_PTO["bereavement"]}}
    )

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Employee login
@api_router.post("/login")
async def login(request: LoginRequest):
    first_name = request.first_name.strip().lower()
    
    # Handle guest login
    if first_name == "guest":
        return {
            "id": "guest",
            "name": "Guest",
            "first_name": "Guest",
            "isGuest": True,
            "vacation_balance": 0,
            "mydays_balance": 0,
            "caregiving_balance": 0,
            "bereavement_balance": 0
        }
    
    employee = await db.employees.find_one(
        {"first_name": {"$regex": f"^{first_name}$", "$options": "i"}},
        {"_id": 0}
    )
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

# Admin login
@api_router.post("/admin/login")
async def admin_login(request: AdminLoginRequest):
    if request.pin != ADMIN_PIN:
        raise HTTPException(status_code=401, detail="Invalid PIN")
    return {"success": True, "message": "Admin authenticated"}

# Get all employees
@api_router.get("/employees", response_model=List[EmployeeResponse])
async def get_employees():
    employees = await db.employees.find({}, {"_id": 0}).to_list(100)
    return employees

# Get employee by ID
@api_router.get("/employees/{employee_id}")
async def get_employee(employee_id: str):
    employee = await db.employees.find_one({"id": employee_id}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee

# Get all PTO requests
@api_router.get("/pto-requests", response_model=List[PTORequestResponse])
async def get_pto_requests():
    requests = await db.pto_requests.find({}, {"_id": 0}).to_list(1000)
    return requests

# Get PTO requests by employee
@api_router.get("/pto-requests/employee/{employee_id}", response_model=List[PTORequestResponse])
async def get_employee_pto_requests(employee_id: str):
    requests = await db.pto_requests.find(
        {"employee_id": employee_id},
        {"_id": 0}
    ).to_list(1000)
    return requests

# Get pending PTO requests (admin)
@api_router.get("/admin/pending", response_model=List[PTORequestResponse])
async def get_pending_requests():
    requests = await db.pto_requests.find(
        {"status": "pending"},
        {"_id": 0}
    ).to_list(1000)
    return requests

# Check for conflicts on dates
async def check_conflicts(dates: List[str], exclude_employee_id: str = None) -> dict:
    conflicts = {}
    for date in dates:
        # Check for approved PTO on this date
        query = {"dates": date, "status": "approved"}
        if exclude_employee_id:
            query["employee_id"] = {"$ne": exclude_employee_id}
        
        existing = await db.pto_requests.find(query, {"_id": 0}).to_list(100)
        if existing:
            conflicts[date] = [req["employee_name"] for req in existing]
    return conflicts

# Get coverage warnings for dates
@api_router.post("/coverage-check")
async def check_coverage(dates: List[str]):
    conflicts = await check_conflicts(dates)
    return {"conflicts": conflicts, "has_conflicts": len(conflicts) > 0}

# Create PTO request
@api_router.post("/pto-requests", response_model=PTORequestResponse)
async def create_pto_request(request: PTORequestCreate):
    # Get employee
    employee = await db.employees.find_one({"id": request.employee_id}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check for company holidays
    company_holidays = await db.company_holidays.find({}, {"_id": 0}).to_list(100)
    holiday_set = {bd["date"] for bd in company_holidays}
    blocked_dates = [d for d in request.dates if d in holiday_set]
    if blocked_dates:
        blocked_names = [next((bd["name"] for bd in company_holidays if bd["date"] == d), d) for d in blocked_dates]
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot request time off on company holidays: {', '.join(blocked_names)}"
        )
    
    # For non-sick/bereavement PTO, check balance
    if request.pto_type not in ["sick", "bereavement"]:
        balance_key = f"{request.pto_type}_balance"
        if balance_key not in employee:
            raise HTTPException(status_code=400, detail="Invalid PTO type")
        
        current_balance = employee[balance_key]
        days_requested = len(request.dates) * (0.5 if request.is_half_day else 1)
        
        if days_requested > current_balance:
            raise HTTPException(
                status_code=400, 
                detail=f"Insufficient {request.pto_type} balance. Available: {current_balance}, Requested: {days_requested}"
            )
    
    # Check for conflicts (for auto-approval logic)
    conflicts = await check_conflicts(request.dates, request.employee_id)
    can_auto_approve = len(conflicts) == 0 and request.pto_type not in ["sick", "bereavement"]
    
    # Create request
    pto_request = PTORequest(
        employee_id=request.employee_id,
        employee_name=employee["name"],
        dates=request.dates,
        pto_type=request.pto_type,
        status="approved" if can_auto_approve else "pending",
        auto_approved=can_auto_approve,
        is_half_day=request.is_half_day
    )
    
    await db.pto_requests.insert_one(pto_request.model_dump())
    
    # If auto-approved, deduct balance
    if can_auto_approve:
        balance_key = f"{request.pto_type}_balance"
        days_used = len(request.dates) * (0.5 if request.is_half_day else 1)
        new_balance = employee[balance_key] - days_used
        await db.employees.update_one(
            {"id": request.employee_id},
            {"$set": {balance_key: new_balance}}
        )
        # No email notification for auto-approved requests
    else:
        # Send new request notification to admin (only for pending requests)
        asyncio.create_task(notify_admin_new_request(pto_request.model_dump()))
    
    return pto_request.model_dump()

# Cancel PTO request (employee)
@api_router.delete("/pto-requests/{request_id}")
async def cancel_pto_request(request_id: str, employee_id: str):
    pto_request = await db.pto_requests.find_one({"id": request_id}, {"_id": 0})
    if not pto_request:
        raise HTTPException(status_code=404, detail="PTO request not found")
    
    if pto_request["employee_id"] != employee_id:
        raise HTTPException(status_code=403, detail="Not authorized to cancel this request")
    
    if pto_request["status"] == "approved":
        # Refund balance if not sick/bereavement days
        if pto_request["pto_type"] not in ["sick", "bereavement"]:
            employee = await db.employees.find_one({"id": employee_id})
            balance_key = f"{pto_request['pto_type']}_balance"
            is_half_day = pto_request.get("is_half_day", False)
            days_refund = len(pto_request["dates"]) * (0.5 if is_half_day else 1)
            new_balance = employee[balance_key] + days_refund
            await db.employees.update_one(
                {"id": employee_id},
                {"$set": {balance_key: new_balance}}
            )
    
    await db.pto_requests.delete_one({"id": request_id})
    return {"success": True, "message": "Request cancelled"}

# Approve PTO request (admin)
@api_router.put("/pto-requests/{request_id}/approve")
async def approve_pto_request(request_id: str):
    pto_request = await db.pto_requests.find_one({"id": request_id}, {"_id": 0})
    if not pto_request:
        raise HTTPException(status_code=404, detail="PTO request not found")
    
    if pto_request["status"] != "pending":
        raise HTTPException(status_code=400, detail="Request is not pending")
    
    # Deduct from employee balance (except sick/bereavement days)
    if pto_request["pto_type"] not in ["sick", "bereavement"]:
        employee = await db.employees.find_one({"id": pto_request["employee_id"]})
        if not employee:
            raise HTTPException(status_code=404, detail="Employee not found")
        
        balance_key = f"{pto_request['pto_type']}_balance"
        is_half_day = pto_request.get("is_half_day", False)
        days_used = len(pto_request["dates"]) * (0.5 if is_half_day else 1)
        new_balance = employee[balance_key] - days_used
        
        if new_balance < 0:
            raise HTTPException(status_code=400, detail="Insufficient balance")
        
        await db.employees.update_one(
            {"id": pto_request["employee_id"]},
            {"$set": {balance_key: new_balance}}
        )
    
    # Update request status
    await db.pto_requests.update_one(
        {"id": request_id},
        {"$set": {"status": "approved"}}
    )
    
    # Get employee email for notification
    employee = await db.employees.find_one({"id": pto_request["employee_id"]}, {"_id": 0})
    employee_email = employee.get("email") if employee else None
    
    # Send notification to employee
    asyncio.create_task(notify_employee_approved(employee_email, pto_request["employee_name"], pto_request))
    
    return {"success": True, "message": "Request approved"}

# Reject PTO request (admin)
@api_router.put("/pto-requests/{request_id}/reject")
async def reject_pto_request(request_id: str):
    pto_request = await db.pto_requests.find_one({"id": request_id}, {"_id": 0})
    if not pto_request:
        raise HTTPException(status_code=404, detail="PTO request not found")
    
    if pto_request["status"] != "pending":
        raise HTTPException(status_code=400, detail="Request is not pending")
    
    await db.pto_requests.update_one(
        {"id": request_id},
        {"$set": {"status": "rejected"}}
    )
    
    # Get employee email for notification
    employee = await db.employees.find_one({"id": pto_request["employee_id"]}, {"_id": 0})
    employee_email = employee.get("email") if employee else None
    
    # Send notification to employee
    asyncio.create_task(notify_employee_rejected(employee_email, pto_request["employee_name"], pto_request))
    
    return {"success": True, "message": "Request rejected"}

# Company holidays endpoints
@api_router.get("/company-holidays", response_model=List[CompanyHolidayResponse])
async def get_company_holidays():
    dates = await db.company_holidays.find({}, {"_id": 0}).to_list(100)
    return dates

@api_router.post("/company-holidays", response_model=CompanyHolidayResponse)
async def create_company_holiday(request: CompanyHolidayCreate):
    # Check if date already exists
    existing = await db.company_holidays.find_one({"date": request.date}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Company holiday already exists")
    
    holiday = CompanyHoliday(date=request.date, name=request.name, is_custom=True)
    await db.company_holidays.insert_one(holiday.model_dump())
    return holiday.model_dump()

@api_router.put("/company-holidays/{holiday_id}")
async def update_company_holiday(holiday_id: str, request: CompanyHolidayCreate):
    result = await db.company_holidays.update_one(
        {"id": holiday_id},
        {"$set": {"date": request.date, "name": request.name}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Company holiday not found")
    return {"success": True, "message": "Company holiday updated"}

@api_router.delete("/company-holidays/{holiday_id}")
async def delete_company_holiday(holiday_id: str):
    result = await db.company_holidays.delete_one({"id": holiday_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Company holiday not found")
    return {"success": True, "message": "Company holiday deleted"}

# Admin update employee balances
@api_router.put("/admin/employees/{employee_id}/balance")
async def update_employee_balance(employee_id: str, update: EmployeeBalanceUpdate):
    employee = await db.employees.find_one({"id": employee_id}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    update_fields = {}
    if update.vacation_balance is not None:
        update_fields["vacation_balance"] = update.vacation_balance
    if update.mydays_balance is not None:
        update_fields["mydays_balance"] = update.mydays_balance
    if update.caregiving_balance is not None:
        update_fields["caregiving_balance"] = update.caregiving_balance
    if update.bereavement_balance is not None:
        update_fields["bereavement_balance"] = update.bereavement_balance
    if update.email is not None:
        # Allow empty string to clear email, or set new email
        update_fields["email"] = update.email if update.email else None
    
    if update_fields:
        await db.employees.update_one(
            {"id": employee_id},
            {"$set": update_fields}
        )
    
    return {"success": True, "message": "Employee updated"}

# Year-end carry-over (up to 5 vacation days)
@api_router.post("/admin/year-end-reset")
async def year_end_reset():
    employees = await db.employees.find({}, {"_id": 0}).to_list(100)
    results = []
    
    for emp in employees:
        # Calculate carry-over (max 5 vacation days)
        current_vacation = emp.get("vacation_balance", 0)
        carry_over = min(current_vacation, 5)
        
        # Reset balances with carry-over
        new_balances = {
            "vacation_balance": DEFAULT_PTO["vacation"] + carry_over,
            "mydays_balance": DEFAULT_PTO["mydays"],
            "caregiving_balance": DEFAULT_PTO["caregiving"],
            "bereavement_balance": DEFAULT_PTO["bereavement"]
        }
        
        await db.employees.update_one(
            {"id": emp["id"]},
            {"$set": new_balances}
        )
        
        results.append({
            "name": emp["name"],
            "carry_over": carry_over,
            "new_vacation_balance": new_balances["vacation_balance"]
        })
    
    return {"success": True, "message": "Year-end reset complete", "results": results}

# Admin update PTO request
@api_router.put("/admin/pto-requests/{request_id}")
async def admin_update_pto_request(request_id: str, update: AdminPTOUpdate):
    pto_request = await db.pto_requests.find_one({"id": request_id}, {"_id": 0})
    if not pto_request:
        raise HTTPException(status_code=404, detail="PTO request not found")
    
    employee = await db.employees.find_one({"id": pto_request["employee_id"]}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check for company holidays
    company_holidays = await db.company_holidays.find({}, {"_id": 0}).to_list(100)
    holiday_set = {bd["date"] for bd in company_holidays}
    blocked_dates = [d for d in update.dates if d in holiday_set]
    if blocked_dates:
        blocked_names = [next((bd["name"] for bd in company_holidays if bd["date"] == d), d) for d in blocked_dates]
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot set time off on company holidays: {', '.join(blocked_names)}"
        )
    
    old_days = len(pto_request["dates"]) * (0.5 if pto_request.get("is_half_day", False) else 1)
    new_days = len(update.dates) * (0.5 if update.is_half_day else 1)
    old_type = pto_request["pto_type"]
    new_type = update.pto_type
    
    # Handle balance changes for approved requests
    if pto_request["status"] == "approved":
        # Refund old balance if it was a tracked type
        if old_type not in ["sick", "bereavement"]:
            old_balance_key = f"{old_type}_balance"
            current_balance = employee[old_balance_key]
            await db.employees.update_one(
                {"id": pto_request["employee_id"]},
                {"$set": {old_balance_key: current_balance + old_days}}
            )
            # Refresh employee data
            employee = await db.employees.find_one({"id": pto_request["employee_id"]}, {"_id": 0})
        
        # Deduct new balance if it's a tracked type
        if new_type not in ["sick", "bereavement"]:
            new_balance_key = f"{new_type}_balance"
            current_balance = employee[new_balance_key]
            if new_days > current_balance:
                # Undo the refund if we can't deduct
                if old_type not in ["sick", "bereavement"]:
                    old_balance_key = f"{old_type}_balance"
                    await db.employees.update_one(
                        {"id": pto_request["employee_id"]},
                        {"$set": {old_balance_key: employee[old_balance_key] - old_days}}
                    )
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient {new_type} balance. Available: {current_balance}, Requested: {new_days}"
                )
            await db.employees.update_one(
                {"id": pto_request["employee_id"]},
                {"$set": {new_balance_key: current_balance - new_days}}
            )
    
    # Update the request
    await db.pto_requests.update_one(
        {"id": request_id},
        {"$set": {"dates": update.dates, "pto_type": update.pto_type, "is_half_day": update.is_half_day}}
    )
    
    return {"success": True, "message": "Request updated"}

# Admin delete any PTO request
@api_router.delete("/admin/pto-requests/{request_id}")
async def admin_delete_pto_request(request_id: str):
    pto_request = await db.pto_requests.find_one({"id": request_id}, {"_id": 0})
    if not pto_request:
        raise HTTPException(status_code=404, detail="PTO request not found")
    
    # Refund balance if it was approved and not sick/bereavement
    if pto_request["status"] == "approved" and pto_request["pto_type"] not in ["sick", "bereavement"]:
        employee = await db.employees.find_one({"id": pto_request["employee_id"]})
        if employee:
            balance_key = f"{pto_request['pto_type']}_balance"
            is_half_day = pto_request.get("is_half_day", False)
            days_refund = len(pto_request["dates"]) * (0.5 if is_half_day else 1)
            new_balance = employee[balance_key] + days_refund
            await db.employees.update_one(
                {"id": pto_request["employee_id"]},
                {"$set": {balance_key: new_balance}}
            )
    
    await db.pto_requests.delete_one({"id": request_id})
    return {"success": True, "message": "Request deleted"}

# Admin manually add PTO for employee
@api_router.post("/admin/add-pto", response_model=PTORequestResponse)
async def admin_add_pto(request: AdminPTOCreate):
    # Get employee
    employee = await db.employees.find_one({"id": request.employee_id}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check for company holidays
    company_holidays = await db.company_holidays.find({}, {"_id": 0}).to_list(100)
    holiday_set = {bd["date"] for bd in company_holidays}
    blocked_dates = [d for d in request.dates if d in holiday_set]
    if blocked_dates:
        blocked_names = [next((bd["name"] for bd in company_holidays if bd["date"] == d), d) for d in blocked_dates]
        raise HTTPException(
            status_code=400, 
            detail=f"Cannot add time off on company holidays: {', '.join(blocked_names)}"
        )
    
    # For non-sick/bereavement PTO, check and deduct balance
    if request.pto_type not in ["sick", "bereavement"]:
        balance_key = f"{request.pto_type}_balance"
        if balance_key not in employee:
            raise HTTPException(status_code=400, detail="Invalid PTO type")
        
        current_balance = employee[balance_key]
        days_requested = len(request.dates) * (0.5 if request.is_half_day else 1)
        
        if days_requested > current_balance:
            raise HTTPException(
                status_code=400, 
                detail=f"Insufficient {request.pto_type} balance. Available: {current_balance}, Requested: {days_requested}"
            )
        
        # Deduct balance
        new_balance = current_balance - days_requested
        await db.employees.update_one(
            {"id": request.employee_id},
            {"$set": {balance_key: new_balance}}
        )
    
    # Create approved request directly
    pto_request = PTORequest(
        employee_id=request.employee_id,
        employee_name=employee["name"],
        dates=request.dates,
        pto_type=request.pto_type,
        status="approved",
        auto_approved=False,
        is_half_day=request.is_half_day
    )
    
    await db.pto_requests.insert_one(pto_request.model_dump())
    
    return pto_request.model_dump()

# Clean duplicate PTO requests (admin utility)
@api_router.delete("/admin/cleanup-duplicates")
async def cleanup_duplicate_requests():
    all_requests = await db.pto_requests.find({}, {"_id": 0}).to_list(1000)
    
    seen = {}
    duplicates = []
    
    for req in all_requests:
        key = f"{req['employee_id']}_{req['pto_type']}_{','.join(sorted(req['dates']))}"
        if key in seen:
            duplicates.append(req['id'])
        else:
            seen[key] = req['id']
    
    # Delete duplicates
    for dup_id in duplicates:
        await db.pto_requests.delete_one({"id": dup_id})
    
    return {"success": True, "removed": len(duplicates), "duplicate_ids": duplicates}

# Health check
@api_router.get("/")
async def root():
    return {"message": "Identity Ops PTO API"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
