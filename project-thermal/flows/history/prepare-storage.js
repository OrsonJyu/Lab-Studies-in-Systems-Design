const d = msg.payload;

// 1. Validate thermal frame
if (!d || !Array.isArray(d.pixels)) {
    node.warn("Invalid thermal data");
    return null;
}

if (d.pixels.length !== 768) {
    node.warn("Expected 768 pixels");
    return null;
}

if (!d.pixels.every(Number.isFinite)) {
    node.warn("Invalid temperature values");
    return null;
}

// 2. Save one frame per second
const now = Date.now();
const last = context.get("lastSaved") || 0;

if (now - last < 1000) {
    return null;
}

context.set("lastSaved", now);

// 3. Prepare MongoDB document
const document = {
    received_at: new Date(),
    device_id: d.device_id,
    sensor_type: "thermal",
    test_run: "thermal-ws-continuous",
    schema_version: d.schema_version,
    frame_id: d.frame_id,
    capture_ms: d.capture_ms,
    width: d.width,
    height: d.height,
    unit: d.unit,
    pixels: d.pixels
};

// Store device capture time for synchronized frames (old firmware omits it).
if (Number.isSafeInteger(d.captured_at_ms) && d.captured_at_ms > 0) {
    const capturedAt = new Date(d.captured_at_ms);
    if (Number.isFinite(capturedAt.getTime())) {
        document.captured_at = capturedAt;
    }
}

// 4. Send to MongoDB
msg.payload = [document];

node.status({
    fill: "green",
    shape: "dot",
    text: "Sending frame " + d.frame_id
});

return msg;
