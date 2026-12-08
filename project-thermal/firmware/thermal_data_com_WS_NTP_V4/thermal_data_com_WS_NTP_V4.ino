#include <Arduino.h>
#include <Wire.h>
#include <WiFi.h>
#include <WebSocketsClient.h>
#include <MLX90642.h>
#include <math.h>
#include <atomic>
#include <time.h>
#include <sys/time.h>
#include <esp_sntp.h>

#include "thermal_local.h"

constexpr uint16_t WS_PORT = 1880;
const char* WS_PATH = "/thermal";

WebSocketsClient webSocket;

// =====================================
// 3. MLX90642 Configuration
// =====================================

// V4 prototype wiring differs from V2. Check the board before flashing.
#define SDA_PIN 5
#define SCL_PIN 4

constexpr size_t PIXEL_COUNT = 768;

// Avoid conflict with MLX90642.h
constexpr uint32_t THERMAL_I2C_CLOCK_HZ = 400000;

// Target: 4 FPS
constexpr uint32_t FRAME_INTERVAL_MS = 250;

MLX90642 thermal;
float pixels[PIXEL_COUNT];

// =====================================
// 4. Global Variables
// =====================================

uint32_t lastReadStart = 0;
uint32_t lastFrameStart = 0;
uint32_t lastWifiRetry = 0;
uint32_t frameId = 0;

bool wifiWasConnected = false;
std::atomic<bool> clockSynchronized{false};

void onClockSync(struct timeval* syncedTime) {
  clockSynchronized.store(true);
  struct tm localTime;
  char text[32];
  localtime_r(&syncedTime->tv_sec, &localTime);
  strftime(text, sizeof(text), "%Y-%m-%d %H:%M:%S", &localTime);
  Serial.printf("[NTP] Synced: %s HKT (+08:00)\n", text);
}

// Return zero until this boot has received a real SNTP reply.
int64_t captureEpochMs() {
  struct timeval now;
  if (!clockSynchronized.load() || gettimeofday(&now, nullptr) != 0) {
    return 0;
  }
  return static_cast<int64_t>(now.tv_sec) * 1000 + now.tv_usec / 1000;
}

String frameJson;
bool jsonReady = false;

// =====================================
// 5. WebSocket Event Handler
// =====================================

void webSocketEvent(
  WStype_t type,
  uint8_t* payload,
  size_t length
) {

  switch (type) {

    case WStype_CONNECTED:
      Serial.println("[WS] Connected!");
      break;

    case WStype_DISCONNECTED:
      Serial.println("[WS] Disconnected");
      break;

    case WStype_TEXT:
      Serial.printf(
        "[WS] Received: %.*s\n",
        (int)length,
        (const char*)payload
      );
      break;

    case WStype_ERROR:
      Serial.println("[WS] Error");
      break;

    case WStype_PING:
      Serial.println("[WS] Ping");
      break;

    case WStype_PONG:
      Serial.println("[WS] Pong");
      break;

    default:
      break;
  }
}

// =====================================
// 6. Send Thermal Frame
// =====================================

void sendThermalFrame(uint32_t captureMs, int64_t capturedAtMs) {

  if (!jsonReady) {
    Serial.println("[WS] JSON buffer unavailable");
    return;
  }

  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Not connected");
    return;
  }

  if (!webSocket.isConnected()) {
    Serial.println("[WS] Not connected");
    return;
  }

  // Reuse JSON buffer
  frameJson = "";

  uint32_t id = ++frameId;

  frameJson = "{\"schema_version\":1,";
  frameJson += "\"device_id\":\"sd5531-thermal-01\",";

  frameJson += "\"frame_id\":";
  frameJson += String(id);

  frameJson += ",\"capture_ms\":";
  frameJson += String(captureMs);

  if (capturedAtMs > 0) {
    frameJson += ",\"captured_at_ms\":";
    frameJson += String(static_cast<long long>(capturedAtMs));
  }

  frameJson += ",\"width\":32,\"height\":24,";
  frameJson += "\"unit\":\"C\",\"pixels\":[";

  // Add all 768 temperature values
  for (size_t i = 0; i < PIXEL_COUNT; i++) {

    if (i > 0) {
      frameJson += ",";
    }

    frameJson += String(pixels[i], 2);
  }

  frameJson += "]}";

  // Measure WebSocket send time
  uint32_t sendStart = millis();

  bool sent = webSocket.sendTXT(frameJson);

  uint32_t sendMs = millis() - sendStart;

  Serial.printf(
    "[WS] Frame %lu | %u bytes | sent=%s | send=%lu ms\n",
    (unsigned long)id,
    (unsigned)frameJson.length(),
    sent ? "YES" : "NO",
    (unsigned long)sendMs
  );
}

// =====================================
// 7. Setup
// =====================================

void setup() {

  Serial.begin(115200);
  delay(2000);

  Serial.println();
  Serial.println("=================================");
  Serial.println(" SD5531 FAST THERMAL STREAM");
  Serial.println(" MLX90642 + ESP32-C3 + WebSocket");
  Serial.println("=================================");

  // ---------------------------------
  // Initialize I2C
  // ---------------------------------

  Wire.begin(SDA_PIN, SCL_PIN);

  Wire.setClock(THERMAL_I2C_CLOCK_HZ);

  Serial.printf(
    "[I2C] Clock: %lu Hz\n",
    (unsigned long)THERMAL_I2C_CLOCK_HZ
  );

  // ---------------------------------
  // Detect MLX90642
  // ---------------------------------

  Wire.beginTransmission(0x66);

  if (Wire.endTransmission() != 0) {

    Serial.println("[Sensor] Not detected!");

    while (true) {
      delay(1000);
    }
  }

  Serial.println("[Sensor] Detected");

  // ---------------------------------
  // Allocate JSON buffer
  // ---------------------------------

  jsonReady = frameJson.reserve(12000);

  if (!jsonReady) {
    Serial.println("[Memory] JSON allocation failed!");
  } else {
    Serial.println("[Memory] JSON buffer ready");
  }

  // ---------------------------------
  // Start Wi-Fi
  // ---------------------------------

  sntp_set_time_sync_notification_cb(onClockSync);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);

  WiFi.begin(
    WIFI_SSID,
    WIFI_PASSWORD
  );

  Serial.println("[WiFi] Connecting...");

  // ---------------------------------
  // Start WebSocket
  // ---------------------------------

  webSocket.begin(
    WS_HOST,
    WS_PORT,
    WS_PATH
  );

  webSocket.onEvent(webSocketEvent);

  // Reconnect every 5 seconds
  webSocket.setReconnectInterval(5000);

  // Heartbeat
  webSocket.enableHeartbeat(
    30000,
    10000,
    2
  );

  Serial.printf(
    "[WS] Target: ws://%s:%u%s\n",
    WS_HOST,
    WS_PORT,
    WS_PATH
  );

  Serial.printf(
    "[System] Target interval: %lu ms\n",
    (unsigned long)FRAME_INTERVAL_MS
  );
}

// =====================================
// 8. Main Loop
// =====================================

void loop() {

  // Maintain WebSocket connection
  webSocket.loop();

  // ---------------------------------
  // Wi-Fi Connection Management
  // ---------------------------------

  bool wifiConnected =
    WiFi.status() == WL_CONNECTED;

  if (wifiConnected && !wifiWasConnected) {

    Serial.print("[WiFi] Connected, IP: ");
    Serial.println(WiFi.localIP());
    configTzTime("HKT-8", "time.cloudflare.com", "pool.ntp.org", "time.google.com");
    Serial.println("[NTP] Requesting time over Wi-Fi");
  }

  if (!wifiConnected) {

    if (wifiWasConnected) {
      Serial.println("[WiFi] Disconnected");
    }

    if (millis() - lastWifiRetry >= 10000) {

      lastWifiRetry = millis();

      WiFi.reconnect();

      Serial.println("[WiFi] Reconnecting...");
    }
  }

  wifiWasConnected = wifiConnected;

  // ---------------------------------
  // Frame Scheduling
  // ---------------------------------

  if (
    millis() - lastReadStart <
    FRAME_INTERVAL_MS
  ) {
    delay(1);
    return;
  }

  uint32_t frameStart = millis();

  lastReadStart = frameStart;

  // Measure real frame interval
  uint32_t actualInterval = 0;

  if (lastFrameStart != 0) {

    actualInterval =
      frameStart - lastFrameStart;
  }

  lastFrameStart = frameStart;

  // ---------------------------------
  // Sensor Register Check
  // ---------------------------------

  if (
    thermal.readAddr_unsigned(0x3C10)
    == 0xFFFF
  ) {

    Serial.println("[Sensor] I2C register read failed");

    return;
  }

  // ---------------------------------
  // Read Thermal Matrix
  // ---------------------------------

  uint32_t readStart = millis();

  thermal.readTempC(pixels);

  uint32_t captureMs = millis();
  const int64_t capturedAtMs = captureEpochMs();

  uint32_t readMs =
    captureMs - readStart;

  // ---------------------------------
  // Validate and Analyze Temperatures
  // ---------------------------------

  float minT = INFINITY;
  float maxT = -INFINITY;
  float sum = 0;

  for (size_t i = 0; i < PIXEL_COUNT; i++) {

    float t = pixels[i];

    if (!isfinite(t)) {

      Serial.printf(
        "[Sensor] Invalid pixel: %u\n",
        (unsigned)i
      );

      return;
    }

    if (t < minT) minT = t;
    if (t > maxT) maxT = t;

    sum += t;
  }

  float avgT = sum / PIXEL_COUNT;

  // ---------------------------------
  // Calculate Actual FPS
  // ---------------------------------

  float fps = 0;

  if (actualInterval > 0) {

    fps =
      1000.0f / actualInterval;
  }

  // ---------------------------------
  // Serial Diagnostics
  // ---------------------------------

  Serial.printf(
    "[THERMAL] Read=%lu ms | FPS=%.2f | Min=%.2f | Max=%.2f | Avg=%.2f\n",
    (unsigned long)readMs,
    fps,
    minT,
    maxT,
    avgT
  );

  // ---------------------------------
  // Send via WebSocket
  // ---------------------------------

  sendThermalFrame(captureMs, capturedAtMs);
}
