// Lightweight deterministic QR-style matrix generator on HTML5 Canvas
window.SeatSureQR = {
  render(canvas, payload) {
    const ctx = canvas.getContext("2d");
    const size = 160;
    const modules = 25;
    const cell = Math.floor(size / modules);
    canvas.width = modules * cell;
    canvas.height = modules * cell;

    // White background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Deterministic hash stream from payload
    let hash = 2166136261;
    for (let i = 0; i < payload.length; i++) {
      hash ^= payload.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const drawFinder = (ox, oy) => {
      ctx.fillStyle = "#111827";
      ctx.fillRect(ox * cell, oy * cell, 7 * cell, 7 * cell);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect((ox + 1) * cell, (oy + 1) * cell, 5 * cell, 5 * cell);
      ctx.fillStyle = "#111827";
      ctx.fillRect((ox + 2) * cell, (oy + 2) * cell, 3 * cell, 3 * cell);
    };

    // Draw 3 standard QR finder patterns
    drawFinder(0, 0);
    drawFinder(modules - 7, 0);
    drawFinder(0, modules - 7);

    // Fill data modules
    ctx.fillStyle = "#111827";
    let seed = Math.abs(hash);
    for (let r = 0; r < modules; r++) {
      for (let c = 0; c < modules; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= modules - 8;
        const inBottomLeft = r >= modules - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;

        seed = (seed * 1664525 + 1013904223) % 4294967296;
        if ((seed & 1) === 1) {
          ctx.fillRect(c * cell, r * cell, cell, cell);
        }
      }
    }
  }
};