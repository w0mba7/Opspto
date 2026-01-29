import requests
import sys
from datetime import datetime, timedelta
import json

class PTOAPITester:
    def __init__(self, base_url="https://vacay-planner-12.preview.emergentagent.com"):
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
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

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

    # NEW FEATURE TESTS

    def test_sam_employee_login(self):
        """Test Sam employee login for auto-approve testing"""
        success, response = self.run_test(
            "Employee Login (Sam for auto-approve test)",
            "POST",
            "login",
            200,
            data={"first_name": "Sam"}
        )
        if success and 'id' in response:
            self.sam_employee = response
            print(f"   Sam logged in: {response['name']} (ID: {response['id']})")
            print(f"   Sam's balances - Vacation: {response.get('vacation_balance')}, MyDays: {response.get('mydays_balance')}")
            return True
        return False

    def test_sick_pto_request(self):
        """Test creating sick PTO request (unlimited, no balance check)"""
        if not self.test_employee:
            print("❌ No test employee available")
            return False

        # Request 10 sick days (should work even if it exceeds normal limits)
        dates = [(datetime.now() + timedelta(days=i+20)).strftime("%Y-%m-%d") for i in range(10)]
        
        success, response = self.run_test(
            "Create Sick PTO Request (Unlimited)",
            "POST",
            "pto-requests",
            200,
            data={
                "employee_id": self.test_employee['id'],
                "dates": dates,
                "pto_type": "sick"
            }
        )
        
        if success and response.get('status') == 'pending':
            print(f"   Sick request created with status: {response.get('status')}")
            print(f"   Sick requests don't auto-approve (manual review required)")
            return True
        return False

    def test_auto_approve_no_conflicts(self):
        """Test auto-approve when no conflicts and has balance"""
        if not self.sam_employee:
            print("❌ Sam employee not available")
            return False

        # Find a date far in the future with no conflicts
        future_date = (datetime.now() + timedelta(days=100)).strftime("%Y-%m-%d")
        
        success, response = self.run_test(
            "Auto-Approve Test (No Conflicts)",
            "POST",
            "pto-requests",
            200,
            data={
                "employee_id": self.sam_employee['id'],
                "dates": [future_date],
                "pto_type": "vacation"
            }
        )
        
        if success:
            is_auto_approved = response.get('auto_approved', False)
            status = response.get('status')
            print(f"   Auto-approved: {is_auto_approved}, Status: {status}")
            if is_auto_approved and status == 'approved':
                print("   ✅ Auto-approve working correctly")
                return True
            else:
                print("   ❌ Expected auto-approval but didn't happen")
        return False

    def test_coverage_check(self):
        """Test coverage warning API"""
        # Use dates that might have conflicts
        test_dates = [
            (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d"),
            (datetime.now() + timedelta(days=2)).strftime("%Y-%m-%d")
        ]
        
        success, response = self.run_test(
            "Coverage Check API",
            "POST",
            "coverage-check",
            200,
            data=test_dates
        )
        
        if success and 'conflicts' in response and 'has_conflicts' in response:
            print(f"   Coverage check response: {response}")
            return True
        return False

    def test_get_blackout_dates(self):
        """Test getting blackout dates (should include US holidays)"""
        success, response = self.run_test(
            "Get Blackout Dates",
            "GET",
            "blackout-dates",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} blackout dates")
            # Check for some expected US holidays
            dates = [bd['date'] for bd in response]
            holidays_found = []
            expected_holidays = ['2026-01-01', '2026-07-04', '2026-12-25']
            for holiday in expected_holidays:
                if holiday in dates:
                    holidays_found.append(holiday)
            print(f"   US holidays found: {holidays_found}")
            return len(holidays_found) > 0
        return False

    def test_create_blackout_date(self):
        """Test creating custom blackout date"""
        test_date = (datetime.now() + timedelta(days=200)).strftime("%Y-%m-%d")
        
        success, response = self.run_test(
            "Create Custom Blackout Date",
            "POST",
            "blackout-dates",
            200,
            data={
                "date": test_date,
                "name": "Test Company Event"
            }
        )
        
        if success and 'id' in response:
            self.blackout_date_id = response['id']
            print(f"   Created blackout date ID: {self.blackout_date_id}")
            return True
        return False

    def test_update_blackout_date(self):
        """Test updating blackout date"""
        if not self.blackout_date_id:
            print("❌ No blackout date to update")
            return False
        
        test_date = (datetime.now() + timedelta(days=201)).strftime("%Y-%m-%d")
        
        return self.run_test(
            "Update Blackout Date",
            "PUT",
            f"blackout-dates/{self.blackout_date_id}",
            200,
            data={
                "date": test_date,
                "name": "Updated Test Event"
            }
        )[0]

    def test_delete_blackout_date(self):
        """Test deleting blackout date"""
        if not self.blackout_date_id:
            print("❌ No blackout date to delete")
            return False
        
        return self.run_test(
            "Delete Blackout Date",
            "DELETE",
            f"blackout-dates/{self.blackout_date_id}",
            200
        )[0]

    def test_blackout_date_prevents_request(self):
        """Test that blackout dates prevent PTO requests"""
        if not self.test_employee:
            print("❌ No test employee available")
            return False

        # Try to request time off on New Year's Day 2026 (should be blocked)
        success, response = self.run_test(
            "PTO Request on Blackout Date (Should Fail)",
            "POST",
            "pto-requests",
            400,  # Should return 400 error
            data={
                "employee_id": self.test_employee['id'],
                "dates": ["2026-01-01"],
                "pto_type": "vacation"
            }
        )
        
        # For this test, success means we got the expected 400 error
        return success

    def test_cancel_pto_request(self):
        """Test employee cancelling their own PTO request"""
        if not self.test_employee:
            print("❌ No test employee available")
            return False

        # First create a request to cancel
        future_date = (datetime.now() + timedelta(days=50)).strftime("%Y-%m-%d")
        
        success, response = self.run_test(
            "Create PTO Request for Cancellation",
            "POST",
            "pto-requests",
            200,
            data={
                "employee_id": self.test_employee['id'],
                "dates": [future_date],
                "pto_type": "vacation"
            }
        )
        
        if not success or 'id' not in response:
            return False
        
        cancel_request_id = response['id']
        
        # Now cancel it
        return self.run_test(
            "Cancel PTO Request",
            "DELETE",
            f"pto-requests/{cancel_request_id}?employee_id={self.test_employee['id']}",
            200
        )[0]

def main():
    print("🚀 Starting PTO API Testing (New Features)...")
    print("=" * 50)
    
    tester = PTOAPITester()
    
    # Test sequence - including new features
    tests = [
        # Basic functionality
        tester.test_health_check,
        tester.test_employee_login_valid,
        tester.test_employee_login_invalid,
        tester.test_admin_login_valid,
        tester.test_admin_login_invalid,
        tester.test_get_employees,
        tester.test_get_employee_by_id,
        
        # NEW FEATURES TESTING
        tester.test_sam_employee_login,
        tester.test_sick_pto_request,
        tester.test_auto_approve_no_conflicts,
        tester.test_coverage_check,
        tester.test_get_blackout_dates,
        tester.test_create_blackout_date,
        tester.test_update_blackout_date,
        tester.test_delete_blackout_date,
        tester.test_blackout_date_prevents_request,
        tester.test_cancel_pto_request,
        
        # Original tests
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