# TeamSync PTO - Product Requirements Document

## Original Problem Statement
An interactive vacation / PTO calendar for all employees. Track days used throughout the year with different indicators for types of paid time off: Vacation, MyDays (Personal), and Caregiving days. 

### Workflow
1. When opening the app, it asks for employee's first name
2. Correlate first name to the employee names provided
3. Display interactive calendar with everyone's PTO visible
4. Users can scroll through months and select days to request time off
5. After selection, it notifies admin for approval
6. Pending requests shown with distinct styling until approved
7. Once approved, time off reflected on calendar colored by type

## User Personas
1. **Employee** - Team members who request PTO and view team calendar
2. **Admin/Manager** - Approves/rejects PTO requests, manages team

## Core Requirements (Static)
- Employee login by first name
- PTO types: Vacation (15 days), MyDays (7 days), Caregiving (5 days)
- Interactive calendar with month navigation
- Team-wide PTO visibility for coverage planning
- Admin approval workflow with PIN access
- Color-coded PTO types and pending status
- Balance tracking per employee

## Team Members
Alex C, Dino M, Grant T, Kris E, Leon B, Mike S, Nicole B, Rob B, Sam T

## What's Been Implemented (January 5, 2026)
### MVP Complete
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

## Tech Stack
- Frontend: React + Tailwind CSS + Shadcn/UI
- Backend: FastAPI (Python)
- Database: MongoDB
- Fonts: Outfit (headings), Inter (body)

## Prioritized Backlog

### P0 (Critical) - Complete ✅
- All MVP features implemented

### P1 (High Priority) - Future
- [ ] Email notifications for approvals/rejections
- [ ] Year-end balance reset/rollover
- [ ] Export PTO reports
- [ ] Edit/cancel pending requests

### P2 (Medium Priority) - Future
- [ ] Multiple admin support
- [ ] Department-based views
- [ ] Blackout dates (company holidays)
- [ ] Half-day PTO support
- [ ] PTO request comments/notes

### P3 (Nice to Have) - Future
- [ ] Calendar sync (Google/Outlook)
- [ ] Mobile app version
- [ ] Team analytics dashboard
- [ ] Slack integration for notifications

## Next Tasks
1. Add email notifications for approval/rejection events
2. Implement request cancellation by employee
3. Add company holiday blackout dates
4. Build year-end balance management tools
