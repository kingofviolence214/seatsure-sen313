const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
let failures = 0;

function check(name, fn) {
  try {
    fn();
    console.log(`PASS  ${name}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL  ${name}`);
    console.error(`      ${error.message}`);
  }
}

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

check("required project files exist", () => {
  ["index.html", "css/styles.css", "js/app.js", "js/qr.js", "data/routes.json"].forEach((file) => {
    assert.ok(fs.existsSync(path.join(root, file)), `${file} is missing`);
  });
});

check("HTML contains required booking controls", () => {
  const html = read("index.html");
  [
    'id="route-select"',
    'id="seat-grid"',
    'id="booking-form"',
    'id="contact-email"',
    'id="contact-phone"',
    'id="checkout-btn"',
    'id="ticket-section"',
    'id="simulate-race-btn"',
    'src="js/qr.js"',
    'src="js/app.js"'
  ].forEach((marker) => assert.ok(html.includes(marker), `Missing ${marker}`));
});

check("HTML references existing local assets", () => {
  const html = read("index.html");
  const references = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((reference) => !/^https?:/.test(reference) && !reference.startsWith("#"));

  references.forEach((reference) => {
    assert.ok(fs.existsSync(path.join(root, reference)), `Broken local reference: ${reference}`);
  });
});

check("route data is valid JSON", () => {
  JSON.parse(read("data/routes.json"));
});

const data = JSON.parse(read("data/routes.json"));

check("route catalog contains unique IDs", () => {
  assert.ok(Array.isArray(data.routes) && data.routes.length > 0, "No routes found");
  const ids = data.routes.map((route) => route.id);
  assert.equal(new Set(ids).size, ids.length, "Duplicate route IDs found");
});

check("bus types and layouts are internally consistent", () => {
  assert.ok(data.busTypes && typeof data.busTypes === "object", "busTypes is missing");

  Object.values(data.busTypes).forEach((bus) => {
    assert.ok(Number.isInteger(bus.columns) && bus.columns > 0, `${bus.id}: invalid columns`);
    assert.ok(Number.isInteger(bus.rows) && bus.rows > 0, `${bus.id}: invalid rows`);
    assert.equal(bus.layout.length, bus.columns * bus.rows, `${bus.id}: layout does not match rows and columns`);

    const seatIds = bus.layout.filter((seat) => seat !== null);
    assert.equal(new Set(seatIds).size, seatIds.length, `${bus.id}: duplicate seat IDs`);
    bus.windowSeats.forEach((seat) => {
      assert.ok(seatIds.includes(seat), `${bus.id}: window seat ${seat} is absent from layout`);
    });
  });
});

check("every route references a coach and valid fields", () => {
  data.routes.forEach((route) => {
    assert.ok(data.busTypes[route.busTypeId], `${route.id}: unknown busTypeId ${route.busTypeId}`);
    ["origin", "destination", "departureTime", "duration"].forEach((field) => {
      assert.ok(typeof route[field] === "string" && route[field].trim(), `${route.id}: missing ${field}`);
    });
    assert.ok(Number.isFinite(route.fare) && route.fare > 0, `${route.id}: invalid fare`);
  });
});

check("booked seats exist and are not duplicated", () => {
  data.routes.forEach((route) => {
    const layout = data.busTypes[route.busTypeId].layout.filter((seat) => seat !== null);
    assert.ok(Array.isArray(route.bookedSeats), `${route.id}: bookedSeats is missing`);
    assert.equal(new Set(route.bookedSeats).size, route.bookedSeats.length, `${route.id}: duplicate booked seat`);
    route.bookedSeats.forEach((seat) => {
      assert.ok(layout.includes(seat), `${route.id}: booked seat ${seat} is absent from coach layout`);
    });
  });
});

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}

console.log("\nAll project checks passed.");
