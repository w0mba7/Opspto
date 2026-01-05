from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone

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

# Admin PIN (in production, store this securely)
ADMIN_PIN = os.environ.get('ADMIN_PIN', '1234')

# Employee list with PTO balances
EMPLOYEES = [
    {"name": "Alex C", "first_name": "Alex"},
    {"name": "Dino M", "first_name": "Dino"},
    {"name": "Grant T", "first_name": "Grant"},
    {"name": "Kris E", "first_name": "Kris"},
    {"name": "Leon B", "first_name": "Leon"},
    {"name": "Mike S", "first_name": "Mike"},
    {"name": "Nicole B", "first_name": "Nicole"},
    {"name": "Rob B", "first_name": "Rob"},
    {"name": "Sam T", "first_name": "Sam"},
]

# Default PTO allowances per year
DEFAULT_PTO = {
    "vacation": 15,
    "mydays": 7,
    "caregiving": 5
}

# Models
class Employee(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    first_name: str
    vacation_balance: int = DEFAULT_PTO["vacation"]
    mydays_balance: int = DEFAULT_PTO["mydays"]
    caregiving_balance: int = DEFAULT_PTO["caregiving"]

class EmployeeResponse(BaseModel):
    id: str
    name: str
    first_name: str
    vacation_balance: int
    mydays_balance: int
    caregiving_balance: int

class PTORequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    employee_id: str
    employee_name: str
    dates: List[str]  # ISO date strings
    pto_type: str  # vacation, mydays, caregiving
    status: str = "pending"  # pending, approved, rejected
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class PTORequestCreate(BaseModel):
    employee_id: str
    dates: List[str]
    pto_type: str

class LoginRequest(BaseModel):
    first_name: str

class AdminLoginRequest(BaseModel):
    pin: str

class PTORequestResponse(BaseModel):
    id: str
    employee_id: str
    employee_name: str
    dates: List[str]
    pto_type: str
    status: str
    created_at: str

# Initialize employees on startup
@app.on_event("startup")
async def startup_db_client():
    # Check if employees exist, if not, seed them
    count = await db.employees.count_documents({})
    if count == 0:
        for emp in EMPLOYEES:
            employee = Employee(**emp)
            await db.employees.insert_one(employee.model_dump())
        logging.info("Seeded employees into database")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# Employee login
@api_router.post("/login")
async def login(request: LoginRequest):
    first_name = request.first_name.strip().lower()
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

# Create PTO request
@api_router.post("/pto-requests", response_model=PTORequestResponse)
async def create_pto_request(request: PTORequestCreate):
    # Get employee
    employee = await db.employees.find_one({"id": request.employee_id}, {"_id": 0})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    # Check balance
    balance_key = f"{request.pto_type}_balance"
    if balance_key not in employee:
        raise HTTPException(status_code=400, detail="Invalid PTO type")
    
    current_balance = employee[balance_key]
    days_requested = len(request.dates)
    
    if days_requested > current_balance:
        raise HTTPException(
            status_code=400, 
            detail=f"Insufficient {request.pto_type} balance. Available: {current_balance}, Requested: {days_requested}"
        )
    
    # Create request
    pto_request = PTORequest(
        employee_id=request.employee_id,
        employee_name=employee["name"],
        dates=request.dates,
        pto_type=request.pto_type
    )
    
    await db.pto_requests.insert_one(pto_request.model_dump())
    
    return pto_request.model_dump()

# Approve PTO request (admin)
@api_router.put("/pto-requests/{request_id}/approve")
async def approve_pto_request(request_id: str):
    pto_request = await db.pto_requests.find_one({"id": request_id}, {"_id": 0})
    if not pto_request:
        raise HTTPException(status_code=404, detail="PTO request not found")
    
    if pto_request["status"] != "pending":
        raise HTTPException(status_code=400, detail="Request is not pending")
    
    # Deduct from employee balance
    employee = await db.employees.find_one({"id": pto_request["employee_id"]})
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    
    balance_key = f"{pto_request['pto_type']}_balance"
    days_used = len(pto_request["dates"])
    new_balance = employee[balance_key] - days_used
    
    if new_balance < 0:
        raise HTTPException(status_code=400, detail="Insufficient balance")
    
    # Update employee balance
    await db.employees.update_one(
        {"id": pto_request["employee_id"]},
        {"$set": {balance_key: new_balance}}
    )
    
    # Update request status
    await db.pto_requests.update_one(
        {"id": request_id},
        {"$set": {"status": "approved"}}
    )
    
    return {"success": True, "message": "Request approved"}

# Reject PTO request (admin)
@api_router.put("/pto-requests/{request_id}/reject")
async def reject_pto_request(request_id: str):
    pto_request = await db.pto_requests.find_one({"id": request_id}, {"_id": 0})
    if not pto_request:
        raise HTTPException(status_code=404, detail="PTO request not found")
    
    if pto_request["status"] != "pending":
        raise HTTPException(status_code=400, detail="Request is not pending")
    
    # Update request status
    await db.pto_requests.update_one(
        {"id": request_id},
        {"$set": {"status": "rejected"}}
    )
    
    return {"success": True, "message": "Request rejected"}

# Health check
@api_router.get("/")
async def root():
    return {"message": "TeamSync PTO API"}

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
