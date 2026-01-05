import requests
import sys
from datetime import datetime, timedelta
import json

class PTOAPITester:
    def __init__(self, base_url="https://vacay-planner-9.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_employee = None
        self.test_request_id = None
        self.sam_employee = None  # For testing auto-approve with Sam
        self.blackout_date_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test API health check"""
        return self.run_test("Health Check", "GET", "", 200)

    def test_employee_login_valid(self):
        """Test valid employee login"""
        success, response = self.run_test(
            "Employee Login (Valid - Alex)",
            "POST",
            "login",
            200,
            data={"first_name": "Alex"}
        )
        if success and 'id' in response:
            self.test_employee = response
            print(f"   Logged in employee: {response['name']} (ID: {response['id']})")
            return True
        return False

    def test_employee_login_invalid(self):
        """Test invalid employee login"""
        return self.run_test(
            "Employee Login (Invalid)",
            "POST",
            "login",
            404,
            data={"first_name": "InvalidName"}
        )[0]

    def test_admin_login_valid(self):
        """Test valid admin login"""
        return self.run_test(
            "Admin Login (Valid PIN)",
            "POST",
            "admin/login",
            200,
            data={"pin": "1234"}
        )[0]

    def test_admin_login_invalid(self):
        """Test invalid admin login"""
        return self.run_test(
            "Admin Login (Invalid PIN)",
            "POST",
            "admin/login",
            401,
            data={"pin": "wrong"}
        )[0]

    def test_get_employees(self):
        """Test getting all employees"""
        success, response = self.run_test(
            "Get All Employees",
            "GET",
            "employees",
            200
        )
        if success and isinstance(response, list) and len(response) == 9:
            print(f"   Found {len(response)} employees")
            return True
        return False

    def test_get_employee_by_id(self):
        """Test getting employee by ID"""
        if not self.test_employee:
            print("❌ No test employee available")
            return False
        
        return self.run_test(
            "Get Employee by ID",
            "GET",
            f"employees/{self.test_employee['id']}",
            200
        )[0]

    def test_create_pto_request(self):
        """Test creating PTO request"""
        if not self.test_employee:
            print("❌ No test employee available")
            return False

        # Create request for tomorrow and day after
        tomorrow = (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
        day_after = (datetime.now() + timedelta(days=2)).strftime("%Y-%m-%d")
        
        success, response = self.run_test(
            "Create PTO Request",
            "POST",
            "pto-requests",
            200,
            data={
                "employee_id": self.test_employee['id'],
                "dates": [tomorrow, day_after],
                "pto_type": "vacation"
            }
        )
        
        if success and 'id' in response:
            self.test_request_id = response['id']
            print(f"   Created request ID: {self.test_request_id}")
            return True
        return False

    def test_create_pto_request_insufficient_balance(self):
        """Test creating PTO request with insufficient balance"""
        if not self.test_employee:
            print("❌ No test employee available")
            return False

        # Try to request more days than available (16 vacation days when limit is 15)
        dates = [(datetime.now() + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(3, 19)]
        
        return self.run_test(
            "Create PTO Request (Insufficient Balance)",
            "POST",
            "pto-requests",
            400,
            data={
                "employee_id": self.test_employee['id'],
                "dates": dates,
                "pto_type": "vacation"
            }
        )[0]

    def test_get_all_pto_requests(self):
        """Test getting all PTO requests"""
        return self.run_test(
            "Get All PTO Requests",
            "GET",
            "pto-requests",
            200
        )[0]

    def test_get_employee_pto_requests(self):
        """Test getting PTO requests by employee"""
        if not self.test_employee:
            print("❌ No test employee available")
            return False
        
        return self.run_test(
            "Get Employee PTO Requests",
            "GET",
            f"pto-requests/employee/{self.test_employee['id']}",
            200
        )[0]

    def test_get_pending_requests(self):
        """Test getting pending requests (admin endpoint)"""
        success, response = self.run_test(
            "Get Pending Requests",
            "GET",
            "admin/pending",
            200
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} pending requests")
            return True
        return False

    def test_approve_pto_request(self):
        """Test approving PTO request"""
        if not self.test_request_id:
            print("❌ No test request available")
            return False
        
        return self.run_test(
            "Approve PTO Request",
            "PUT",
            f"pto-requests/{self.test_request_id}/approve",
            200
        )[0]

    def test_reject_pto_request(self):
        """Test rejecting PTO request (create new one first)"""
        if not self.test_employee:
            print("❌ No test employee available")
            return False

        # Create another request to reject
        tomorrow = (datetime.now() + timedelta(days=10)).strftime("%Y-%m-%d")
        
        success, response = self.run_test(
            "Create PTO Request for Rejection",
            "POST",
            "pto-requests",
            200,
            data={
                "employee_id": self.test_employee['id'],
                "dates": [tomorrow],
                "pto_type": "mydays"
            }
        )
        
        if not success or 'id' not in response:
            return False
        
        reject_request_id = response['id']
        
        return self.run_test(
            "Reject PTO Request",
            "PUT",
            f"pto-requests/{reject_request_id}/reject",
            200
        )[0]

def main():
    print("🚀 Starting PTO API Testing...")
    print("=" * 50)
    
    tester = PTOAPITester()
    
    # Test sequence
    tests = [
        tester.test_health_check,
        tester.test_employee_login_valid,
        tester.test_employee_login_invalid,
        tester.test_admin_login_valid,
        tester.test_admin_login_invalid,
        tester.test_get_employees,
        tester.test_get_employee_by_id,
        tester.test_create_pto_request,
        tester.test_create_pto_request_insufficient_balance,
        tester.test_get_all_pto_requests,
        tester.test_get_employee_pto_requests,
        tester.test_get_pending_requests,
        tester.test_approve_pto_request,
        tester.test_reject_pto_request,
    ]
    
    # Run all tests
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test {test.__name__} failed with exception: {str(e)}")
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())