# SeatSure

SeatSure is a static inter-city bus seat selection and e-ticket booking interface built with HTML, CSS, and JavaScript. It demonstrates route selection, seat-map navigation, passenger fare categories, form validation, printing, QR rendering, and a concurrent double-booking conflict simulation..

## Run locally

SeatSure requires an HTTP server because it loads `data/routes.json` with `fetch`.

1. Install [Node.js](https://nodejs.org/) 18 or later.
2. Open a terminal in the project directory.
3. Start a local server:

   ```text
   python -m http.server 5500
   ```

   Alternatively, use the VS Code Live Server extension.
4. Visit `http://localhost:5500/`.

Do not open `index.html` directly through a `file://` URL; browser security rules prevent the route data from loading reliably.

## Project structure

```text
.
|-- index.html          # Application markup
|-- css/
|   `-- styles.css      # Layout, components, accessibility, and print styles
|-- js/
|   |-- app.js          # Route, seat, booking, validation, and simulation logic
|   `-- qr.js           # Local QR-code rendering
|-- data/
|   `-- routes.json     # Coach layouts and route catalog
|-- tests/
|   `-- validate-project.js
`-- TESTING.md          # Manual and automated verification checklist
```

## Features

- Six preconfigured inter-city routes and two coach layouts.
- Available, selected, and already-booked seat states.
- Up to four seats per booking.
- Adult, student, and child fares.
- Required passenger, email, and Nigerian 11-digit phone validation.
- Accessible seat-map controls and live status announcements.
- Printable e-ticket with booking reference and QR code.
- HTTP 409-style double-booking race demonstration.

## Automated validation

Run the dependency-free project checks:

```text
node tests/validate-project.js
```

The checks validate required files, HTML asset references and controls, route/coaching data structure, seat IDs, layouts, booked seats, and fares.

For browser behavior and edge-case verification, follow [TESTING.md](TESTING.md).
Omotoso Oluwatomisin BU24CSC1090 Form handler and Accessibility 
Jimoh Iseoluwa Faruq BU24CSC1063 Ticket & Booking Summary Views
Olutoye Jonathan BU24SEN1029	Documentation & Testing
Surulere David BU24SEN1114 Styling and Layout
Eniola Emmanuel Olamiposi BU24CSC1134 Responsive design & QA
Chikezie Nnebedum BU24CSC1094 Ticket Verification & Cross-Browser Testing
Femi-Philips Timisooreoluwa BU24CSC1046 Documentation and UI Review
Adeyanju Ayomide Victoria BU24CSC1008 Technical documentation,Test logs & QA
Victor Okorie BU24SEN1095 Supporter 
Jacobs Divine BU24SEN1044 project engineer and analyst. 
