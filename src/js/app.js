const MAX_SEATS = 4;
const DISCOUNTS = {
  adult: { label: "Adult (Standard)", rate: 0 },
  student: { label: "Student (15% Off)", rate: 0.15 },
  child: { label: "Child under 12 (25% Off)", rate: 0.25 }
};

const state = {
  busTypes: {},
  routes: [],
  currentRoute: null,
  selectedSeats: [], // Array of seat IDs e.g. ["2A", "2B"]
  passengers: {}     // Map seatId -> { name, category }
};

// DOM References
const routeSelect = document.getElementById("route-select");
const routeMeta = document.getElementById("route-meta");
const seatGrid = document.getElementById("seat-grid");
const selectedCountEl = document.getElementById("selected-count");
const selectedListEl = document.getElementById("selected-list");
const baseFareEl = document.getElementById("base-fare-display");
const totalFareEl = document.getElementById("total-fare-display");
const passengerFieldsEl = document.getElementById("passenger-fields");
const bookingForm = document.getElementById("booking-form");
const errorSummaryEl = document.getElementById("form-error-summary");
const checkoutBtn = document.getElementById("checkout-btn");
const srAnnouncer = document.getElementById("sr-announcer");
const ticketSection = document.getElementById("ticket-section");
const ticketBody = document.getElementById("ticket-body");
const simulateRaceBtn = document.getElementById("simulate-race-btn");
const racePanel = document.getElementById("race-panel");
const raceLog = document.getElementById("race-log");
const closeRaceBtn = document.getElementById("close-race-btn");

function announce(message) {
  srAnnouncer.textContent = "";
  requestAnimationFrame(() => {
    srAnnouncer.textContent = message;
  });
}

function formatNaira(amount) {
  return `₦${Math.round(amount).toLocaleString("en-NG")}`;
}

async function init() {
  try {
    const response = await fetch("data/routes.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    state.busTypes = data.busTypes;
    state.routes = data.routes;

    populateRouteDropdown();
    selectRoute(state.routes[0].id);
    bindEvents();
  } catch (err) {
    routeMeta.textContent = "Failed to load routes data. Please run via a local HTTP server.";
    console.error(err);
  }
}

function populateRouteDropdown() {
  routeSelect.innerHTML = state.routes
    .map(
      (r) =>
        `<option value="${r.id}">${r.origin} → ${r.destination} (${r.departureTime}) - ${formatNaira(r.fare)}</option>`
    )
    .join("");
}

function selectRoute(routeId) {
  state.currentRoute = state.routes.find((r) => r.id === routeId);
  state.selectedSeats = [];
  state.passengers = {};
  ticketSection.hidden = true;
  errorSummaryEl.hidden = true;

  const busType = state.busTypes[state.currentRoute.busTypeId];
  routeMeta.innerHTML = `
    <strong>Coach:</strong> ${busType.name}<br>
    <strong>Duration:</strong> ${state.currentRoute.duration} &bull;
    <strong>Fare:</strong> ${formatNaira(state.currentRoute.fare)}
  `;

  renderSeatMap();
  updateCheckoutUI();
  announce(`Loaded route ${state.currentRoute.origin} to ${state.currentRoute.destination}.`);
}

function renderSeatMap() {
  const route = state.currentRoute;
  const busType = state.busTypes[route.busTypeId];

  seatGrid.style.gridTemplateColumns = `repeat(${busType.columns}, minmax(44px, 1fr))`;
  seatGrid.innerHTML = "";

  busType.layout.forEach((seatId, index) => {
    const row = Math.floor(index / busType.columns);
    const col = index % busType.columns;

    if (seatId === null) {
      const aisle = document.createElement("div");
      aisle.className = "aisle-spacer";
      aisle.setAttribute("aria-hidden", "true");
      seatGrid.appendChild(aisle);
      return;
    }

    const isBooked = route.bookedSeats.includes(seatId);
    const isSelected = state.selectedSeats.includes(seatId);
    const position = busType.windowSeats.includes(seatId) ? "window" : "aisle";
    const statusText = isBooked ? "booked" : isSelected ? "selected" : "available";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "seat-btn";
    btn.textContent = seatId;
    btn.dataset.seatId = seatId;
    btn.dataset.row = String(row);
    btn.dataset.col = String(col);
    btn.setAttribute("aria-label", `Seat ${seatId}, ${position}, ${statusText}`);
    btn.setAttribute("aria-pressed", String(isSelected));

    if (isBooked) {
      btn.disabled = true;
    }

    seatGrid.appendChild(btn);
  });
}

function toggleSeat(seatId) {
  const route = state.currentRoute;
  const busType = state.busTypes[route.busTypeId];
  if (route.bookedSeats.includes(seatId)) return;

  const existingIndex = state.selectedSeats.indexOf(seatId);
  const position = busType.windowSeats.includes(seatId) ? "window" : "aisle";

  if (existingIndex > -1) {
    state.selectedSeats.splice(existingIndex, 1);
    delete state.passengers[seatId];
    announce(`Seat ${seatId} deselected.`);
  } else {
    if (state.selectedSeats.length >= MAX_SEATS) {
      announce(`Maximum of ${MAX_SEATS} seats allowed per booking.`);
      alert(`You can select a maximum of ${MAX_SEATS} seats per booking.`);
      return;
    }
    state.selectedSeats.push(seatId);
    state.passengers[seatId] = { name: "", category: "adult" };
    announce(`Seat ${seatId}, ${position}, selected.`);
  }

  // Update button attributes without rebuilding entire DOM (preserves focus)
  const btn = seatGrid.querySelector(`button[data-seat-id="${seatId}"]`);
  if (btn) {
    const nowSelected = state.selectedSeats.includes(seatId);
    btn.setAttribute("aria-pressed", String(nowSelected));
    btn.setAttribute(
      "aria-label",
      `Seat ${seatId}, ${position}, ${nowSelected ? "selected" : "available"}`
    );
  }

  updateCheckoutUI();
}

function calculateTotal() {
  const base = state.currentRoute.fare;
  return state.selectedSeats.reduce((sum, seatId) => {
    const cat = state.passengers[seatId]?.category || "adult";
    const discount = DISCOUNTS[cat].rate;
    return sum + base * (1 - discount);
  }, 0);
}

function updateCheckoutUI() {
  const count = state.selectedSeats.length;
  selectedCountEl.textContent = String(count);
  selectedListEl.textContent = count > 0 ? state.selectedSeats.join(", ") : "None";
  baseFareEl.textContent = formatNaira(state.currentRoute.fare);
  totalFareEl.textContent = formatNaira(calculateTotal());
  checkoutBtn.disabled = count === 0;

  if (count === 0) {
    passengerFieldsEl.innerHTML =
      '<p class="empty-state">Select at least one seat from the bus map to enter passenger details.</p>';
    return;
  }

  passengerFieldsEl.innerHTML = state.selectedSeats
    .map((seatId) => {
      const p = state.passengers[seatId];
      return `
        <fieldset class="passenger-card">
          <legend>Passenger for Seat ${seatId}</legend>
          <div class="passenger-grid">
            <div class="form-group">
              <label for="pax-name-${seatId}">Full Name</label>
              <input
                type="text"
                id="pax-name-${seatId}"
                data-seat-input="${seatId}"
                data-field="name"
                value="${p.name}"
                required
                placeholder="e.g. Amina Bello"
              >
            </div>
            <div class="form-group">
              <label for="pax-cat-${seatId}">Passenger Type</label>
              <select id="pax-cat-${seatId}" data-seat-input="${seatId}" data-field="category">
                <option value="adult" ${p.category === "adult" ? "selected" : ""}>Adult (Full Fare)</option>
                <option value="student" ${p.category === "student" ? "selected" : ""}>Student (-15%)</option>
                <option value="child" ${p.category === "child" ? "selected" : ""}>Child (-25%)</option>
              </select>
            </div>
          </div>
        </fieldset>
      `;
    })
    .join("");
}

function handleGridKeydown(e) {
  const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  if (!keys.includes(e.key)) return;

  const active = document.activeElement;
  if (!active || !active.classList.contains("seat-btn")) return;

  e.preventDefault();
  const busType = state.busTypes[state.currentRoute.busTypeId];
  let row = Number(active.dataset.row);
  let col = Number(active.dataset.col);

  const step = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1]
  }[e.key];

  // Move across grid coordinates, skipping null aisle spacers
  while (true) {
    row += step[0];
    col += step[1];
    if (row < 0 || row >= busType.rows || col < 0 || col >= busType.columns) {
      break;
    }
    const target = seatGrid.querySelector(
      `button.seat-btn[data-row="${row}"][data-col="${col}"]`
    );
    if (target) {
      target.focus();
      break;
    }
  }
}

function validateAndSubmit(e) {
  e.preventDefault();
  const errors = [];

  state.selectedSeats.forEach((seatId) => {
    const pax = state.passengers[seatId];
    if (!pax || pax.name.trim().length < 2) {
      errors.push({
        fieldId: `pax-name-${seatId}`,
        msg: `Enter a valid full name for Seat ${seatId}.`
      });
    }
  });

  const emailInput = document.getElementById("contact-email");
  if (!emailInput.value.trim() || !emailInput.validity.valid) {
    errors.push({
      fieldId: "contact-email",
      msg: "Enter a valid contact email address."
    });
  }

  const phoneInput = document.getElementById("contact-phone");
  if (!/^[0-9]{11}$/.test(phoneInput.value.trim())) {
    errors.push({
      fieldId: "contact-phone",
      msg: "Enter a valid 11-digit Nigerian phone number."
    });
  }

  if (errors.length > 0) {
    errorSummaryEl.hidden = false;
    errorSummaryEl.innerHTML = `
      <strong>Please fix the following errors before checkout:</strong>
      <ul>
        ${errors.map((err) => `<li><a href="#${err.fieldId}">${err.msg}</a></li>`).join("")}
      </ul>
    `;
    document.getElementById(errors[0].fieldId)?.focus();
    announce(`Form has ${errors.length} validation errors.`);
    return;
  }

  errorSummaryEl.hidden = true;
  completeBooking(emailInput.value.trim(), phoneInput.value.trim());
}

function completeBooking(email, phone) {
  const ref = `SS-${Date.now().toString(36).toUpperCase()}`;
  const total = calculateTotal();
  const route = state.currentRoute;

  // Mark seats as booked in state
  route.bookedSeats.push(...state.selectedSeats);

  const passengerRows = state.selectedSeats
    .map((seatId) => {
      const p = state.passengers[seatId];
      const price = route.fare * (1 - DISCOUNTS[p.category].rate);
      return `<li><strong>Seat ${seatId}:</strong> ${p.name} (${DISCOUNTS[p.category].label}) &mdash; ${formatNaira(price)}</li>`;
    })
    .join("");

  ticketBody.innerHTML = `
    <div>
      <p><strong>Booking Reference:</strong> ${ref}</p>
      <p><strong>Route:</strong> ${route.origin} &rarr; ${route.destination}</p>
      <p><strong>Departure:</strong> ${route.departureTime} (${route.duration})</p>
      <p><strong>Contact:</strong> ${email} | ${phone}</p>
      <p><strong>Passengers &amp; Seats:</strong></p>
      <ul>${passengerRows}</ul>
      <p><strong>Total Paid:</strong> ${formatNaira(total)}</p>
    </div>
    <div class="qr-box">
      <canvas id="ticket-qr" aria-label="QR Code for booking reference ${ref}"></canvas>
      <small>${ref}</small>
    </div>
  `;

  const qrCanvas = document.getElementById("ticket-qr");
  window.SeatSureQR.render(qrCanvas, `${ref}|${route.id}|${state.selectedSeats.join(",")}|${total}`);

  state.selectedSeats = [];
  state.passengers = {};
  renderSeatMap();
  updateCheckoutUI();

  ticketSection.hidden = false;
  ticketSection.scrollIntoView({ behavior: "smooth" });
  announce(`Booking confirmed. Reference ${ref}.`);
}

// Challenge Requirement: Simulated Concurrent Booking Race (HTTP 409 Conflict)
function runConcurrencySimulation() {
  const route = state.currentRoute;
  const busType = state.busTypes[route.busTypeId];
  const targetSeat = busType.layout.find(
    (s) => s !== null && !route.bookedSeats.includes(s)
  );

  racePanel.hidden = false;

  if (!targetSeat) {
    raceLog.textContent = "All seats on this route are already booked. Switch routes to run simulation.";
    return;
  }

  const t0 = performance.now().toFixed(2);
  raceLog.textContent = `[T+${t0}ms] Target Route: ${route.id} (${route.origin} -> ${route.destination})\n`;
  raceLog.textContent += `[T+${t0}ms] Target Seat: ${targetSeat} (Currently status: AVAILABLE, version: v1)\n\n`;

  setTimeout(() => {
    const t1 = performance.now().toFixed(2);
    raceLog.textContent += `[T+${t1}ms] User A sends: POST /api/bookings { routeId: "${route.id}", seat: "${targetSeat}", version: 1 }\n`;
    raceLog.textContent += `[T+${t1}ms] User B sends: POST /api/bookings { routeId: "${route.id}", seat: "${targetSeat}", version: 1 }\n\n`;
  }, 250);

  setTimeout(() => {
    const t2 = performance.now().toFixed(2);
    // Server acquires row-level lock / atomic conditional UPDATE
    route.bookedSeats.push(targetSeat);
    state.selectedSeats = state.selectedSeats.filter((s) => s !== targetSeat);
    delete state.passengers[targetSeat];
    renderSeatMap();
    updateCheckoutUI();

    raceLog.textContent += `[T+${t2}ms] SERVER DB TRANSACTION (Atomic Row Lock on seat="${targetSeat}"):\n`;
    raceLog.textContent += `  -> User A arrives 0.4ms first: UPDATE seats SET status='BOOKED', version=2 WHERE seat='${targetSeat}' AND version=1 (1 row affected)\n`;
    raceLog.textContent += `  -> HTTP/1.1 201 Created { bookingRef: "SS-USERA", seat: "${targetSeat}" }\n\n`;
    raceLog.textContent += `  -> User B executes next: UPDATE seats SET status='BOOKED', version=2 WHERE seat='${targetSeat}' AND version=1 (0 rows affected)\n`;
    raceLog.textContent += `  -> HTTP/1.1 409 Conflict { error: "SEAT_ALREADY_BOOKED", message: "Seat ${targetSeat} was just taken by another passenger." }\n\n`;
    raceLog.textContent += `[UI SYNC] Seat ${targetSeat} automatically locked and disabled on the seat map.`;
    announce(`Concurrency simulation complete. Seat ${targetSeat} booked by User A; User B received HTTP 409 Conflict.`);
  }, 700);
}

function bindEvents() {
  routeSelect.addEventListener("change", (e) => selectRoute(e.target.value));

  // Single delegated event listener on the seat map container
  seatGrid.addEventListener("click", (e) => {
    const seatBtn = e.target.closest("button.seat-btn");
    if (!seatBtn || seatBtn.disabled) return;
    toggleSeat(seatBtn.dataset.seatId);
  });

  // Full keyboard arrow navigation on seat map
  seatGrid.addEventListener("keydown", handleGridKeydown);

  // Delegated input listeners for dynamic passenger fields
  passengerFieldsEl.addEventListener("input", (e) => {
    const seatId = e.target.dataset.seatInput;
    const field = e.target.dataset.field;
    if (seatId && field && state.passengers[seatId]) {
      state.passengers[seatId][field] = e.target.value;
    }
  });

  passengerFieldsEl.addEventListener("change", (e) => {
    const seatId = e.target.dataset.seatInput;
    const field = e.target.dataset.field;
    if (seatId && field === "category" && state.passengers[seatId]) {
      state.passengers[seatId].category = e.target.value;
      totalFareEl.textContent = formatNaira(calculateTotal());
    }
  });

  bookingForm.addEventListener("submit", validateAndSubmit);
  document.getElementById("print-ticket-btn").addEventListener("click", () => window.print());
  simulateRaceBtn.addEventListener("click", runConcurrencySimulation);
  closeRaceBtn.addEventListener("click", () => {
    racePanel.hidden = true;
  });
}

init();