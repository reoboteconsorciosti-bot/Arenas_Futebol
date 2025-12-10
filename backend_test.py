#!/usr/bin/env python3
"""
Arena Scheduler Backend API Testing Suite
Tests all critical backend functionality including authentication, reservations, and role-based access.
"""

import requests
import json
import sys
from datetime import datetime, timedelta

# Base URL from environment
BASE_URL = "https://arena-scheduler-3.preview.emergentagent.com/api"

# Test credentials
CREDENTIALS = {
    'client': {'email': 'cliente@arena.com', 'password': 'cliente123'},
    'owner': {'email': 'dono@arena.com', 'password': 'dono123'},
    'admin': {'email': 'admin@arena.com', 'password': 'admin123'}
}

class ArenaSchedulerTester:
    def __init__(self):
        self.tokens = {}
        self.test_results = []
        self.test_data = {}
        
    def log_result(self, test_name, success, message, details=None):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {message}")
        if details:
            print(f"   Details: {details}")
        
        self.test_results.append({
            'test': test_name,
            'success': success,
            'message': message,
            'details': details
        })
    
    def make_request(self, method, endpoint, data=None, token=None, expected_status=200):
        """Make HTTP request with error handling"""
        url = f"{BASE_URL}{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            
            return response
            
        except requests.exceptions.RequestException as e:
            print(f"Request failed: {e}")
            return None
    
    def test_authentication(self):
        """Test authentication for all user roles"""
        print("\n=== TESTING AUTHENTICATION ===")
        
        for role, creds in CREDENTIALS.items():
            # Test login
            response = self.make_request('POST', '/auth/login', creds)
            
            if response and response.status_code == 200:
                data = response.json()
                if data.get('success') and data.get('token'):
                    self.tokens[role] = data['token']
                    user_data = data.get('user', {})
                    self.log_result(
                        f"Login {role}",
                        True,
                        f"Successfully logged in as {role}",
                        f"Role: {user_data.get('role')}, Email: {user_data.get('email')}"
                    )
                else:
                    self.log_result(f"Login {role}", False, "Login failed - invalid response format", str(data))
            else:
                error_msg = response.json().get('error') if response else "No response"
                self.log_result(f"Login {role}", False, f"Login failed - {error_msg}")
        
        # Test user registration
        new_user_data = {
            'email': f'test_{datetime.now().strftime("%Y%m%d_%H%M%S")}@arena.com',
            'password': 'test123',
            'name': 'Test User',
            'role': 'client'
        }
        
        response = self.make_request('POST', '/auth/register', new_user_data)
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and data.get('token'):
                self.log_result("User Registration", True, "New user registered successfully")
            else:
                self.log_result("User Registration", False, "Registration failed", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("User Registration", False, f"Registration failed - {error_msg}")
    
    def test_arena_listing(self):
        """Test arena listing API"""
        print("\n=== TESTING ARENA LISTING ===")
        
        response = self.make_request('GET', '/arenas')
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'arenas' in data:
                arenas = data['arenas']
                if len(arenas) > 0:
                    self.test_data['sample_arena_id'] = arenas[0]['id']
                    self.log_result(
                        "Arena Listing",
                        True,
                        f"Retrieved {len(arenas)} arenas",
                        f"Sample arena: {arenas[0].get('name', 'Unknown')} in {arenas[0].get('city', 'Unknown')}"
                    )
                else:
                    self.log_result("Arena Listing", False, "No arenas found in database")
            else:
                self.log_result("Arena Listing", False, "Invalid response format", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Arena Listing", False, f"Failed to retrieve arenas - {error_msg}")
    
    def test_schedule_availability(self):
        """Test schedule/availability checking"""
        print("\n=== TESTING SCHEDULE AVAILABILITY ===")
        
        if not self.test_data.get('sample_arena_id'):
            self.log_result("Schedule Check", False, "No arena ID available for testing")
            return
        
        # Test with tomorrow's date
        tomorrow = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
        arena_id = self.test_data['sample_arena_id']
        
        response = self.make_request('GET', f'/schedule/{arena_id}/{tomorrow}')
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'schedule' in data:
                schedule = data['schedule']
                available_slots = [slot for slot in schedule if slot.get('available')]
                self.test_data['test_date'] = tomorrow
                self.test_data['available_slot'] = available_slots[0] if available_slots else None
                
                self.log_result(
                    "Schedule Check",
                    True,
                    f"Retrieved schedule for {tomorrow}",
                    f"Total slots: {len(schedule)}, Available: {len(available_slots)}"
                )
            else:
                self.log_result("Schedule Check", False, "Invalid schedule response", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Schedule Check", False, f"Failed to get schedule - {error_msg}")
    
    def test_reservation_creation(self):
        """Test reservation creation and conflict validation"""
        print("\n=== TESTING RESERVATION CREATION ===")
        
        if not self.tokens.get('client'):
            self.log_result("Reservation Creation", False, "No client token available")
            return
        
        if not self.test_data.get('sample_arena_id') or not self.test_data.get('available_slot'):
            self.log_result("Reservation Creation", False, "No arena or available slot for testing")
            return
        
        # Create first reservation
        reservation_data = {
            'arenaId': self.test_data['sample_arena_id'],
            'date': self.test_data['test_date'],
            'startTime': self.test_data['available_slot']['hour'],
            'duration': 2  # 2 hours
        }
        
        response = self.make_request('POST', '/reservations', reservation_data, self.tokens['client'])
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'reservation' in data:
                reservation = data['reservation']
                self.test_data['reservation_id'] = reservation['id']
                self.log_result(
                    "Reservation Creation",
                    True,
                    "Reservation created successfully",
                    f"ID: {reservation['id']}, Price: R${reservation.get('totalPrice', 0)}"
                )
                
                # Test conflict validation - try to create overlapping reservation
                self.test_reservation_conflict(reservation_data)
                
            else:
                self.log_result("Reservation Creation", False, "Invalid reservation response", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Reservation Creation", False, f"Failed to create reservation - {error_msg}")
    
    def test_reservation_conflict(self, original_reservation):
        """Test reservation conflict validation"""
        print("\n=== TESTING CONFLICT VALIDATION ===")
        
        # Try to create exact same reservation (complete overlap)
        conflicting_data = original_reservation.copy()
        
        try:
            response = self.make_request('POST', '/reservations', conflicting_data, self.tokens['client'])
            
            if response and response.status_code == 400:
                data = response.json()
                if not data.get('success') and ('não disponível' in data.get('error', '').lower() or 'horário não disponível' in data.get('error', '').lower()):
                    self.log_result(
                        "Conflict Validation",
                        True,
                        "System correctly rejected conflicting reservation",
                        f"Error: {data.get('error')}"
                    )
                else:
                    self.log_result("Conflict Validation", False, "Unexpected error response", str(data))
            else:
                status = response.status_code if response else "No response"
                error_msg = response.json().get('error') if response else "No response"
                self.log_result("Conflict Validation", False, f"Expected 400, got {status}: {error_msg}")
        except Exception as e:
            self.log_result("Conflict Validation", False, f"Request failed: {e}")
    
    def test_payment_confirmation(self):
        """Test payment confirmation"""
        print("\n=== TESTING PAYMENT CONFIRMATION ===")
        
        if not self.tokens.get('client') or not self.test_data.get('reservation_id'):
            self.log_result("Payment Confirmation", False, "No client token or reservation ID available")
            return
        
        payment_data = {
            'reservationId': self.test_data['reservation_id'],
            'paymentMethod': 'pix'
        }
        
        response = self.make_request('POST', '/payment/confirm', payment_data, self.tokens['client'])
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success'):
                self.log_result(
                    "Payment Confirmation",
                    True,
                    "Payment confirmed successfully",
                    data.get('message')
                )
            else:
                self.log_result("Payment Confirmation", False, "Payment confirmation failed", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Payment Confirmation", False, f"Payment confirmation failed - {error_msg}")
    
    def test_client_apis(self):
        """Test client-specific APIs"""
        print("\n=== TESTING CLIENT APIs ===")
        
        if not self.tokens.get('client'):
            self.log_result("Client APIs", False, "No client token available")
            return
        
        # Test my reservations
        response = self.make_request('GET', '/reservations/my', token=self.tokens['client'])
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'reservations' in data:
                reservations = data['reservations']
                self.log_result(
                    "My Reservations",
                    True,
                    f"Retrieved {len(reservations)} reservations",
                    f"Sample: {reservations[0].get('arenaName', 'Unknown')} - {reservations[0].get('status', 'Unknown')}" if reservations else "No reservations"
                )
                
                # Test reservation cancellation if we have a reservation
                if reservations and self.test_data.get('reservation_id'):
                    self.test_reservation_cancellation()
                    
            else:
                self.log_result("My Reservations", False, "Invalid reservations response", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("My Reservations", False, f"Failed to get reservations - {error_msg}")
    
    def test_reservation_cancellation(self):
        """Test reservation cancellation"""
        # Find an active reservation to cancel
        response = self.make_request('GET', '/reservations/my', token=self.tokens['client'])
        if response and response.status_code == 200:
            reservations = response.json().get('reservations', [])
            active_reservation = None
            for res in reservations:
                if res.get('status') not in ['cancelled', 'canceled']:
                    active_reservation = res
                    break
            
            if active_reservation:
                cancel_response = self.make_request('PUT', f'/reservations/{active_reservation["id"]}/cancel', 
                                               token=self.tokens['client'])
                
                if cancel_response and cancel_response.status_code == 200:
                    data = cancel_response.json()
                    if data.get('success'):
                        self.log_result(
                            "Reservation Cancellation",
                            True,
                            "Reservation cancelled successfully",
                            data.get('message')
                        )
                    else:
                        self.log_result("Reservation Cancellation", False, "Cancellation failed", str(data))
                else:
                    error_msg = cancel_response.json().get('error') if cancel_response else "No response"
                    self.log_result("Reservation Cancellation", False, f"Cancellation failed - {error_msg}")
            else:
                self.log_result("Reservation Cancellation", True, "No active reservations to cancel (expected)")
        else:
            self.log_result("Reservation Cancellation", False, "Could not get reservations to test cancellation")
    
    def test_owner_apis(self):
        """Test owner-specific APIs"""
        print("\n=== TESTING OWNER APIs ===")
        
        if not self.tokens.get('owner'):
            self.log_result("Owner APIs", False, "No owner token available")
            return
        
        # Test owner arenas
        response = self.make_request('GET', '/owner/arenas', token=self.tokens['owner'])
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'arenas' in data:
                arenas = data['arenas']
                self.log_result(
                    "Owner Arenas",
                    True,
                    f"Retrieved {len(arenas)} owner arenas",
                    f"Sample: {arenas[0].get('name', 'Unknown')}" if arenas else "No arenas"
                )
            else:
                self.log_result("Owner Arenas", False, "Invalid owner arenas response", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Owner Arenas", False, f"Failed to get owner arenas - {error_msg}")
        
        # Test creating new arena
        new_arena_data = {
            'name': f'Test Arena {datetime.now().strftime("%H%M%S")}',
            'address': 'Rua Teste, 123',
            'city': 'Campo Grande',
            'fieldType': 'society',
            'pricePerHour': 80,
            'images': []
        }
        
        response = self.make_request('POST', '/owner/arenas', new_arena_data, self.tokens['owner'])
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'arena' in data:
                self.log_result(
                    "Create Arena",
                    True,
                    "Arena created successfully",
                    f"Name: {data['arena'].get('name')}"
                )
            else:
                self.log_result("Create Arena", False, "Arena creation failed", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Create Arena", False, f"Arena creation failed - {error_msg}")
        
        # Test owner reservations
        response = self.make_request('GET', '/owner/reservations', token=self.tokens['owner'])
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'reservations' in data:
                reservations = data['reservations']
                self.log_result(
                    "Owner Reservations",
                    True,
                    f"Retrieved {len(reservations)} reservations for owner arenas",
                    f"Sample: {reservations[0].get('userName', 'Unknown')} - {reservations[0].get('arenaName', 'Unknown')}" if reservations else "No reservations"
                )
            else:
                self.log_result("Owner Reservations", False, "Invalid owner reservations response", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Owner Reservations", False, f"Failed to get owner reservations - {error_msg}")
    
    def test_admin_apis(self):
        """Test admin-specific APIs"""
        print("\n=== TESTING ADMIN APIs ===")
        
        if not self.tokens.get('admin'):
            self.log_result("Admin APIs", False, "No admin token available")
            return
        
        # Test admin stats
        response = self.make_request('GET', '/admin/stats', token=self.tokens['admin'])
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'stats' in data:
                stats = data['stats']
                self.log_result(
                    "Admin Stats",
                    True,
                    "Retrieved admin statistics",
                    f"Arenas: {stats.get('totalArenas')}, Users: {stats.get('totalUsers')}, Revenue: R${stats.get('totalRevenue', 0)}"
                )
            else:
                self.log_result("Admin Stats", False, "Invalid admin stats response", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Admin Stats", False, f"Failed to get admin stats - {error_msg}")
        
        # Test admin arenas
        response = self.make_request('GET', '/admin/arenas', token=self.tokens['admin'])
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'arenas' in data:
                arenas = data['arenas']
                self.log_result(
                    "Admin All Arenas",
                    True,
                    f"Retrieved {len(arenas)} total arenas",
                    f"Active: {len([a for a in arenas if a.get('active', True)])}"
                )
            else:
                self.log_result("Admin All Arenas", False, "Invalid admin arenas response", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Admin All Arenas", False, f"Failed to get admin arenas - {error_msg}")
        
        # Test admin users
        response = self.make_request('GET', '/admin/users', token=self.tokens['admin'])
        
        if response and response.status_code == 200:
            data = response.json()
            if data.get('success') and 'users' in data:
                users = data['users']
                roles = {}
                for user in users:
                    role = user.get('role', 'unknown')
                    roles[role] = roles.get(role, 0) + 1
                
                self.log_result(
                    "Admin All Users",
                    True,
                    f"Retrieved {len(users)} total users",
                    f"Roles: {dict(roles)}"
                )
            else:
                self.log_result("Admin All Users", False, "Invalid admin users response", str(data))
        else:
            error_msg = response.json().get('error') if response else "No response"
            self.log_result("Admin All Users", False, f"Failed to get admin users - {error_msg}")
    
    def test_route_protection(self):
        """Test route protection and role-based access"""
        print("\n=== TESTING ROUTE PROTECTION ===")
        
        # Test accessing owner endpoint as client
        if self.tokens.get('client'):
            try:
                response = self.make_request('GET', '/owner/arenas', token=self.tokens['client'])
                
                if response and response.status_code == 403:
                    data = response.json()
                    if not data.get('success') and 'acesso negado' in data.get('error', '').lower():
                        self.log_result(
                            "Owner Route Protection",
                            True,
                            "System correctly denied client access to owner endpoint",
                            f"Error: {data.get('error')}"
                        )
                    else:
                        self.log_result("Owner Route Protection", False, "Unexpected error response", str(data))
                else:
                    status = response.status_code if response else "No response"
                    self.log_result("Owner Route Protection", False, f"Expected 403, got {status}")
            except Exception as e:
                self.log_result("Owner Route Protection", False, f"Request failed: {e}")
        
        # Test accessing admin endpoint as owner
        if self.tokens.get('owner'):
            try:
                response = self.make_request('GET', '/admin/stats', token=self.tokens['owner'])
                
                if response and response.status_code == 403:
                    data = response.json()
                    if not data.get('success') and 'acesso negado' in data.get('error', '').lower():
                        self.log_result(
                            "Admin Route Protection",
                            True,
                            "System correctly denied owner access to admin endpoint",
                            f"Error: {data.get('error')}"
                        )
                    else:
                        self.log_result("Admin Route Protection", False, "Unexpected error response", str(data))
                else:
                    status = response.status_code if response else "No response"
                    self.log_result("Admin Route Protection", False, f"Expected 403, got {status}")
            except Exception as e:
                self.log_result("Admin Route Protection", False, f"Request failed: {e}")
        
        # Test accessing protected endpoint without token
        try:
            response = self.make_request('GET', '/reservations/my')
            
            if response and response.status_code == 401:
                data = response.json()
                if not data.get('success') and 'não autenticado' in data.get('error', '').lower():
                    self.log_result(
                        "Authentication Protection",
                        True,
                        "System correctly denied unauthenticated access",
                        f"Error: {data.get('error')}"
                    )
                else:
                    self.log_result("Authentication Protection", False, "Unexpected error response", str(data))
            else:
                status = response.status_code if response else "No response"
                self.log_result("Authentication Protection", False, f"Expected 401, got {status}")
        except Exception as e:
            self.log_result("Authentication Protection", False, f"Request failed: {e}")
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Arena Scheduler Backend API Tests")
        print(f"Base URL: {BASE_URL}")
        print("=" * 60)
        
        # Run tests in order
        self.test_authentication()
        self.test_arena_listing()
        self.test_schedule_availability()
        self.test_reservation_creation()
        self.test_payment_confirmation()
        self.test_client_apis()
        self.test_owner_apis()
        self.test_admin_apis()
        self.test_route_protection()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = len([r for r in self.test_results if r['success']])
        failed = len([r for r in self.test_results if not r['success']])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"Success Rate: {(passed/total*100):.1f}%")
        
        if failed > 0:
            print("\n🔍 FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  ❌ {result['test']}: {result['message']}")
        
        return passed, failed, total

if __name__ == "__main__":
    tester = ArenaSchedulerTester()
    passed, failed, total = tester.run_all_tests()
    
    # Exit with error code if tests failed
    sys.exit(0 if failed == 0 else 1)