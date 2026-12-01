# SeatSure Testing Guide

## Automated checks

With Node.js 18 or later, run:

```text
node tests/validate-project.js
```

All checks must pass before browser testing begins.

## Manual browser checklist

Test in the latest supported versions of Chrome, Edge, Firefox, and Safari, or at least in one Chromium and one Firefox-family browser.

### Initial load

1. Serve the project over HTTP and open `/`.
2. Confirm the page title, header, route selector, seat map, and passenger panel load.
3. Confirm the first route is selected and the coach and route metadata are displayed.
4. Open browser developer tools and confirm there are no console or network errors.

### Route selection

1. Select every route in the dropdown.
2. Confirm the origin, destination, departure time, duration, fare, and coach type update.
3. Confirm all booked seats remain disabled.
4. Confirm previous selections and passenger data are cleared when the route changes.

### Seat selection

1. Select one seat and confirm it is marked selected and appears in the summary.
2. Add a second, third, and fourth seat; confirm passenger fields and totals update.
3. Attempt to select a fifth seat and confirm selection stops at four with a clear message.
4. Deselect seats and confirm passenger fields, seat list, and total update correctly.
5. Confirm booked seats cannot be selected.

### Keyboard and accessibility

1. Tab to the seat map and move between seats with Arrow keys.
2. Toggle a seat with Enter or Space.
3. Confirm focus does not move to a booked seat or aisle spacer.
4. Confirm the skip link moves focus to the main content.
5. Confirm status announcements are announced for route changes and seat actions.
6. Zoom the page to 200% and confirm the layout remains usable without overlap.

### Passenger and fare validation

1. Select seats and change each passenger category.
2. Confirm Adult, Student, and Child totals match 0%, 15%, and 25% discounts.
3. Submit with no passenger name, email, or phone; confirm the error summary is shown and focus moves to the first error.
4. Enter a name shorter than two characters and confirm it is rejected.
5. Enter an invalid email and confirm it is rejected.
6. Enter phone numbers shorter or longer than 11 digits and confirm they are rejected.
7. Enter valid values and confirm checkout is enabled only after at least one seat is selected.

### E-ticket

1. Complete a valid booking.
2. Confirm passenger names, seats, fare discounts, total, route, departure, and contact details appear correctly.
3. Confirm a booking reference is generated and a QR code is rendered.
4. Confirm selected seats become booked and disabled after checkout.
5. Use Print E-Ticket and confirm only the intended ticket content is suitable for printing.

### Concurrency simulation

1. Open the race simulator.
2. Confirm it identifies an available target seat.
3. Confirm the log shows both users and a 201/409 outcome.
4. Confirm the target seat is disabled after the simulation.
5. If the route has no available seat, confirm a clear no-seat message is shown.
6. Close the simulation panel and confirm it hides cleanly.

### Responsive and failure checks

1. Test at 320 px, 768 px, 1280 px, and 1440 px widths.
2. Confirm route controls, seat map, passenger form, and ticket remain readable.
3. Temporarily stop the server or rename the data file and reload.
4. Confirm the page reports a route-loading failure rather than continuing silently.

## Defect recording

For each defect, record:

- Browser and version
- Screen size
- Route and seat data used
- Exact steps to reproduce
- Expected result
- Actual result
- Screenshot or console excerpt, when available
