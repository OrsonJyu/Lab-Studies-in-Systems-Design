<template>
  <main class="habitat">
    <header class="habitat-heading">
      <h1>Habitat</h1>
      <p :class="['feedback', messageTone]" role="status">{{ message }}</p>
      <div class="habitat-links">
        <span :class="['badge', online ? 'ok' : 'neutral']"><i></i>{{ online ? 'Connected' : 'Offline' }}</span>
        <button class="small" @click="openRanges()">Edit ranges</button>
        <a href="/dashboard/habitat-history">History data</a>
        <a href="/#flow/17cd93861a9bb2a6" target="_blank" rel="noopener">Flow editor ↗</a>
      </div>
    </header>

    <div ref="layout" class="layout" :style="fitHeight ? { height: fitHeight + 'px' } : null">
      <div class="column">
        <section class="card camera">
          <header><h2>Thermal camera</h2><span :class="['badge', thermalLive ? 'ok' : 'neutral']"><i></i>{{ thermalLive ? 'Live' : 'Waiting' }}</span></header>
          <div class="thermal-frame">
            <canvas v-show="thermalLive" ref="thermal" width="32" height="24" role="img" aria-label="Live thermal image"></canvas>
            <span v-if="!thermalLive">Waiting for the thermal camera</span>
          </div>
          <div class="spectrum" :class="{ muted: !thermalLive }"></div>
          <div class="thermal-range hint">
            <span>{{ thermalLive ? num(th.min, 1) + ' °C' : '—' }}</span>
            <span>Frame range</span>
            <span>{{ thermalLive ? num(th.max, 1) + ' °C' : '—' }}</span>
          </div>
          <div class="thermal-meta hint">
            <span>Temperature difference <strong>{{ Number.isFinite(thermalDifference) ? num(thermalDifference, 1) + ' °C' : '—' }}</strong></span>
            <span>Last frame <time v-if="lastThermalFrame" :datetime="lastThermalFrame.iso">{{ lastThermalFrame.clock }}</time><strong v-else>—</strong></span>
          </div>
        </section>
        <div class="metrics">
          <section v-for="metric in metrics" :key="metric.key" class="card metric">
            <header><h2>{{ metric.label }}</h2><span :class="['badge', metricBadge(metric).tone]">{{ metricBadge(metric).text }}</span></header>
            <div class="value">{{ num(d[metric.key], metric.decimals) }} <small>{{ metric.unit }}</small></div>
            <div class="hint">{{ rangeText(metric.range, metric.unit) }}</div>
          </section>
        </div>
      </div>

      <div class="column">
        <section class="card history">
          <header><h2>Weight history</h2><div class="segments" aria-label="Weight history period"><button v-for="period in periods" :key="period.days" :class="{ selected: days === period.days }" :aria-pressed="days === period.days" @click="days = period.days">{{ period.label }}</button></div></header>
          <div class="history-grid">
            <div ref="weightChart" class="chart">
              <svg v-if="plot" v-bind="{ viewBox: '0 0 ' + plot.width + ' ' + plot.height }" :height="plot.height" role="img" aria-label="Recorded weight trend">
                <g v-for="tick in plot.ticks" :key="tick.y"><line :x1="plot.left" :y1="tick.y" :x2="plot.right" :y2="tick.y"/><text :x="plot.left - 8" :y="tick.y + 4" text-anchor="end">{{ tick.label }} g</text></g>
                <polygon :points="plot.area" fill="#007aff16"/>
                <polyline :points="plot.line" fill="none" stroke="#087dff" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
                <circle v-for="(point, index) in plot.markers" :key="index" :cx="point.x" :cy="point.y" :r="point.out ? 4 : 3.2" :fill="point.out ? '#c2570c' : '#087dff'"/>
                <text v-for="date in plot.dates" :key="date.x" :x="date.x" :y="plot.height - 11" :text-anchor="date.anchor">{{ date.label }}</text>
              </svg>
              <div v-else class="empty">No weigh-ins in the last {{ days }} days.</div>
            </div>
            <div class="weigh-ins">
              <header><h3>Weigh-ins</h3><span class="hint">{{ rows.length }} {{ rows.length === 1 ? 'record' : 'records' }}</span></header>
              <div v-if="rows.length" class="records" tabindex="0" aria-label="Scrollable weigh-in records">
                <div v-for="recorded in rows" :key="recorded.id || recorded.t" class="row">
                  <template v-if="removing === recorded.id">
                    <span class="confirm">Delete {{ num(recorded.w, 1) }} g from {{ recordDate(recorded.t) }}?</span>
                    <button class="small danger" :disabled="removeBusy" @click="remove(recorded)">Delete</button><button class="small cancel" @click="removing = null">Cancel</button>
                  </template>
                  <template v-else>
                    <time :datetime="new Date(recorded.t).toISOString()">{{ recordDate(recorded.t) }}</time><span v-if="weightTag(recorded.w)" class="badge warn">{{ weightTag(recorded.w) }}</span><strong>{{ num(recorded.w, 1) }} g</strong>
                    <button v-if="recorded.id" class="icon" :aria-label="'Delete weigh-in ' + num(recorded.w, 1) + ' g, ' + recordDate(recorded.t)" title="Delete" @click="askRemove(recorded)">×</button>
                  </template>
                </div>
              </div>
              <p v-else-if="!weightsError" class="hint">Use Record weight to save a reading.</p>
              <p v-if="weightsError" class="invalid" role="alert">Could not load weigh-ins: {{ weightsError }} <button @click="loadWeights">Retry</button></p>
              <p class="hint storage">Saved on the lab server.</p>
            </div>
          </div>
        </section>
        <section class="card controls scale">
          <header><h3>Scale</h3><div v-if="weightRangeSet" class="range-edit"><span class="hint">{{ rangeText('weight_g', 'g') }}</span><button class="small" aria-label="Edit healthy weight range" @click="openRanges('weight_g')">Edit</button></div><button v-else class="small tinted" @click="openRanges('weight_g')">Set healthy weight range</button></header>
          <div class="scale-grid">
            <div class="live">
              <div><div class="hint">Live weight</div><div class="value">{{ num(d.weight_g, 1) }} <small>g</small></div></div>
              <button class="tinted" :disabled="!online || recording || !Number.isFinite(d.weight_g)" @click="record">Record weight</button>
            </div>
            <div class="calibrate">
              <label>Reference weight (g)<input v-model="mass" type="number" min="0.01" step="any"></label>
              <div class="buttons"><button :disabled="!online || pending" @click="run('ZeroScale')">Zero scale</button><button :class="{ primary: Number.isFinite(Number(mass)) && Number(mass) > 0 }" :disabled="!online || pending || !Number.isFinite(Number(mass)) || !(Number(mass) > 0)" @click="run('CalibrateScale')">Calibrate</button></div>
              <p class="hint">Zero the empty platform before calibration.</p>
            </div>
          </div>
        </section>
      </div>

      <div class="column">
        <section class="card metric heating">
          <header><h2>Heating</h2><span :class="['badge', !heaterKnown ? 'neutral' : d.pad_on ? 'ok' : 'off']"><i></i>{{ !heaterKnown ? 'Unknown' : d.pad_on ? 'Heating' : 'Off' }}</span></header>
          <div class="heating-values">
            <div><div class="value">{{ num(d.pad_temperature_c, 1) }} <small>°C</small></div><div class="hint">Current pad</div></div>
            <div><div class="value">{{ duration(warmup.seconds) }}</div><div class="hint">{{ Number.isFinite(warmup.target) ? 'Time to ' + num(warmup.target, 1).replace(/\.0$/, '') + ' °C' : 'Warm-up time' }}</div></div>
          </div>
          <div class="cycle"><span class="hint">Initial warm-up, from switch-on</span><span :class="['badge', warmup.status === 'complete' ? 'ok' : 'neutral']">{{ warmup.status === 'complete' ? 'Reached target' : warmup.status === 'heating' && online ? 'Timing' : 'Waiting' }}</span></div>
        </section>
        <section class="card controls heater">
          <header>
            <h3>Heater</h3>
            <div class="switch-wrap"><span class="hint">{{ switchOn ? 'On' : 'Off' }}</span><button class="switch" role="switch" :aria-checked="switchOn ? 'true' : 'false'" aria-label="Heater" :disabled="!online || posting" @click="toggleHeater"><i></i></button></div>
          </header>
          <div class="readings">
            <div><span class="hint">Pad</span> <strong>{{ num(d.pad_temperature_c, 1) }} °C</strong></div>
            <div><span class="hint">Air</span> <strong>{{ num(d.sht_temperature_c, 1) }} °C</strong></div>
            <span :class="['badge', !heaterKnown ? 'neutral' : d.pad_on ? 'ok' : 'off']"><i></i>{{ !heaterKnown ? 'Unknown' : d.pad_on ? 'Heating' : 'Off' }}</span>
          </div>
          <template v-if="switchOn">
            <div class="segments" role="group" aria-label="Heater mode"><button v-for="option in heaterModes" :key="option.mode" :class="{ selected: mode === option.mode }" :aria-pressed="mode === option.mode" :disabled="!online" @click="mode = option.mode">{{ option.label }}</button></div>
            <div v-if="mode === 'maintain'" class="fields">
              <label>Start below (°C)<input v-model="low" type="number" min="20" max="34.5" step="0.5" :disabled="!online"></label>
              <label>Stop at (°C)<input v-model="high" type="number" min="20.5" max="35" step="0.5" :disabled="!online"></label>
            </div>
            <label v-else>Target (°C) · switches itself off when reached<input v-model="target" type="number" min="20" max="35" step="0.5" :disabled="!online"></label>
          </template>
          <p v-else class="hint">The pad is not heated while the heater is off.</p>
          <div class="buttons"><button :disabled="!online || pending" @click="run('GetConfig')">Read settings</button><button v-if="switchOn" class="primary" :disabled="!online || posting || !!heaterInvalid" @click="applyHeater">Apply</button></div>
          <p :class="heaterStatus.tone" role="status">{{ heaterStatus.text }}</p>
        </section>
      </div>
    </div>

    <dialog ref="ranges" aria-labelledby="habitat-ranges-title">
      <form novalidate @submit.prevent="saveRanges">
        <h2 id="habitat-ranges-title">Healthy ranges</h2>
        <fieldset v-for="field in rangeFields" :key="field.key">
          <legend>{{ field.label }}</legend>
          <label>Min<input v-model="draft[field.key].min" :data-range="field.key" type="number" min="0" :max="field.limit" step="any"></label>
          <label>Max<input v-model="draft[field.key].max" type="number" min="0" :max="field.limit" step="any"></label>
          <p v-if="draftProblems[field.key]" class="invalid" aria-live="polite">{{ draftProblems[field.key] }}</p>
        </fieldset>
        <p class="hint">Temperature and humidity start from common leopard-gecko care guidance, not veterinary advice. Weight has no default. Leave both boxes empty to switch a range off.</p>
        <p v-if="rangeError" class="invalid" role="alert">Not saved: {{ rangeError }}</p>
        <div class="buttons"><button type="button" @click="$refs.ranges.close()">Cancel</button><button class="primary" :disabled="saving || Object.keys(draftProblems).length > 0">Save</button></div>
      </form>
    </dialog>
  </main>
</template>

<script>
export default {
  data() {
    return {
      history: [], periods: [{days: 7, label: 'Week'}, {days: 30, label: 'Month'}, {days: 90, label: 'Quarter'}],
      days: 30, dayMs: 86400000, historyKey: 'habitat-h4-weighins',
      chartWidth: 700, chartHeight: 306, chartObserver: null, fitHeight: 0,
      thermalColors: [[14,42,165], [95,78,224], [227,53,167], [255,161,44], [235,35,37]],
      now: Date.now(), timer: null, mass: '', pending: 0, sentAt: 0, message: '', messageTone: '',
      ranges: {}, rangesRetryAt: 0, draft: {air_c: {}, humidity_pct: {}, weight_g: {}}, rangeError: '', saving: false,
      rangeFields: [
        {key: 'air_c', label: 'Air temperature (°C)', limit: 50},
        {key: 'humidity_pct', label: 'Humidity (%)', limit: 100},
        {key: 'weight_g', label: 'Weight (g)', limit: 10000}
      ],
      weightsError: '', weightsRequest: 0, recording: false, removing: null, removeBusy: false,
      heater: null, heaterKey: '', heaterPollAt: 0, heaterError: '', posting: false,
      switchOn: false, mode: 'maintain', low: 29, high: 30, target: 30, lastTarget: null,
      heaterModes: [{mode: 'maintain', label: 'Keep at'}, {mode: 'until', label: 'Heat to'}],
      metrics: [
        {key: 'sht_temperature_c', range: 'air_c', label: 'Temperature', unit: '°C', decimals: 2},
        {key: 'humidity_pct', range: 'humidity_pct', label: 'Humidity', unit: '%', decimals: 1}
      ]
    };
  },
  computed: {
    d() { return this.msg?.payload?.data || {}; },
    c() { return this.msg?.payload?.config || {}; },
    th() { return this.msg?.payload?.thermal || {}; },
    thermalTimestamp() { return this.th.at; },
    thermalDifference() {
      return this.thermalLive && Number.isFinite(this.th.min) && Number.isFinite(this.th.max)
        ? this.th.max - this.th.min : null;
    },
    lastThermalFrame() {
      if (!Number.isFinite(this.thermalTimestamp) || this.thermalTimestamp <= 0) return null;
      const received = new Date(this.thermalTimestamp);
      return {
        iso: received.toISOString(),
        clock: received.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit', second: '2-digit'})
      };
    },
    warmup() { return this.msg?.payload?.warmup || {}; },
    thermalLive() { return this.th.at > 0 && this.now - this.th.at < 5000; },
    online() { const last = this.msg?.payload?.lastSeen; return last > 0 && this.now - last < 5000; },
    heaterKnown() { return this.online && typeof this.d.pad_on === 'boolean'; },
    heaterInvalid() {
      const value = input => input === '' || input === null ? NaN : Number(input);
      if (this.mode === 'until') {
        const target = value(this.target);
        return !Number.isFinite(target) ? 'Enter a target temperature.' : target < 20 || target > 35 ? 'Use 20–35 °C.' : '';
      }
      const low = value(this.low), high = value(this.high);
      if (!Number.isFinite(low) || !Number.isFinite(high)) return 'Enter both temperatures.';
      if (low < 20 || high > 35) return 'Use 20–35 °C.';
      return high - low < 0.5 ? 'Stop at must be at least 0.5 °C above Start below.' : '';
    },
    heaterStatus() {
      const h = this.heater;
      if (this.posting) return {text: 'Sending…', tone: 'hint'};
      if (this.switchOn && this.heaterInvalid) return {text: this.heaterInvalid, tone: 'invalid'};
      if (this.heaterError) return {text: this.heaterError, tone: 'invalid'};
      if (!h) return {text: 'Waiting for heater status', tone: 'hint'};
      if (this.switchOn && h.mode === 'off') return {text: 'Heater is still off. Press Apply to start.', tone: 'hint'};
      const range = h.device?.heater_configured ? ' · ' + this.num(h.device.heater_min_c, 1) + '–' + this.num(h.device.heater_max_c, 1) + ' °C' : '';
      const reached = h.target_c ?? this.lastTarget;
      switch (h.status) {
        case 'sending': return {text: 'Sending…', tone: 'hint'};
        case 'confirmed': return {text: 'Confirmed by device' + (h.mode === 'off' ? ' · heater off' : range), tone: 'confirmed'};
        case 'rejected': return {text: 'Rejected: ' + (h.message || 'no reason given'), tone: 'invalid'};
        case 'no_reply': return {text: 'No reply from device', tone: 'invalid'};
        case 'reached': return {text: (Number.isFinite(reached) ? 'Reached ' + this.num(reached, 1) + ' °C' : 'Target reached') + ' · heater off', tone: 'confirmed'};
      }
      return {text: h.mode === 'maintain' ? 'Keep at ' + this.num(h.low_c, 1) + '–' + this.num(h.high_c, 1) + ' °C' : h.mode === 'until' ? 'Heat to ' + this.num(h.target_c, 1) + ' °C' : 'Heater off', tone: 'hint'};
    },
    weightRangeSet() { return this.rangeStatus('weight_g', 0) !== ''; },
    draftProblems() {
      // Same rules as PUT /hiding-api/settings: both empty, or two numbers inside the limits with min below max.
      const problems = {};
      this.rangeFields.forEach(({key, limit}) => {
        const {min, max} = this.draftRange(key);
        if (min === null && max === null) return;
        if (!Number.isFinite(min) || !Number.isFinite(max)) problems[key] = 'Enter both, or leave both empty.';
        else if (min < 0 || max > limit) problems[key] = 'Use 0–' + limit + '.';
        else if (min >= max) problems[key] = 'Min must be below Max.';
      });
      return problems;
    },
    rows() { return this.history.filter(row => row.t >= this.now - this.days * this.dayMs); },
    plot() {
      if (!this.rows.length) return null;
      const ordered = this.rows.slice().reverse();
      const min = Math.min(...ordered.map(row => row.w)) - 0.5;
      const max = Math.max(...ordered.map(row => row.w)) + 0.5;
      const periodMs = this.days * this.dayMs;
      const begin = this.now - periodMs;
      const width = this.chartWidth;
      const decimals = Math.max(Math.abs(min), Math.abs(max)) < 1000 ? 1 : 0;
      const left = Math.max(this.num(min, decimals).length, this.num(max, decimals).length) * 8 + 24;
      const right = width - 8;
      const height = this.chartHeight;
      const bottom = height - 37;
      const verticalRange = height - 56;
      const dateIntervals = width >= 520 ? 4 : width >= 260 ? 2 : 1;
      const y = value => bottom - (value - min) / (max - min) * verticalRange;
      const x = time => left + Math.min(1, (time - begin) / periodMs) * (right - left);
      const line = ordered.map(({t, w}) => x(t) + ',' + y(w)).join(' ');
      return {
        width, height, left, right, line,
        area: x(ordered[0].t) + ',' + bottom + ' ' + line + ' ' + x(ordered.at(-1).t) + ',' + bottom,
        ticks: [0, 1, 2, 3].map(i => ({ y: bottom - i * verticalRange / 3, label: this.num(min + i * (max - min) / 3, decimals) })),
        dates: Array.from({length: dateIntervals + 1}, (_, i) => {
          const t = begin + i * periodMs / dateIntervals;
          return { x: x(t), anchor: i === 0 ? 'start' : i === dateIntervals ? 'end' : 'middle',
            label: new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}) };
        }),
        // Past 40 points only the out-of-range ones keep a dot.
        markers: ordered.map(({t, w}) => ({ x: x(t), y: y(w), out: !!this.weightTag(w) })).filter(point => point.out || ordered.length <= 40)
      };
    }
  },
  watch: {
    days() { this.loadWeights(); },
    thermalTimestamp() { this.$nextTick(this.drawThermal); },
    msg: {
      immediate: true,
      handler(value) {
        const packet = value?.payload;
        if (!packet) return;
        this.setHeater(packet.heater);
        const reply = packet.reply;
        if (!this.pending || reply?.sn !== this.pending) return;
        this.pending = 0;
        this.say(reply.s ? 'Device confirmed: ' + reply.r : 'Device rejected: ' + reply.r + ' ' + (reply.message || reply.msg || reply.error || ''));
      }
    }
  },
  methods: {
    drawThermal() {
      const frame = this.th;
      const canvas = this.$refs.thermal;
      if (!canvas || !Array.isArray(frame.pixels) || frame.pixels.length !== 768) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const image = ctx.createImageData(32, 24);
      const span = Math.max(0.1, frame.max - frame.min);
      frame.pixels.forEach((value, i) => {
        const position = Math.max(0, Math.min(1, (value - frame.min) / span)) * 4;
        const stop = Math.min(3, Math.floor(position));
        const fraction = position - stop;
        const low = this.thermalColors[stop];
        const high = this.thermalColors[stop + 1];
        image.data.set(low.map((channel, index) => channel + fraction * (high[index] - channel)).concat(255), i * 4);
      });
      ctx.putImageData(image, 0, 0);
    },
    say(text, tone = '') {
      this.message = text;
      this.messageTone = tone;
    },
    fit() {
      // On a laptop the page fills the window exactly. The Dashboard's bar and paddings differ per install, so measure them.
      const layout = this.$refs.layout;
      if (!layout || !matchMedia('(min-width:1024px) and (min-height:700px)').matches) { this.fitHeight = 0; return; }
      let below = 0;
      for (let node = layout; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        below += parseFloat(style.marginBottom) + (node === layout ? 0 : parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth));
      }
      // Capped so the cards do not stretch into blank space on a large monitor.
      this.fitHeight = Math.max(420, Math.min(780, Math.floor(window.innerHeight - layout.getBoundingClientRect().top - window.scrollY - below)));
    },
    rangeStatus(key, value) {
      const range = this.ranges[key];
      if (!Number.isFinite(value) || !Number.isFinite(range?.min) || !Number.isFinite(range?.max)) return '';
      return value < range.min ? 'low' : value > range.max ? 'high' : 'ok';
    },
    rangeText(key, unit) {
      const range = this.ranges[key];
      return Number.isFinite(range?.min) && Number.isFinite(range?.max) ? 'Healthy ' + range.min + '–' + range.max + ' ' + unit : 'No healthy range set';
    },
    metricBadge(metric) {
      if (!this.online) return {text: 'Offline', tone: 'neutral'};
      if (!Number.isFinite(this.d[metric.key])) return {text: 'No reading', tone: 'neutral'};
      return {ok: {text: 'In range', tone: 'ok'}, high: {text: 'Too high', tone: 'warn'}, low: {text: 'Too low', tone: 'warn'}}[this.rangeStatus(metric.range, this.d[metric.key])] || {text: 'No range', tone: 'neutral'};
    },
    weightTag(weight) { return {high: 'Overweight', low: 'Underweight'}[this.rangeStatus('weight_g', weight)] || ''; },
    draftRange(key) {
      const value = input => input === '' || input === null || input === undefined ? null : Number(input);
      return {min: value(this.draft[key].min), max: value(this.draft[key].max)};
    },
    async loadRanges() {
      this.rangesRetryAt = Date.now() + 10000;
      try {
        this.ranges = await this.api('/hiding-api/settings') || {};
        this.rangesRetryAt = Infinity;
      } catch {}
    },
    openRanges(focus) {
      this.rangeFields.forEach(({key}) => { this.draft[key] = {min: this.ranges[key]?.min ?? '', max: this.ranges[key]?.max ?? ''}; });
      this.rangeError = '';
      this.$refs.ranges.showModal();
      if (focus) this.$refs.ranges.querySelector('[data-range="' + focus + '"]')?.focus();
    },
    async saveRanges() {
      if (this.saving || Object.keys(this.draftProblems).length) return;
      this.saving = true;
      this.rangeError = '';
      try {
        this.ranges = await this.api('/hiding-api/settings', Object.fromEntries(this.rangeFields.map(({key}) => [key, this.draftRange(key)])), 'PUT');
        this.$refs.ranges.close();
        this.say('Healthy ranges saved.');
      } catch (error) {
        this.rangeError = error.message;
      } finally {
        this.saving = false;
      }
    },
    async api(path, body, method = 'POST') {
      let response;
      try {
        response = await fetch(path, body ? {method, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)} : method === 'DELETE' ? {method} : undefined);
      } catch {
        throw new Error('Cannot reach the server');
      }
      const data = await response.json().catch(() => null);
      if (!response.ok) throw Object.assign(new Error(data?.error || 'Request failed (' + response.status + ')'), {status: response.status});
      return data;
    },
    setHeater(heater) {
      if (!heater || typeof heater !== 'object') return;
      this.heater = heater;
      // Only a real change on the server moves the form; the per-second push must not undo what the user is editing.
      const key = [heater.mode, heater.since, heater.low_c, heater.high_c, heater.target_c].join('|');
      if (key === this.heaterKey) return;
      this.heaterKey = key;
      this.switchOn = heater.mode !== 'off';
      if (heater.mode === 'maintain') {
        this.mode = 'maintain';
        this.low = heater.low_c;
        this.high = heater.high_c;
      }
      if (heater.mode === 'until') {
        this.mode = 'until';
        this.target = this.lastTarget = heater.target_c;
      }
    },
    async loadHeater() {
      this.heaterPollAt = Date.now() + 10000;
      try {
        this.setHeater(await this.api('/hiding-api/heater'));
        this.heaterPollAt = Date.now() + 2000;
      } catch {}
    },
    async postHeater(body) {
      this.posting = true;
      this.heaterError = '';
      try {
        this.setHeater(await this.api('/hiding-api/heater', body));
        return true;
      } catch (error) {
        this.heaterError = error.status === 503 ? 'Device offline' : error.message;
        return false;
      } finally {
        this.posting = false;
      }
    },
    async toggleHeater() {
      this.heaterError = '';
      if (!this.switchOn) { this.switchOn = true; return; }
      this.switchOn = false;
      if (!await this.postHeater({mode: 'off'})) this.switchOn = !!this.heater && this.heater.mode !== 'off';
    },
    applyHeater() {
      if (this.heaterInvalid) return;
      this.postHeater(this.mode === 'until'
        ? {mode: 'until', target_c: Number(this.target)}
        : {mode: 'maintain', low_c: Number(this.low), high_c: Number(this.high)});
    },
    async loadWeights() {
      const request = ++this.weightsRequest;
      const end = Date.now(), begin = end - this.days * this.dayMs, span = 30 * this.dayMs;
      // The API allows at most 31 days per request, so a quarter is three requests.
      const windows = [];
      for (let to = end; to > begin; to -= span) windows.push([Math.max(to - span, begin), to]);
      try {
        const pages = await Promise.all(windows.map(([from, to]) => this.api('/hiding-api/history/weights?from=' + encodeURIComponent(new Date(from).toISOString()) + '&to=' + encodeURIComponent(new Date(to).toISOString()))));
        if (request !== this.weightsRequest) return;
        const seen = new Set();
        this.history = pages.flatMap(page => page?.rows || [])
          .filter(row => !seen.has(row.id ?? row.t) && seen.add(row.id ?? row.t))
          .map(row => ({ t: Date.parse(row.t), w: row.weight_g, id: row.id }))
          .filter(row => Number.isFinite(row.t) && Number.isFinite(row.w))
          .sort((a, b) => b.t - a.t);
        this.weightsError = '';
      } catch (error) {
        if (request === this.weightsRequest) this.weightsError = error.message;
      }
    },
    askRemove(recorded) {
      this.removing = recorded.id;
      // Cancel takes the focus, so Enter cannot delete by accident.
      this.$nextTick(() => this.$el.querySelector('.records .cancel')?.focus());
    },
    async remove(recorded) {
      this.removeBusy = true;
      try {
        await this.api('/hiding-api/weights/' + encodeURIComponent(recorded.id), null, 'DELETE');
        this.say('Deleted the weigh-in of ' + this.num(recorded.w, 1) + ' g from ' + this.recordDate(recorded.t) + '.');
      } catch (error) {
        this.say('Weigh-in not deleted: ' + error.message, 'warn');
      }
      this.removing = null;
      this.removeBusy = false;
      await this.loadWeights();
    },
    async importWeighIns() {
      // One-time copy of the weigh-ins this browser used to keep; the old data stays in place.
      let rows = [];
      try {
        if (localStorage.getItem(this.historyKey + '-imported')) return;
        rows = JSON.parse(localStorage.getItem(this.historyKey) || '[]').filter(row => Number.isFinite(row?.t) && Number.isFinite(row?.w));
      } catch {}
      if (!rows.length) return;
      try {
        await this.api('/hiding-api/weights', {rows});
      } catch (error) {
        this.say('Weigh-ins saved in this browser were not copied to the server: ' + error.message);
        return;
      }
      try { localStorage.setItem(this.historyKey + '-imported', '1'); } catch {}
    },
    async record() {
      if (!this.online || this.recording || !Number.isFinite(this.d.weight_g)) return;
      this.recording = true;
      try {
        const weight = this.d.weight_g;
        await this.api('/hiding-api/weights', {weight_g: weight});
        const reminder = {high: 'Above the healthy range — avoid overfeeding.', low: 'Below the healthy range — check feeding and health.'}[this.rangeStatus('weight_g', weight)];
        this.say('Weight saved.' + (reminder ? ' ' + reminder : ''), reminder ? 'warn' : '');
        await this.loadWeights();
      } catch (error) {
        this.say('Weight not saved: ' + error.message);
      } finally {
        this.recording = false;
      }
    },
    num(value, decimals) { return Number.isFinite(value) ? value.toFixed(decimals) : '—'; },
    duration(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) return '—';
      const n = Math.floor(seconds);
      return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
    },
    recordDate(timestamp) {
      return new Date(timestamp).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    },
    run(command) {
      const sn = Date.now() % 4000000000 || 1;
      const payload = { c: command, sn };
      if (command === 'CalibrateScale') payload.weight_g = Number(this.mass);
      this.pending = sn;
      this.sentAt = Date.now();
      this.say('Waiting for device confirmation…');
      this.send({ payload });
    }
  },
  mounted() {
    this.importWeighIns().then(this.loadWeights);
    this.loadHeater();
    this.loadRanges();
    this.fit();
    window.addEventListener('resize', this.fit);
    this.chartObserver = new ResizeObserver(([entry]) => {
      this.chartWidth = Math.max(180, Math.floor(entry.contentRect.width));
      this.chartHeight = Math.max(120, Math.floor(entry.contentRect.height));
    });
    this.chartObserver.observe(this.$refs.weightChart);
    this.drawThermal();
    this.timer = setInterval(() => {
      this.now = Date.now();
      this.fit();
      if (this.now >= this.rangesRetryAt) this.loadRanges();
      // Until the backend pushes state.heater, poll for it.
      if (!this.msg?.payload?.heater && this.now >= this.heaterPollAt) this.loadHeater();
      if (this.pending && this.now - this.sentAt > 10000) {
        this.pending = 0;
        this.say('No confirmation received. Check the device before retrying.');
      }
    }, 1000);
  },
  unmounted() {
    clearInterval(this.timer);
    window.removeEventListener('resize', this.fit);
    this.chartObserver?.disconnect();
  }
};
</script>

<style>
.habitat{--ink:#1c1c1e;--muted:#62636a;--blue:#0068db;--border:#e4e4eb;--line:#e9e9ee;--thermal-gradient:linear-gradient(90deg,#0e2aa5,#5f4ee0,#e335a7,#ffa12c,#eb2325);container-type:inline-size;padding:10px 14px 12px;background:#f2f2f7;color:var(--ink);font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums}
.habitat *, .habitat *::before, .habitat *::after{box-sizing:border-box}
.habitat h1,.habitat h2,.habitat h3,.habitat p{margin:0}
.habitat h1{font-size:26px;line-height:1.1;letter-spacing:-.04em;font-weight:670}
.habitat h2{font-size:17px;font-weight:660;letter-spacing:-.015em}
.habitat h3{font-size:14px;font-weight:650}
.habitat header,.habitat .row,.habitat .cycle,.habitat .thermal-range{display:flex;align-items:center;justify-content:space-between;gap:10px}
.habitat .habitat-heading{min-height:32px;margin-bottom:10px}
.habitat .habitat-links{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px 12px}
.habitat .feedback{flex:1;min-width:0;color:var(--muted);font-size:12px;text-align:right}
.habitat .feedback.warn{color:#8a4600;font-weight:650}
.habitat a{color:var(--blue)}
.habitat .hint{color:var(--muted);font-size:12px}
.habitat .layout{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.habitat .column{display:flex;flex-direction:column;gap:12px;min-width:0}
.habitat .metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.habitat .card{min-width:0;padding:15px;border:1px solid var(--border);border-radius:16px;background:#fff;box-shadow:0 2px 4px #19193107}
.habitat .camera,.habitat .controls{display:flex;flex-direction:column}
.habitat .history,.habitat .scale{container-type:inline-size}
.habitat .camera header,.habitat .history>header{margin-bottom:12px}
.habitat .thermal-frame{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:4/3;flex:none;overflow:hidden;border-radius:10px;background:#15132c;color:#eeeef2;text-align:center}
.habitat .thermal-frame canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.habitat .spectrum{height:4px;margin-top:10px;border-radius:5px;background:var(--thermal-gradient)}
.habitat .spectrum.muted{background:var(--line)}
.habitat .thermal-range{margin-top:4px}
.habitat .thermal-meta{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;margin-top:8px;padding-top:7px;border-top:1px solid var(--line)}
.habitat .thermal-meta strong,.habitat .thermal-meta time{margin-left:4px;color:var(--ink);font-weight:650;white-space:nowrap}
.habitat .metric{display:flex;flex-direction:column;gap:8px;padding-inline:clamp(10px,1.15vw,15px);container-type:inline-size}
.habitat .metric header{min-height:26px;gap:4px 6px;flex-wrap:wrap}
.habitat .metric h2{font-size:15px}
.habitat .metric:not(.heating) .badge{padding:3px 6px;font-size:11px}
.habitat .value{font-size:29px;line-height:1.12;font-weight:640;letter-spacing:-.045em;white-space:nowrap}
.habitat .metric .value{font-size:clamp(28px,16.5cqw,44px)}
.habitat .heating .value{font-size:clamp(28px,13cqw,40px)}
.habitat .value small{font-size:15px;color:var(--muted);font-weight:500;letter-spacing:0}
.habitat .heating-values,.habitat .fields,.habitat .buttons{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.habitat .heating-values .value+.hint{margin-top:4px}
.habitat .cycle{flex-wrap:wrap;margin-top:auto;padding-top:9px;border-top:1px solid var(--line)}
.habitat .badge{display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border-radius:6px;font-size:12px;font-weight:650;white-space:nowrap}
.habitat .badge i{width:6px;height:6px;border-radius:50%;background:currentColor}
.habitat .badge.ok{color:#216f40;background:#edf7ef}
.habitat .badge.off{color:#a13436;background:#fcebec}
.habitat .badge.warn{color:#8a4600;background:#fff1de}
.habitat .badge.neutral{color:#53545c;background:#efeff4}
.habitat .controls{gap:16px}
.habitat .controls h3{font-size:16px}
.habitat label{display:block;color:#414248;font-size:12px;min-width:0}
.habitat button,.habitat input{font:inherit}
.habitat input{display:block;width:100%;margin-top:6px;padding:6px 8px;border:1px solid #dedee7;border-radius:7px;background:#fff;color:var(--ink);font-size:16px}
.habitat input:disabled{opacity:.46;cursor:not-allowed}
.habitat button{padding:9px;white-space:nowrap;border:0;border-radius:8px;background:#efeff3;color:var(--ink);font-weight:600;cursor:pointer}
.habitat button:disabled{opacity:.46;cursor:not-allowed}
.habitat button:focus-visible,.habitat .records:focus-visible,.habitat input:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.habitat .small{padding:5px 11px;font-size:13px}
.habitat .tinted{background:#e8f2ff;color:var(--blue)}
.habitat .danger{background:#fcebec;color:#a13436}
.habitat .icon{flex:none;width:22px;height:26px;padding:0;border-radius:50%;background:transparent;color:var(--muted);font-size:17px;line-height:1}
.habitat .icon:hover{background:#fcebec;color:#a13436}
.habitat .range-edit{display:flex;align-items:center;gap:8px}
.habitat .primary{background:#006fe8;color:#fff}
.habitat .confirmed{color:#216f40;font-size:12px;font-weight:600}
.habitat .invalid{color:#a13436;font-size:12px;font-weight:600}
.habitat .invalid button{margin-left:6px;padding:3px 9px;font-size:12px}
.habitat .scale-grid{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:16px 20px}
.habitat .live,.habitat .calibrate{display:grid;align-content:space-between;gap:14px}
.habitat .live .value{font-size:32px}
.habitat .switch-wrap{display:flex;align-items:center;gap:8px}
.habitat .switch{position:relative;flex:none;width:46px;height:28px;padding:0;border-radius:999px;background:#c9c9d1;transition:background-color .15s}
.habitat .switch i{position:absolute;top:2px;left:2px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #19193144;transition:transform .28s cubic-bezier(.32,.72,0,1)}
.habitat .switch[aria-checked="true"]{background:#248a3d}
.habitat .switch[aria-checked="true"] i{transform:translateX(18px)}
.habitat .readings{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;padding:7px 10px;border-radius:9px;background:#f5f5f7}
.habitat .readings strong{font-size:16px;white-space:nowrap}
.habitat .readings .badge{padding:3px 7px;font-size:11px}
.habitat .readings .badge{margin-left:auto}
.habitat .segments{display:flex;padding:3px;background:#efeff4;border-radius:8px}
.habitat .segments button{padding:4px 8px;background:transparent;font-size:12px;color:var(--muted)}
.habitat .segments .selected{background:#fff;color:var(--ink);box-shadow:0 1px 3px #19193122}
.habitat .heater .segments{align-self:flex-start}
.habitat .heater .segments button{padding:6px 14px;font-size:13px}
.habitat .history-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(200px,40%);grid-template-rows:minmax(0,1fr);gap:16px}
.habitat .chart{min-width:0;height:306px;overflow:hidden}
.habitat .chart svg{display:block;width:100%}
.habitat .chart svg line{stroke:var(--line)}
.habitat .chart svg text{fill:var(--muted);font-size:13px}
.habitat .empty{display:grid;height:100%;place-items:center;border-radius:9px;background:#f5f5f7;color:var(--muted);text-align:center}
.habitat .weigh-ins{display:flex;flex-direction:column;min-width:0;padding-left:16px;border-left:1px solid var(--line)}
.habitat .weigh-ins header{margin-bottom:5px}
.habitat .records{flex:1 0 auto;max-height:258px;overflow-y:auto;scrollbar-gutter:stable;scrollbar-width:thin;scrollbar-color:#bdbdc8 #f0f0f4}
.habitat .records .row{flex-wrap:wrap;gap:2px 6px;min-height:38px;padding:4px 6px 4px 0;border-bottom:1px solid var(--line)}
.habitat .records time{margin-right:auto;font-size:13px}
.habitat .records .confirm{flex-basis:100%;font-size:13px;font-weight:600}
.habitat .records .small{flex:1;padding:4px 8px}
.habitat .records .badge{padding:2px 6px;font-size:11px}
.habitat .records strong{font-size:15px;white-space:nowrap}
.habitat .storage{margin-top:auto;padding-top:7px}
.habitat dialog{width:min(420px,calc(100vw - 32px));padding:18px;border:0;border-radius:16px;background:#fff;color:var(--ink);box-shadow:0 24px 60px #00000047}
.habitat dialog::backdrop{background:#0000004d}
.habitat dialog form{display:grid;gap:16px}
.habitat fieldset{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;min-width:0;margin:0;padding:0;border:0}
.habitat legend{margin-bottom:4px;padding:0;font-weight:650}
.habitat fieldset .invalid{grid-column:1/-1}
@media (prefers-reduced-motion:reduce){.habitat .switch,.habitat .switch i{transition:none}}
@container (max-width:660px){
  .habitat .habitat-heading{flex-wrap:wrap}
  .habitat .feedback{order:3;flex-basis:100%;text-align:left}
}
@container (max-width:460px){
  .habitat .history-grid{grid-template-columns:minmax(0,1fr);grid-template-rows:auto}
  .habitat .weigh-ins{border-left:0;border-top:1px solid var(--line);padding:10px 0 0}
  .habitat .scale-grid{grid-template-columns:minmax(0,1fr)}
  .habitat .live{grid-template-columns:1fr auto;align-items:end}
}
@container (min-width:700px){
  .habitat .layout{grid-template-columns:repeat(2,minmax(0,1fr))}
  .habitat .column:last-child{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
}
/* Laptop and larger: three columns that fill the window, so the page itself never scrolls. */
@media (min-width:1024px) and (min-height:700px){
  .habitat{padding:8px 12px}
  .habitat .layout{grid-template-columns:minmax(0,.9fr) minmax(0,1.25fr) minmax(300px,.8fr)}
  .habitat .column,.habitat .column:last-child{grid-column:auto;display:flex;min-height:0;overflow:auto;scrollbar-width:thin}
  .habitat .camera{flex:1 1 0;min-height:230px}
  .habitat .thermal-frame{aspect-ratio:auto;flex:1;min-height:80px}
  .habitat .history{display:flex;flex-direction:column;flex:1 1 0;min-height:230px}
  .habitat .history-grid{flex:1;min-height:0;grid-template-columns:minmax(0,1fr) minmax(150px,46%);grid-template-rows:minmax(0,1fr)}
  .habitat .weigh-ins{border-top:0;border-left:1px solid var(--line);padding:0 0 0 16px}
  .habitat .scale-grid{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr)}
  .habitat .live{grid-template-columns:none;align-items:stretch}
  .habitat .chart{height:auto}
  .habitat .weigh-ins{min-height:0}
  .habitat .records{flex:1 1 0;min-height:0;max-height:none}
  .habitat .heating{flex:1 0 auto}
  .habitat .metrics,.habitat .scale,.habitat .heater{flex:none}
}
</style>
