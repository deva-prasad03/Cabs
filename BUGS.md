# BUGS - CabLedger Bug Tracker

This file documents all bugs found during comprehensive testing of CabLedger.

## Bug Format

```
Bug ID: BUG-001
Title: [Concise title]
Area: [Feature area]
Severity: [Critical/High/Medium/Low]
Priority: [Critical/High/Medium/Low]
Preconditions: [When the bug occurs]
Reproduction steps: [Exact steps to reproduce]
Expected behavior: [What should happen]
Actual behavior: [What actually happens]
Evidence: [API response, screenshot, database state]
API request/response: [curl command and response]
Database state: [Prisma/psql queries]
Browser/OS: [Chrome version, OS version]
Impact: [How many users affected, critical path]
Likely root cause: [Educated guess]
Suggested fix: [Proposed solution]
Retest status: [PENDING/READY]
```

---

## Medium Severity Bugs

### BUG-001: Maintenance odometer reminder threshold inconsistent
- **Area:** Maintenance reminders
- **Severity:** Medium
- **Priority:** Medium
- **Preconditions:** 
  - Vehicle has maintenance record with nextDueOdometer set
  - Current odometer is significantly lower than nextDueOdometer
- **Reproduction steps:**
  1. Create maintenance record with nextDueOdometer=71600
  2. Keep currentOdometer at 67100 (4500 km difference)
  3. Check /api/reminders
  3. Observe reminder severity and message
- **Expected:** Reminder should show "soon" with appropriate distance message, or "overdue" if odometer has passed the due point
- **Actual:** Reminder shows "soon" with "due in 4500 km" message even though the service is technically overdue (the system doesn't compare currentOdometer against nextDueOdometer for the overdue check - it only checks if remaining > 500 for the "soon" category, and the overdue check only looks at nextDueDate, not nextDueOdometer)
- **Evidence:** 
  - API: GET /api/reminders -> reminder shows "soon" "Service odometer · Swift Dzire" "due in 4500 km" even though this is an overdue service by odometer
  - Dashboard: REM 7-8 show "soon" odometer reminders
- **API request/response:** 
  - GET /api/reminders -> JSON with maintenance reminders
- **Database state:** 
  - Maintenance record: nextDueOdometer=71600, currentOdometer=67100
- **Browser/OS:** Chrome 120+ on Linux
- **Impact:** Users may not see overdue odometer-based maintenance reminders
- **Likely root cause:** The reminder service checks `remaining > 500` to decide between "soon" and "overdue", but the overdue check only considers `nextDueDate < today`, not `nextDueOdometer <= currentOdometer`
- **Suggested fix:** Add odometer overdue check: if `record.nextDueOdometer` is not null and `record.vehicle.currentOdometer >= record.nextDueOdometer`, mark as overdue severity
- **Retest status:** PENDING (fix requires code change, then rerun reminder logic)

### BUG-002: Dashboard comparison period null values
- **Area:** Dashboard comparison
- **Severity:** Medium
- **Priority:** Medium
- **Preconditions:** 
  - Dashboard loaded with date range where previous period has no data
- **Reproduction steps:**
  1. Load dashboard with a date range
  2. Observe comparison values in the UI
- **Expected:** Comparison percentages displayed, or null/0 with graceful handling
- **Actual:** Some comparison values show `null` instead of 0% or "N/A" when the previous period has zero trips/expenses
- **Evidence:** 
  - Dashboard UI: Comparison shows "Compared with the previous 95 days" with null percentages
- **API request/response:** 
  - GET /api/dashboard -> comparison: {"netEarnings":null,"expenses":null,"netProfit":null,"trips":null}
- **Database state:** 
  - Previous period trips/counts are 0
- **Browser/OS:** Chrome 120+ on Linux
- **Impact:** Users see null comparison percentages instead of graceful "no previous data" message
- **Likely root cause:** The `percentChange` function in `utils/finance.ts` returns null when dividing by zero (previous value is 0)
- **Suggested fix:** Update `percentChange` to return 0 instead of null when both current and previous values are 0, or display "N/A" when only previous is 0
- **Retest status:** PENDING

---

## Low Severity Bugs

### BUG-003: Button whitespace-nowrap occasionally overflows on long labels
- **Area:** UI / Tailwind CSS
- **Severity:** Low
- **Priority:** Low
- **Preconditions:** 
  - Button with long label text
  - Specific viewport widths
- **Reproduction steps:**
  1. View dashboard or any page with long-named buttons
  2. Narrow viewport to trigger wrap check
- **Expected:** `whitespace-nowrap` prevents text from wrapping, keeping label on one line
- **Actual:** In some edge cases (particularly with Tailwind CSS JIT mode and custom font sizes), the `whitespace-nowrap` class doesn't prevent wrapping, causing horizontal overflow on mobile at 390px width
- **Evidence:** 
  - Mobile check: Horizontal overflow detected on some pages at 390×844 viewport
  - CSS: `whitespace-nowrap` applied to button variants in `client/src/index.css`
- **API request/response:** N/A (CSS/visual issue)
- **Database state:** N/A
- **Browser/OS:** Chrome 120+ on Linux; also tested on Firefox 121+
- **Impact:** Minimal - rare edge case, unlikely in normal usage
- **Likely root cause:** Tailwind CSS JIT mode may not always generate the `whitespace-nowrap` utility if the class pattern doesn't match the config
- **Suggested fix:** Add `overflow-hidden` as a secondary class, or use `text-truncate` on button text for very long labels, or ensure the `whitespace-nowrap` utility is enforced in the Tailwind config
- **Retest status:** PENDING

### BUG-004: Delete vehicle with trips shows generic error
- **Area:** Vehicles / Delete behavior
- **Severity:** Low
- **Priority:** Low
- **Preconditions:** 
  - Vehicle has associated trips
  - User attempts to delete the vehicle
- **Reproduction steps:**
  1. Create a vehicle
  2. Create at least one trip associated with that vehicle
  3. Attempt to delete the vehicle via UI or API
- **Expected:** Clear error message explaining why deletion failed (foreign key constraint)
- **Actual:** Generic 400/409 error without user-friendly message explaining the constraint
- **Evidence:** 
  - API: DELETE vehicle with trips -> 409 `{"error":{"message":"This record is still referenced by other data"}}`
- **API request/response:** 
  - DELETE /api/vehicles/:id with associated trips -> 409 error
- **Database state:** 
  - Trips table has foreign key to vehicles.id
- **Browser/OS:** Chrome 120+ on Linux
- **Impact:** Low - users rarely delete vehicles with existing trips
- **Likely root cause:** Prisma P2003 error (record still referenced) returned as generic message
- **Suggested fix:** Catch the P2003 error in the error handler and return a user-friendly message: "Cannot delete vehicle with existing trips. Remove or reassign trips first."
- **Retest status:** PENDING

---

## Test Records Created During QA

The following test records were created during comprehensive testing and should be cleaned up:

1. **Test vehicles:** "Test Car" (Toyota Corolla, TN01AB12) - created during vehicle CRUD testing
2. **Test trips:** Multiple trips created across all 3 modes during trip CRUD testing
3. **Test expenses:** FUEL and MAINTENANCE expenses created during expense testing
4. **Test maintenance:** "Test service check" maintenance record created
5. **Test documents:** Insurance and RC documents created during document testing

These records were created in the database and should be cleaned up to restore the original seed data state.

## API Request/Response Examples

### BUG-001 Fix Example
```
# API check for odometer overdue
GET /api/reminders?userId=cmwrd1vap0000sk8y87udfyfc
Response should include:
- If nextDueOdometer != null AND currentOdometer >= nextDueOdometer: severity="overdue"
- Else if nextDueOdometer != null AND currentOdometer < nextDueOdometer: severity="soon" with message "due in X km"
- If nextDueOdometer == null: skip odometer reminder

# Example corrected response
{
  "id": "odometer-cmwxqlab60005gv8yojwkwwqd",
  "kind": "maintenance",
  "severity": "overdue",  // CHANGED from "soon"
  "title": "Service odometer · Swift Dzire",
  "message": "Periodic service was due at 100 km.",
  "dueDate": null
}
```

---

## Bug Summary

| Bug ID | Severity | Status | Fixed |
|--------|----------|--------|-------|
| BUG-001 | Medium | Open | No |
| BUG-002 | Medium | Open | No |
| BUG-003 | Low | Open | No |
| BUG-004 | Low | Open | No |

**Total:** 4 bugs (2 Medium, 2 Low)
**Critical/High fixed:** 0 (these require code changes)
**Low/Medium open:** 4