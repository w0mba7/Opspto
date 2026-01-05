# Identity Ops PTO - Product Requirements Document

## Original Problem Statement
An interactive vacation / PTO calendar for all employees. Track days used throughout the year with different indicators for types of paid time off: Vacation, MyDays (Personal), Sick, and Caregiving days. 

### Workflow
1. When opening the app, it asks for employee's first name
2. Correlate first name to the employee names provided
3. Display interactive calendar with everyone's PTO visible
4. Users can scroll through months and select days to request time off
5. After selection, system checks for auto-approval eligibility
6. If no conflicts and has balance → auto-approved
7. If conflicts exist → pending for admin approval
8. Admin receives email notifications for new/auto-approved requests
9. Color-coded by type: Vacation (cyan), MyDays (purple), Caregiving (pink), Sick (orange)

## User Personas
1. **Employee** - Team members who request PTO and view team calendar
2. **Admin/Manager** - Approves/rejects PTO requests, manages blackout dates, monitors team balances

## Core Requirements (Static)
- Employee login by first name
- PTO types: Vacation (15 days), MyDays (7 days), Caregiving (5 days), Sick (unlimited)
- Interactive calendar with month navigation
- Team-wide PTO visibility for coverage planning
- Admin approval workflow with PIN access (1234)
- Color-coded PTO types and pending status
- Balance tracking per employee
- Auto-approval when no conflicts
- Blackout dates for company holidays
- Email notifications to admin

## Team Members
Alex C, Dino M, Grant T, Kris E, Leon B, Mike S, Nicole B, Rob B, Sam T

## What's Been Implemented

### Phase 1 - MVP (January 5, 2026)
- [x] Employee login page with first name authentication
- [x] Admin login with PIN (1234)
- [x] Dark modern theme with glassmorphism effects
- [x] Interactive calendar with month navigation
- [x] Date selection (single and multiple)
- [x] PTO request modal with type selection
- [x] Balance cards showing available/pending days
- [x] Team PTO visibility on calendar
- [x] Color coding: Cyan (Vacation), Purple (MyDays), Pink (Caregiving)
- [x] Pending requests with yellow dashed border
- [x] Admin dashboard with pending approvals
- [x] Approve/reject functionality with confirmation dialogs
- [x] Balance deduction on approval
- [x] Request history view
- [x] Employee balance overview (admin)

### Phase 2 - Enhanced Features (January 5, 2026)
- [x] Sick days (unlimited, orange color, no balance counter)
- [x] Larger calendar cells to accommodate more names
- [x] Compact balance cards
- [x] Renamed to "Identity Ops PTO"
- [x] Email notifications via Resend (to kristopher.muniz@nbcuni.com)
- [x] Request cancellation by employees (with balance refund)
- [x] Blackout dates management (admin)
- [x] Pre-populated US holidays as blackout dates
- [x] Coverage warning indicator when dates overlap
- [x] Auto-approve logic (no conflicts + has balance = auto-approved)
- [x] Auto-approved indicator in admin dashboard

## Tech Stack
- Frontend: React + Tailwind CSS + Shadcn/UI
- Backend: FastAPI (Python)
- Database: MongoDB
- Email: Resend API
- Fonts: Outfit (headings), Inter (body)

## Admin Credentials
- PIN: `1234`
- Notifications sent to: kristopher.muniz@nbcuni.com

## Prioritized Backlog

### P0 (Critical) - Complete ✅
- All MVP and Phase 2 features implemented

### P1 (High Priority) - Future
- [ ] Year-end balance reset/rollover
- [ ] Export PTO reports to CSV/PDF
- [ ] Bulk approve/reject for admin

### P2 (Medium Priority) - Future
- [ ] Multiple admin support with different roles
- [ ] Department-based calendar views
- [ ] Half-day PTO support
- [ ] PTO request comments/notes
- [ ] Mobile-responsive improvements

### P3 (Nice to Have) - Future
- [ ] Calendar sync (Google/Outlook)
- [ ] Slack integration for notifications
- [ ] Team analytics dashboard
- [ ] Recurring time off (e.g., every Friday)

## Next Tasks
1. Year-end balance reset functionality
2. Export reports feature
3. Mobile optimization
