# Identity Ops PTO - Product Requirements Document

## Original Problem Statement
An interactive vacation / PTO calendar for all employees. Track days used throughout the year with different indicators for types of paid time off: Vacation, MyDays (Personal), Sick, Caregiving, and Bereavement days.

### Workflow
1. When opening the app, it asks for employee's first name
2. Correlate first name to the employee names provided
3. Display interactive calendar with everyone's PTO visible
4. Users can scroll through months and select days to request time off
5. After selection, system checks for auto-approval eligibility
6. If no conflicts and has balance → auto-approved (no email sent to admin)
7. If conflicts exist or sick/bereavement → pending for admin approval (email sent)
8. Color-coded by type: Vacation (cyan), MyDays (purple), Caregiving (pink), Sick (orange), Bereavement (gray)

## User Personas
1. **Employee** - Team members who request PTO and view team calendar
2. **Admin/Manager** - Approves/rejects PTO requests, manages company holidays, monitors team balances

## Core Requirements
- Employee login by first name
- PTO types: Vacation (15 days), MyDays (7 days), Caregiving (5 days), Bereavement (unlimited), Sick (unlimited)
- Half-day PTO requests supported for all types
- Interactive calendar with month navigation
- Team-wide PTO visibility for coverage planning
- Admin approval workflow with PIN access
- Color-coded PTO types and pending status (yellow)
- Balance tracking per employee
- Auto-approval when no conflicts (vacation, mydays, caregiving only)
- Company holidays management
- Email notifications to admin (pending requests only)
- Admin can manually add/edit/delete any PTO
- Admin can edit employee balances directly
- Year-end vacation carry-over (up to 5 days)

## Team Members
Alex C, Dino M, Grant T, Kris E, Leon B, Nicole B, Rob B, Sam T

## What's Been Implemented

### Phase 1 - MVP
- [x] Employee login page with first name authentication
- [x] Admin login with PIN
- [x] Dark modern theme with glassmorphism effects
- [x] Interactive calendar with month navigation
- [x] Date selection (single and multiple)
- [x] PTO request modal with type selection
- [x] Balance cards showing available/pending days
- [x] Team PTO visibility on calendar
- [x] Color coding: Vacation (cyan), MyDays (purple), Caregiving (pink), Sick (orange), Bereavement (gray)
- [x] Pending requests with yellow indicator
- [x] Admin dashboard with pending approvals
- [x] Approve/reject functionality
- [x] Balance deduction on approval
- [x] Request history view
- [x] Employee balance overview (admin)

### Phase 2 - Enhanced Features
- [x] Sick days (unlimited, orange color, no balance tracking)
- [x] Bereavement days (unlimited, gray color, no balance tracking)
- [x] Larger calendar cells for better visibility
- [x] Renamed to "Identity Ops PTO"
- [x] Email notifications via Resend (pending requests only)
- [x] Request cancellation by employees (with balance refund)
- [x] Company holidays management (admin)
- [x] Pre-populated US holidays for 2026
- [x] Coverage warning indicator when dates overlap
- [x] Auto-approve logic (no conflicts + has balance + not sick/bereavement)
- [x] Half-day PTO requests (0.5 day deduction)
- [x] Admin can manually add PTO for any employee
- [x] Admin can edit existing PTO requests
- [x] Admin can delete any PTO request (with balance refund)
- [x] Admin can directly edit employee balances
- [x] Year-end vacation carry-over (up to 5 days)
- [x] Mobile-responsive design
- [x] Fixed: No email notifications for auto-approved requests (January 15, 2026)

### Phase 3 - UX Enhancements
- [x] Guest login (read-only calendar access) (January 2026)
- [x] "Retro Mode" theme (Mike Tyson's Punch-Out!! inspired) with toggle on login (January 2026)
- [x] Custom Open Graph meta tags for link previews (January 2026)
- [x] NBCUniversal logo branding on login and dashboard (January 2026)
- [x] Admin conflict detection: "Also off" warning shows who has overlapping PTO when approving requests (January 29, 2026)
- [x] Removed complex calendar overview from admin panel in favor of simpler conflict display (January 29, 2026)
- [x] Employee email management: Admin can add/edit employee emails for notifications (January 29, 2026)
- [x] Individual employee notifications: Employees receive emails when their PTO is approved/rejected (January 29, 2026)
- [x] Custom email sender name: "Identity Ops PTO" instead of generic "onboarding" (January 29, 2026)
- [x] robots.txt and noindex meta tag: Site hidden from search engines (January 29, 2026)

## Tech Stack
- Frontend: React + Tailwind CSS + Shadcn/UI
- Backend: FastAPI (Python)
- Database: MongoDB
- Email: Resend API

## Admin Credentials
- PIN: From backend .env (default: 1234)
- Notifications sent to: Admin email from backend .env

## Prioritized Backlog

### P0 (Critical) - Complete ✅
- All MVP and Phase 2 features implemented

### P1 (High Priority) - Upcoming
- [ ] Create reusable template version (config.json for employee list, team name, PTO allowances)
- [ ] Export PTO reports to CSV/PDF
- [ ] Bulk approve/reject for admin

### P2 (Medium Priority) - Future
- [ ] Multiple admin support with different roles
- [ ] Department-based calendar views
- [ ] PTO request comments/notes
- [ ] Calendar sync (Google/Outlook)

### P3 (Nice to Have) - Future
- [ ] Slack integration for notifications
- [ ] Team analytics dashboard
- [ ] Recurring time off (e.g., every Friday)

## Next Tasks
1. Create template version with config.json for easy customization
2. Export reports feature
3. Consider refactoring server.py into modular structure (routers, models, services)

## Key Files
- `/app/backend/server.py` - All backend logic, API endpoints, email integration
- `/app/frontend/src/pages/Dashboard.jsx` - Employee calendar view
- `/app/frontend/src/pages/AdminDashboard.jsx` - Admin management panel
- `/app/frontend/src/App.css` - PTO type colors and custom styling
