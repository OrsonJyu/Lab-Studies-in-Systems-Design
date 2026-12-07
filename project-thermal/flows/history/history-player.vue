<template>
    <div class="hist-root">
      <h3>MLX90642 Historical Thermal View</h3>

      <!-- Historical data filters -->
      <div class="hist-filters">
        <div class="hist-filter-title">
          Historical Data Query
        </div>

        <div class="hist-filter-grid">
          <label>
            Device ID
            <input
              type="text"
              v-model.trim="deviceId"
              placeholder="Device ID"
            />
          </label>

          <label>
            Start Time (Hong Kong)
            <input
              type="datetime-local"
              step="1"
              v-model="startLocal"
            />
          </label>

          <label>
            End Time (Hong Kong)
            <input
              type="datetime-local"
              step="1"
              v-model="endLocal"
            />
          </label>
        </div>

        <div class="hist-filter-actions">
          <button @click="searchRecentRange" :disabled="loading">
            Last 5 Minutes
          </button>

          <button
            class="hist-search"
            @click="requestHistory"
            :disabled="loading"
          >
            {{ loading ? "Searching..." : "Search History" }}
          </button>
        </div>

        <div v-if="error" class="hist-error">
          {{ error }}
        </div>

        <div class="hist-hint">
          Maximum 500 frames per query.
          For longer recordings, select a shorter time range.
        </div>
      </div>

      <!-- Recorded time -->
      <div class="hist-time">
        <strong>Recorded Time:</strong>
        {{ formatTime(currentFrame?.received_at) }}
      </div>

      <!-- Original live thermal renderer -->
      <canvas
        ref="heatmap"
        width="640"
        height="480"
        class="hist-heatmap"
      ></canvas>

      <canvas
        ref="source"
        width="32"
        height="24"
        style="display:none"
      ></canvas>

      <!-- Original color scale -->
      <div class="hist-color-container">
        <div class="hist-colorbar"></div>

        <div class="hist-color-labels">
          <span>{{ min }} °C</span>
          <span>Auto Color Scale</span>
          <span>{{ max }} °C</span>
        </div>
      </div>

      <!-- History playback -->
      <div class="hist-player">
        <div class="hist-range">
          <span>{{ formatTime(frames[0]?.received_at) }}</span>
          <span>{{ formatTime(frames[frames.length - 1]?.received_at) }}</span>
        </div>

        <input
          type="range"
          class="hist-slider"
          min="0"
          :max="Math.max(0, frames.length - 1)"
          :value="index"
          :disabled="frames.length === 0"
          @input="seek"
        />

        <div class="hist-player-row">
          <button
            @click="previous"
            :disabled="index === 0"
          >
            ◀ Previous
          </button>

          <button
            class="hist-play"
            @click="togglePlay"
            :disabled="frames.length === 0"
          >
            {{ playing ? "⏸ Pause" : "▶ Play" }}
          </button>

          <button
            @click="next"
            :disabled="index >= frames.length - 1"
          >
            Next ▶
          </button>

          <select
            v-model.number="speed"
            @change="changeSpeed"
          >
            <option :value="1">1×</option>
            <option :value="2">2×</option>
            <option :value="4">4×</option>
            <option :value="10">10×</option>
          </select>
        </div>
      </div>

      <!-- Statistics -->
      <div class="hist-stats">
        <p>Device: {{ currentFrame?.device_id || "-" }}</p>
        <p>Frame: {{ frame }}</p>
        <p>
          History Position:
          {{ frames.length ? index + 1 : 0 }} / {{ frames.length }}
        </p>
        <p>Min: {{ min }} °C</p>
        <p>Max: {{ max }} °C</p>
        <p>Average: {{ avg }} °C</p>
        <p>Playback Speed: {{ speed }}×</p>
        <p>Render Time: {{ renderTime }} ms</p>
        <p>Display: 640 x 480 (Smooth)</p>
        <p>{{ status }}</p>
      </div>
    </div>
  </template>

  <script>
  export default {
    data() {
      return {
        deviceId: "sd5531-thermal-01",
        startLocal: "2026-12-03T16:07:00",
        endLocal: "2026-12-03T16:09:00",

        loading: false,
        error: "",

        frames: [],
        index: 0,
        playing: false,
        timer: null,
        speed: 4,

        frame: "-",
        min: "-",
        max: "-",
        avg: "-",
        renderTime: "-",
        status: "Select a time range and search."
      };
    },

    computed: {
      currentFrame() {
        return this.frames[this.index] || null;
      }
    },

    watch: {
      msg: function(newMsg) {
        if (Array.isArray(newMsg?.payload)) {
          this.loadFrames(newMsg);
        }
      }
    },

    mounted() {
      this.setRecentRange();
      this.status = "Loading the latest recorded frame...";
      this.send({
        topic: "thermal-history-latest",
        payload: { device_id: this.deviceId }
      });
    },

    unmounted() {
      this.stopPlayback();
    },

    methods: {
      // Convert a Date into a Hong Kong datetime-local value
      toHKLocal(date) {
        const parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Hong_Kong",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hourCycle: "h23"
        }).formatToParts(date);

        const get = name =>
          parts.find(p => p.type === name)?.value || "00";

        return (
          get("year") + "-" +
          get("month") + "-" +
          get("day") + "T" +
          get("hour") + ":" +
          get("minute") + ":" +
          get("second")
        );
      },

      searchRecentRange() {
        this.setRecentRange();
        this.requestHistory();
      },

      setRecentRange() {
        const now = new Date();
        const earlier = new Date(
          now.getTime() - 5 * 60 * 1000
        );

        this.startLocal = this.toHKLocal(earlier);
        this.endLocal = this.toHKLocal(now);
      },

      toUTC(value) {
        if (!value) return null;

        // Explicitly interpret the input as Hong Kong time
        const local = value.length === 16
          ? value + ":00"
          : value;

        const date = new Date(local + "+08:00");

        if (!Number.isFinite(date.getTime())) {
          return null;
        }

        return date.toISOString();
      },

      requestHistory() {
        const start = this.toUTC(this.startLocal);
        const end = this.toUTC(this.endLocal);

        if (!this.deviceId || !start || !end) {
          this.error = "Please complete all query fields.";
          return;
        }

        if (new Date(end) <= new Date(start)) {
          this.error = "End time must be after start time.";
          return;
        }

        this.stopPlayback();
        this.error = "";
        this.loading = true;
        this.status = "Querying historical data...";

        this.send({
          topic: "thermal-history-query",
          payload: {
            device_id: this.deviceId,
            start: start,
            end: end
          }
        });
      },

      loadFrames(message) {
        if (!message || !Array.isArray(message.payload)) {
          return;
        }

        this.stopPlayback();
        this.loading = false;
        this.error = "";

        this.frames = message.payload
          .filter(f =>
            f &&
            Number(f.width) === 32 &&
            Number(f.height) === 24 &&
            Array.isArray(f.pixels) &&
            f.pixels.length === 768
          )
          .sort((a, b) =>
            new Date(a.received_at).getTime() -
            new Date(b.received_at).getTime()
          );

        this.index = 0;

        if (this.frames.length === 0) {
          this.status = "No frames found in this time range.";
        } else if (this.frames.length >= 500) {
          this.status =
            "Loaded 500 frames (query limit reached). " +
            "Narrow the time range to see more.";
        } else {
          this.status =
            "Loaded " + this.frames.length +
            " historical frames.";
        }

        this.$nextTick(() => this.drawFrame());
      },

      // Original thermal image rendering
      drawFrame() {
        const data = this.currentFrame;

        if (!data) {
          const canvas = this.$refs.heatmap;
          if (canvas) {
            const ctx = canvas.getContext("2d");
            if (ctx) ctx.clearRect(0, 0, 640, 480);
          }
          this.frame = "-";
          this.min = "-";
          this.max = "-";
          this.avg = "-";
          this.renderTime = "-";
          return;
        }

        const pixels = data.pixels;

        if (!Array.isArray(pixels) || pixels.length !== 768) {
          this.status = "Invalid frame";
          return;
        }

        const start = performance.now();

        let minT = Infinity;
        let maxT = -Infinity;
        let sum = 0;

        for (let i = 0; i < 768; i++) {
          const t = pixels[i];

          if (!Number.isFinite(t)) {
            this.status = "Invalid temperature";
            return;
          }

          minT = Math.min(minT, t);
          maxT = Math.max(maxT, t);
          sum += t;
        }

        const source = this.$refs.source;
        const canvas = this.$refs.heatmap;

        if (!source || !canvas) return;

        const sctx = source.getContext("2d");
        const ctx = canvas.getContext("2d");

        if (!sctx || !ctx) return;

        const image = sctx.createImageData(32, 24);
        const output = image.data;

        // Original live-view color palette
        const colors = [
          [14, 42, 165],
          [95, 78, 224],
          [227, 53, 167],
          [255, 161, 44],
          [235, 35, 37]
        ];

        const range = Math.max(0.1, maxT - minT);

        for (let i = 0; i < 768; i++) {
          const t = pixels[i];

          const ratio = Math.max(
            0,
            Math.min(1, (t - minT) / range)
          );

          const position = ratio * 4;
          const index = Math.min(3, Math.floor(position));
          const f = position - index;

          const a = colors[index];
          const b = colors[index + 1];

          const p = i * 4;

          output[p] = Math.round(
            a[0] + f * (b[0] - a[0])
          );

          output[p + 1] = Math.round(
            a[1] + f * (b[1] - a[1])
          );

          output[p + 2] = Math.round(
            a[2] + f * (b[2] - a[2])
          );

          output[p + 3] = 255;
        }

        // Original 32 x 24 image
        sctx.putImageData(image, 0, 0);

        // Original smooth 640 x 480 rendering
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        ctx.drawImage(source, 0, 0, 640, 480);

        const now = performance.now();

        this.frame = data.frame_id;
        this.min = minT.toFixed(2);
        this.max = maxT.toFixed(2);
        this.avg = (sum / 768).toFixed(2);
        this.renderTime = (now - start).toFixed(2);
      },

      formatTime(value) {
        if (!value) return "--";

        const date = new Date(value);
        if (!Number.isFinite(date.getTime())) return "--";

        return new Intl.DateTimeFormat("zh-CN", {
          timeZone: "Asia/Hong_Kong",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          fractionalSecondDigits: 3,
          hourCycle: "h23"
        }).format(date);
      },

      seek(event) {
        this.stopPlayback();
        this.index = Number(event.target.value);
        this.drawFrame();
      },

      previous() {
        this.stopPlayback();
        this.index = Math.max(0, this.index - 1);
        this.drawFrame();
      },

      next() {
        this.stopPlayback();
        this.index = Math.min(
          this.frames.length - 1,
          this.index + 1
        );
        this.drawFrame();
      },

      togglePlay() {
        if (this.playing) {
          this.stopPlayback();
          return;
        }

        if (!this.frames.length) return;

        if (this.index >= this.frames.length - 1) {
          this.index = 0;
          this.drawFrame();
        }

        this.playing = true;
        this.scheduleNext();
      },

      scheduleNext() {
        if (!this.playing) return;

        if (this.index >= this.frames.length - 1) {
          this.stopPlayback();
          return;
        }

        const current = this.frames[this.index];
        const next = this.frames[this.index + 1];

        const t1 = new Date(current.received_at).getTime();
        const t2 = new Date(next.received_at).getTime();

        let delay = t2 - t1;

        if (!Number.isFinite(delay) || delay < 0) {
          delay = 250;
        }

        delay = Math.max(10, delay / this.speed);

        this.timer = setTimeout(() => {
          if (!this.playing) return;

          this.index++;
          this.drawFrame();
          this.scheduleNext();
        }, delay);
      },

      changeSpeed() {
        if (!this.playing) return;
        this.stopPlayback();
        this.playing = true;
        this.scheduleNext();
      },

      stopPlayback() {
        if (this.timer !== null) {
          clearTimeout(this.timer);
          this.timer = null;
        }
        this.playing = false;
      }
    }
  };
  </script>

  <style>
  .hist-root {
    padding: 16px;
    box-sizing: border-box;
  }

  .hist-root h3 {
    margin: 0 0 18px;
  }

  .hist-filters {
    max-width: 800px;
    padding: 18px;
    margin-bottom: 18px;
    background: rgba(128,128,128,0.09);
    border-radius: 10px;
  }

  .hist-filter-title {
    font-size: 15px;
    font-weight: 600;
    margin-bottom: 15px;
  }

  .hist-filter-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 12px;
  }

  .hist-filter-grid label {
    display: flex;
    flex-direction: column;
    gap: 7px;
    font-size: 12px;
  }

  .hist-filter-grid input {
    padding: 10px;
    border: 1px solid #9ca3af;
    border-radius: 7px;
    background: white;
    color: #172033;
    width: 100%;
    box-sizing: border-box;
    color-scheme: light;
  }

  .hist-filter-actions {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    margin-top: 15px;
  }

  .hist-root button {
    background: #344563;
    color: white;
    border: none;
    padding: 10px 15px;
    border-radius: 7px;
    cursor: pointer;
  }

  .hist-root button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .hist-root .hist-search {
    background: #5f4ee0;
    font-weight: 600;
  }

  .hist-error {
    margin-top: 12px;
    color: #e05252;
    font-size: 13px;
  }

  .hist-hint {
    margin-top: 12px;
    font-size: 11px;
    opacity: 0.6;
  }

  .hist-time {
    margin-bottom: 12px;
    font-size: 14px;
  }

  .hist-heatmap {
    display: block;
    width: 100%;
    max-width: 800px;
    height: auto;
    border-radius: 6px;
  }

  .hist-color-container {
    max-width: 800px;
    margin-top: 12px;
  }

  .hist-colorbar {
    height: 14px;
    border-radius: 4px;
    background: linear-gradient(
      to right,
      #0e2aa5,
      #5f4ee0,
      #e335a7,
      #ffa12c,
      #eb2325
    );
  }

  .hist-color-labels {
    display: flex;
    justify-content: space-between;
    margin-top: 6px;
    gap: 8px;
    font-size: 12px;
  }

  .hist-player {
    max-width: 800px;
    margin-top: 22px;
    padding: 16px;
    border-radius: 8px;
    background: rgba(128,128,128,0.08);
  }

  .hist-range {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 11px;
    opacity: 0.7;
    margin-bottom: 8px;
    font-variant-numeric: tabular-nums;
  }

  .hist-slider {
    width: 100%;
    accent-color: #5f4ee0;
    cursor: pointer;
  }

  .hist-player-row {
    display: flex;
    justify-content: center;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    margin-top: 16px;
  }

  .hist-player-row .hist-play {
    background: #5f4ee0;
    min-width: 100px;
    font-weight: 600;
  }

  .hist-player-row select {
    padding: 8px;
    border-radius: 6px;
    background: #344563;
    color: white;
    border: 1px solid #64748b;
  }

  .hist-stats {
    margin-top: 16px;
  }

  .hist-stats p {
    margin: 6px 0;
  }
  </style>
