<template>
  <main class="habitat" :style="scaleStyle">
    <header class="habitat-heading">
      <h1>Hiding habitat</h1>
      <div class="views" role="tablist" aria-label="Hiding habitat views">
        <button v-for="tab in tabs" :id="'habitat-tab-' + tab.key" :key="tab.key" role="tab" :aria-selected="view === tab.key ? 'true' : 'false'" :aria-controls="'habitat-panel-' + tab.key" :tabindex="view === tab.key ? 0 : -1" :class="{ selected: view === tab.key }" @click="show(tab.key)" @keydown.left.prevent="otherTab" @keydown.right.prevent="otherTab">{{ tab.label }}</button>
      </div>
      <p v-show="view === 'dashboard'" :class="['feedback', messageTone]" role="status">{{ message }}</p>
      <div v-show="view === 'dashboard'" class="habitat-links">
        <span :class="['badge', online ? 'ok' : 'neutral']"><i></i>{{ online ? 'Connected' : 'Offline' }}</span>
        <button class="small" @click="openRanges()">Edit ranges</button>
        <a href="/#flow/17cd93861a9bb2a6" target="_blank" rel="noopener">Flow editor ↗</a>
      </div>
    </header>

    <div v-show="view === 'dashboard'" id="habitat-panel-dashboard" role="tabpanel" aria-labelledby="habitat-tab-dashboard">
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
            <span class="thermal-meta">Difference <strong>{{ Number.isFinite(thermalDifference) ? num(thermalDifference, 1) + ' °C' : '—' }}</strong> · frame <time v-if="lastThermalFrame" :datetime="lastThermalFrame.iso">{{ lastThermalFrame.clock }}</time><strong v-else>—</strong></span>
            <span>{{ thermalLive ? num(th.max, 1) + ' °C' : '—' }}</span>
          </div>
        </section>
        <div class="metrics">
          <section v-for="metric in metrics" :key="metric.key" class="card metric">
            <header><h2>{{ metric.label }}</h2><span :class="['badge', metricBadge(metric).tone]">{{ metricBadge(metric).text }}</span></header>
            <div class="value">{{ num(d[metric.key], metric.decimals) }} <small>{{ metric.unit }}</small></div>
            <div class="hint">{{ rangeText(metric.range, metric.unit) }}</div>
            <template v-if="climateStats[metric.range]">
              <svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" role="img" :aria-label="metric.label + ' over the last 24 hours, ' + climateStats[metric.range].text + ' ' + metric.unit">
                <rect v-if="climateStats[metric.range].band" x="0" width="100" :y="climateStats[metric.range].band.y" :height="climateStats[metric.range].band.height" fill="#2e9b5026"/>
                <polyline :points="climateStats[metric.range].line" fill="none" stroke="#087dff" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
              </svg>
              <dl class="stats">
                <dt>24 h</dt><dd>{{ climateStats[metric.range].text }} {{ metric.unit }}</dd>
                <dt>Average</dt><dd>{{ num(climateStats[metric.range].avg, 1) }} {{ metric.unit }}</dd>
                <template v-if="climateStats[metric.range].inRange !== null"><dt>In range</dt><dd>{{ climateStats[metric.range].inRange }} % of 24 h</dd></template>
              </dl>
            </template>
            <p v-else class="hint quiet">No readings in the last 24 h</p>
          </section>
        </div>
      </div>

      <div class="column">
        <section class="card history">
          <header><h2>Weight history</h2><div class="segments" aria-label="Weight history period"><button v-for="period in periods" :key="period.days" :class="{ selected: days === period.days }" :aria-pressed="days === period.days" @click="days = period.days">{{ period.label }}</button></div></header>
          <p v-if="weightStats" class="hint strip"><span>Latest <strong>{{ num(weightStats.latest.w, 1) }} g</strong></span><span v-if="weightStats.previous !== null"><strong>{{ signed(weightStats.previous) }} g</strong> vs previous</span><span v-if="weightStats.week !== null"><strong>{{ signed(weightStats.week) }} g</strong> vs 7 days ago</span><span><strong>{{ weightStats.month }}</strong> this month<template v-if="weightStats.outside !== null">, <strong>{{ weightStats.outside }}</strong> outside the healthy range</template></span></p>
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
          <header><h3>Scale</h3><div class="range-edit"><span v-if="weightRangeSet" class="hint">{{ rangeText('weight_g', 'g') }}</span><button ref="weightButton" :class="['small', { tinted: !weightRangeSet }]" :aria-label="weightRangeSet ? 'Edit healthy weight range' : null" popovertarget="habitat-weight-range">{{ weightRangeSet ? 'Edit' : 'Set healthy weight range' }}</button></div></header>
          <div class="scale-grid">
            <div class="live">
              <div><div class="hint">Live weight</div><div class="value">{{ num(d.weight_g, 1) }} <small>g</small></div></div>
              <div class="hint">Last recorded<br><template v-if="weightStats"><strong>{{ num(weightStats.latest.w, 1) }} g</strong> · {{ recordDate(weightStats.latest.t) }}</template><template v-else>Nothing in the last month</template></div>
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
            <div><div class="value">{{ duration(warmup.seconds) }}</div><div class="hint">{{ Number.isFinite(warmup.target) ? 'Time to ' + num(warmup.target, 1).replace(/\.0$/, '') + ' °C' : 'Warm-up time' }} · {{ warmup.status === 'complete' ? 'reached' : warmup.status === 'heating' && online ? 'timing' : 'waiting' }}</div></div>
          </div>
          <div v-if="climateStats.pad_c" class="spark-row">
            <svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" role="img" :aria-label="'Pad temperature over the last 24 hours, ' + climateStats.pad_c.text + ' °C'"><polyline :points="climateStats.pad_c.line" fill="none" stroke="#087dff" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>
            <span class="hint">Pad, 24 h<br><strong>{{ climateStats.pad_c.text }} °C</strong></span>
          </div>
          <p v-else class="hint quiet">No pad readings in the last 24 h</p>
          <dl class="stats">
            <dt>Today</dt><dd>{{ heatingToday.count ? heatingToday.count + (heatingToday.count === 1 ? ' cycle · ' : ' cycles · ') + span(heatingToday.seconds) + ' heating' : 'No heating cycle yet' }}</dd>
            <dt>Last cycle</dt><dd>{{ heatingToday.last ? clock(heatingToday.last.start) + ' · ' + span(heatingToday.last.duration_s) + ' · ' + num(heatingToday.last.start_pad_c, 1) + ' → ' + num(heatingToday.last.end_pad_c, 1) + ' °C' : '—' }}</dd>
            <dt>Mode</dt><dd>{{ heaterMode }}</dd>
          </dl>
        </section>
        <section class="card controls heater">
          <header>
            <h3>Heater</h3>
            <span class="hint readings">Pad <strong>{{ num(d.pad_temperature_c, 1) }} °C</strong> · Air <strong>{{ num(d.sht_temperature_c, 1) }} °C</strong></span>
            <div class="switch-wrap"><span class="hint">{{ switchOn ? 'On' : 'Off' }}</span><button class="switch" role="switch" :aria-checked="switchOn ? 'true' : 'false'" aria-label="Heater" :disabled="!online || posting" @click="toggleHeater"><i></i></button></div>
          </header>
          <template v-if="switchOn">
            <div class="segments" role="group" aria-label="Heater mode"><button v-for="option in heaterModes" :key="option.mode" :class="{ selected: mode === option.mode }" :aria-pressed="mode === option.mode" :disabled="!online" @click="mode = option.mode">{{ option.label }}</button></div>
            <div class="fields">
              <template v-if="mode === 'maintain'">
                <label>Start below (°C)<input v-model="low" type="number" min="20" max="34.5" step="0.5" :disabled="!online"></label>
                <label>Stop at (°C)<input v-model="high" type="number" min="20.5" max="35" step="0.5" :disabled="!online"></label>
              </template>
              <label v-else class="wide">Target (°C), then switches off<input v-model="target" type="number" min="20" max="35" step="0.5" :disabled="!online"></label>
              <button class="primary" :disabled="!online || posting || !!heaterInvalid" @click="applyHeater">Apply</button>
            </div>
          </template>
          <p v-else class="hint">The pad is not heated while the heater is off.</p>
          <div class="row"><p :class="heaterStatus.tone" role="status">{{ heaterStatus.text }}</p><button class="small" :disabled="!online || pending" @click="run('GetConfig')">Read settings</button></div>
        </section>
      </div>
    </div>

    </div>

    <div v-show="view === 'history'" id="habitat-panel-history" role="tabpanel" aria-labelledby="habitat-tab-history">
      <section ref="log" class="card log" :style="fitHeight ? { height: fitHeight + 'px' } : null">
        <div class="toolbar">
          <div class="segments" role="group" aria-label="Records"><button v-for="option in logViews" :key="option.table" :class="{ selected: logTable === option.table }" :aria-pressed="logTable === option.table" @click="chooseLog(option.table)">{{ option.label }}</button></div>
          <button class="primary" :disabled="logLoading || !logRows.length" @click="exportCsv">Export CSV</button>
        </div>

        <form class="filters" @submit.prevent="loadLog">
          <div class="segments" role="group" aria-label="Time range"><button v-for="option in logPresets" :key="option.hours" type="button" :class="{ selected: logPreset === option.hours }" :aria-pressed="logPreset === option.hours" @click="logPreset = option.hours; loadLog()">{{ option.label }}</button></div>
          <label>From<input v-model="logFrom" type="datetime-local" required @input="logPreset = 0"></label>
          <label>To<input v-model="logTo" type="datetime-local" required @input="logPreset = 0"></label>
          <button type="submit" :disabled="!!logPreset || !!logRangeInvalid">Apply</button>
          <div v-if="logTable === 'climate'" class="resolution"><span class="hint">Resolution</span><div class="segments" role="group" aria-label="Resolution"><button v-for="option in logBuckets" :key="option.seconds" type="button" :class="{ selected: logBucket === option.seconds }" :aria-pressed="logBucket === option.seconds" @click="logBucket = option.seconds; loadLog()">{{ option.label }}</button></div></div>
        </form>
        <p v-if="logRangeInvalid" class="invalid" aria-live="polite">{{ logRangeInvalid }}</p>

        <p v-if="logRemoveError" class="invalid" role="alert">Weigh-in not deleted: {{ logRemoveError }}</p>
        <div v-if="logError" class="state" role="alert"><p class="invalid">Could not load records: {{ logError }}</p><button @click="loadLog">Retry</button></div>
        <div v-else-if="logLoading && !logRows.length" class="state" role="status">Loading…</div>
        <div v-else-if="!logRows.length" class="state">No records in this period</div>
        <template v-else>
          <dl class="summary-strip"><div v-for="item in logSummary" :key="item.label"><dt>{{ item.label }}</dt><dd>{{ item.value }}</dd></div></dl>
          <p class="hint summary" role="status">{{ logRows.length.toLocaleString('en-GB') }} {{ logRows.length === 1 ? 'row' : 'rows' }}{{ logLoading ? ' · Loading…' : '' }}{{ logRows.length >= 5000 ? ' · Only the newest 5,000 are shown. Shorten the range to see older records.' : '' }}{{ logBucketUsed && logBucketUsed !== logBucket ? ' · Averaged over ' + span(logBucketUsed) + ' steps to fit the range.' : '' }}{{ logTable === 'weights' && !weightRangeSet ? ' · No healthy weight range set (Dashboard, Scale card).' : '' }}</p>
          <div :class="['table-wrap', { stale: logLoading }]" tabindex="0" aria-label="Scrollable records table">
            <table>
              <thead><tr><th>Time</th><th v-for="column in logColumns" :key="column.label" :class="{ numeric: 'digits' in column }">{{ column.label }}</th><th v-if="logTable === 'weights'" class="actions" aria-label="Actions"></th></tr></thead>
              <tbody>
                <tr v-for="(row, index) in logRows" :key="index">
                  <td><time :datetime="row.t">{{ localTime(row.t) }}</time></td>
                  <td v-for="column in logColumns" :key="column.label" :class="{ numeric: 'digits' in column }">{{ cell(row, column) }}</td>
                  <td v-if="logTable === 'weights'" :class="['actions', { confirming: logRemoving === row.id }]">
                    <template v-if="logRemoving === row.id"><span>Delete {{ cell(row, logColumns[0]) }} g from {{ localTime(row.t) }}?</span><button class="small danger" :disabled="logRemoveBusy" @click="removeLog(row)">Delete</button><button class="small cancel" @click="logRemoving = null">Cancel</button></template>
                    <button v-else-if="row.id" class="small" :aria-label="'Delete weigh-in ' + cell(row, logColumns[0]) + ' g, ' + localTime(row.t)" @click="askRemoveLog(row)">Delete</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>
    </div>

    <dialog ref="ranges" aria-labelledby="habitat-ranges-title">
      <form novalidate @submit.prevent="saveRanges">
        <h2 id="habitat-ranges-title">Healthy ranges</h2>
        <fieldset v-for="field in rangeFields" :key="field.key">
          <legend>{{ field.label }}</legend>
          <label>Min<input v-model="draft[field.key].min" type="number" min="0" :max="field.limit" step="any"></label>
          <label>Max<input v-model="draft[field.key].max" type="number" min="0" :max="field.limit" step="any"></label>
          <p v-if="draftProblems[field.key]" class="invalid" aria-live="polite">{{ draftProblems[field.key] }}</p>
        </fieldset>
        <p class="hint">Temperature and humidity start from common leopard-gecko care guidance, not veterinary advice. Weight has no default. Leave both boxes empty to switch a range off.</p>
        <p v-if="rangeError" class="invalid" role="alert">Not saved: {{ rangeError }}</p>
        <div class="buttons"><button type="button" @click="$refs.ranges.close()">Cancel</button><button class="primary" :disabled="Object.keys(draftProblems).length > 0">Save</button></div>
      </form>
    </dialog>

    <form id="habitat-weight-range" ref="weightPop" popover class="popover" role="dialog" aria-label="Healthy weight range" novalidate @beforetoggle="weightOpening" @toggle="weightToggled" @submit.prevent="saveWeightRange">
      <strong>Healthy weight range (g)</strong>
      <div class="fields">
        <label>Min<input v-model="weightDraft.min" type="number" min="0" max="10000" step="any"></label>
        <label>Max<input v-model="weightDraft.max" type="number" min="0" max="10000" step="any"></label>
      </div>
      <p v-if="weightProblem" class="invalid" aria-live="polite">{{ weightProblem }}</p>
      <p v-else class="hint">Leave both boxes empty for no range.</p>
      <p v-if="rangeError" class="invalid" role="alert">Not saved: {{ rangeError }}</p>
      <div class="buttons"><button type="button" @click="$refs.weightPop.hidePopover()">Cancel</button><button class="primary" :disabled="!!weightProblem">Save</button></div>
    </form>
  </main>
</template>

<script>
export default {
  data() {
    return {
      view: 'dashboard', tabs: [{key: 'dashboard', label: 'Dashboard'}, {key: 'history', label: 'History'}],
      history: [], periods: [{days: 7, label: 'Week'}, {days: 30, label: 'Month'}, {days: 90, label: 'Quarter'}],
      days: 30, dayMs: 86400000, historyKey: 'habitat-h4-weighins',
      chartWidth: 700, chartHeight: 306, chartObserver: null, fitHeight: 0, zoom: 1, boxWidth: 0, boxHeight: 0,
      thermalColors: [[14,42,165], [95,78,224], [227,53,167], [255,161,44], [235,35,37]],
      now: Date.now(), timer: null, mass: '', pending: 0, sentAt: 0, message: '', messageTone: '',
      ranges: {}, rangesRetryAt: 0, draft: {air_c: {}, humidity_pct: {}, weight_g: {}}, rangeError: '', saving: false, weightDraft: {min: '', max: ''},
      rangeFields: [
        {key: 'air_c', label: 'Air temperature (°C)', limit: 50},
        {key: 'humidity_pct', label: 'Humidity (%)', limit: 100},
        {key: 'weight_g', label: 'Weight (g)', limit: 10000}
      ],
      climate: [], climateFrom: 0, heatingRows: [], statsAt: 0, logAt: 0,
      weightsError: '', weightsRequest: 0, recording: false, removing: null, removeBusy: false,
      heater: null, heaterKey: '', heaterPollAt: 0, heaterError: '', posting: false,
      switchOn: false, mode: 'maintain', low: 29, high: 30, target: 30, lastTarget: null,
      heaterModes: [{mode: 'maintain', label: 'Keep at'}, {mode: 'until', label: 'Heat to'}],
      metrics: [
        {key: 'sht_temperature_c', range: 'air_c', label: 'Temperature', unit: '°C', decimals: 1},
        {key: 'humidity_pct', range: 'humidity_pct', label: 'Humidity', unit: '%', decimals: 1}
      ],
      // History view
      logViews: [{table: 'calibration', label: 'Calibration'}, {table: 'climate', label: 'Climate'}, {table: 'heating', label: 'Heating'}, {table: 'weights', label: 'Weigh-ins'}],
      logPresets: [{hours: 24, label: '24 h'}, {hours: 168, label: '7 days'}, {hours: 720, label: '30 days'}],
      logBuckets: [{seconds: 60, label: '1 min'}, {seconds: 600, label: '10 min'}, {seconds: 3600, label: '1 h'}],
      logTable: 'climate', logPreset: 24, logBucket: 60, logFrom: '', logTo: '',
      logRemoving: null, logRemoveBusy: false, logRemoveError: '', logRows: [], logLoaded: null, logBucketUsed: 0, logLoading: false, logError: '', logRequest: 0,
      logTables: {
        calibration: [
          {label: 'Command', text: row => ({ZeroScale: 'Zero scale', CalibrateScale: 'Calibrate'})[row.c] || row.c},
          {label: 'Reference (g)', key: 'reference_g', digits: 1},
          {label: 'Before (g)', key: 'weight_before_g', digits: 1},
          {label: 'After (g)', key: 'weight_after_g', digits: 1},
          {label: 'OK', key: 'ok'},
          {label: 'Message', key: 'message'}
        ],
        climate: [
          {label: 'Air (°C)', key: 'air_c', digits: 1},
          {label: 'Humidity (%)', key: 'humidity_pct', digits: 'auto'},
          {label: 'Pad (°C)', key: 'pad_c', digits: 1},
          {label: 'Weight (g)', key: 'weight_g', digits: 1},
          {label: 'Pad on (%)', key: 'pad_on_pct', digits: 'auto'},
          {label: 'Samples', key: 'n', digits: 0}
        ],
        heating: [
          {label: 'Event', text: row => ({heater_mode: 'Mode set', heater_reply: 'Device reply', heater_reached: 'Target reached', heating_session: 'Heating cycle'})[row.kind] || row.kind},
          {label: 'Details', text: row => this.heatingDetails(row)}
        ],
        weights: [{label: 'Weight (g)', key: 'weight_g', digits: 1}, {label: 'Status', text: row => this.weightStatus(row)}]
      }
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
    scaleStyle() {
      if (this.zoom === 1) return null;
      // Drawn at its base size and enlarged; the margins give the enlarged page its real footprint.
      const width = this.boxWidth / this.zoom;
      return {width: width + 'px', transform: 'scale(' + this.zoom + ')', marginRight: this.boxWidth - width + 'px', marginBottom: this.boxHeight * (1 - 1 / this.zoom) + 'px', '--z': this.zoom};
    },
    weightRangeSet() { return this.rangeStatus('weight_g', 0) !== ''; },
    draftProblems() {
      const problems = {};
      this.rangeFields.forEach(({key, limit}) => {
        const problem = this.rangeProblem(this.draftRange(this.draft[key]), limit);
        if (problem) problems[key] = problem;
      });
      return problems;
    },
    climateStats() {
      // 24 h of 10-minute averages: one request feeds the Temperature, Humidity and Heating cards.
      const stats = {};
      ['air_c', 'humidity_pct', 'pad_c'].forEach(key => {
        const points = this.climate.filter(row => Number.isFinite(row[key]));
        if (!points.length) return;
        const values = points.map(row => row[key]), min = Math.min(...values), max = Math.max(...values);
        const range = Number.isFinite(this.ranges[key]?.min) && Number.isFinite(this.ranges[key]?.max) ? this.ranges[key] : null;
        // The healthy band is always in view, so the scale covers the readings and the band.
        const low = range ? Math.min(min, range.min) : min, high = range ? Math.max(max, range.max) : max;
        const y = value => 28 - (value - low) / (high - low || 1) * 26;
        stats[key] = {
          avg: values.reduce((sum, value) => sum + value, 0) / values.length,
          text: this.num(min, 1) + '–' + this.num(max, 1),
          inRange: range ? Math.round(values.filter(value => value >= range.min && value <= range.max).length / values.length * 100) : null,
          line: points.map(row => Math.max(0, Math.min(100, (row.t - this.climateFrom) / this.dayMs * 100)) + ',' + y(row[key])).join(' '),
          band: range && {y: y(range.max), height: y(range.min) - y(range.max)}
        };
      });
      return stats;
    },
    heatingToday() {
      const cycles = this.heatingRows.filter(row => row.kind === 'heating_session');
      return {count: cycles.length, seconds: cycles.reduce((sum, row) => sum + (row.duration_s || 0), 0), last: cycles[0]};
    },
    heaterMode() {
      const h = this.heater, c = value => this.num(value, 1).replace(/\.0$/, '');
      if (!h) return '—';
      return (h.mode === 'maintain' ? 'Keep at ' + c(h.low_c) + '–' + c(h.high_c) + ' °C' : h.mode === 'until' ? 'Heat to ' + c(h.target_c) + ' °C' : 'Off') + (h.since ? ' since ' + this.clock(h.since) : '');
    },
    weightStats() {
      // From the weigh-ins already loaded (at least the last 31 days).
      const [latest, previous] = this.history;
      if (!latest) return null;
      const target = latest.t - 7 * this.dayMs;
      const week = this.history.filter(row => Math.abs(row.t - target) <= 3 * this.dayMs).sort((a, b) => Math.abs(a.t - target) - Math.abs(b.t - target))[0];
      const start = new Date(this.now), month = this.history.filter(row => row.t >= new Date(start.getFullYear(), start.getMonth(), 1).getTime());
      return {latest, previous: previous ? latest.w - previous.w : null, week: week ? latest.w - week.w : null, month: month.length, outside: this.weightRangeSet ? month.filter(row => this.weightTag(row.w)).length : null};
    },
    logSummary() {
      const rows = this.logRows, n = value => this.num(value, 1);
      const spread = (key, unit) => {
        const values = rows.map(row => row[key]).filter(Number.isFinite);
        return values.length ? n(values.reduce((sum, value) => sum + value, 0) / values.length) + ' ' + unit + ' avg · ' + n(Math.min(...values)) + '–' + n(Math.max(...values)) : '—';
      };
      const inRange = key => {
        const values = rows.map(row => row[key]).filter(Number.isFinite);
        return values.length && this.rangeStatus(key, values[0]) ? Math.round(values.filter(value => this.rangeStatus(key, value) === 'ok').length / values.length * 100) + ' %' : '—';
      };
      if (this.logTable === 'climate') return [
        {label: 'Air', value: spread('air_c', '°C')}, {label: 'Air in healthy range', value: inRange('air_c')},
        {label: 'Humidity', value: spread('humidity_pct', '%')}, {label: 'Humidity in healthy range', value: inRange('humidity_pct')},
        {label: 'Pad', value: spread('pad_c', '°C')}
      ];
      if (this.logTable === 'heating') {
        const cycles = rows.filter(row => row.kind === 'heating_session').map(row => row.duration_s || 0);
        return [
          {label: 'Heating cycles', value: cycles.length}, {label: 'Total heating time', value: cycles.length ? this.span(cycles.reduce((sum, value) => sum + value, 0)) : '—'},
          {label: 'Longest cycle', value: cycles.length ? this.span(Math.max(...cycles)) : '—'}, {label: 'Mode changes', value: rows.filter(row => row.kind === 'heater_mode').length}
        ];
      }
      if (this.logTable === 'calibration') return [
        {label: 'Calibrations', value: rows.length}, {label: 'Failed', value: rows.filter(row => row.ok === false).length},
        {label: 'Latest', value: rows[0] ? this.cell(rows[0], this.logColumns[0]) + (rows[0].ok === true ? ' · OK' : rows[0].ok === false ? ' · failed' : ' · no reply') + ' · ' + this.clock(rows[0].t) : '—'}
      ];
      const tags = rows.map(row => this.weightStatus(row));
      return [
        {label: 'Weigh-ins', value: rows.length}, {label: 'Weight', value: spread('weight_g', 'g')},
        {label: 'Outside the healthy range', value: this.weightRangeSet ? tags.filter(tag => tag && tag !== 'In range').length : 'No range set'}
      ];
    },
    weightProblem() { return this.rangeProblem(this.draftRange(this.weightDraft), 10000); },
    logColumns() { return this.logTables[this.logTable]; },
    logRangeInvalid() {
      if (this.logPreset) return '';
      const from = new Date(this.logFrom), to = new Date(this.logTo);
      if (isNaN(from) || isNaN(to)) return 'Enter both From and To.';
      return from < to ? '' : 'From must be earlier than To.';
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
    view(view) {
      // History is fetched only while it is shown; the Dashboard keeps its live data either way.
      if (view === 'history') this.loadLog();
      this.$nextTick(this.fit);
    },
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
    show(view) {
      this.view = view;
      // The view lives in the URL hash, so a reload, a link and Back/Forward all land on it.
      if (location.hash.slice(1) !== view) location.hash = view;
    },
    otherTab() {
      this.show(this.view === 'history' ? 'dashboard' : 'history');
      this.$nextTick(() => this.$el.querySelector('#habitat-tab-' + this.view)?.focus());
    },
    readHash() { this.view = location.hash === '#history' ? 'history' : 'dashboard'; },
    fit() {
      // On a laptop or larger the page fills the window exactly. The Dashboard's bar and paddings differ per install, so measure them.
      const el = this.$el, box = this.view === 'history' ? this.$refs.log : this.$refs.layout;
      if (!box || !matchMedia('(min-width:1280px) and (min-height:700px)').matches) { this.fitHeight = 0; this.zoom = 1; return; }
      let below = 0;
      for (let node = el.parentElement; node && node !== document.body; node = node.parentElement) {
        const style = getComputedStyle(node);
        below += parseFloat(style.marginBottom) + parseFloat(style.paddingBottom) + parseFloat(style.borderBottomWidth);
      }
      const parent = getComputedStyle(el.parentElement), outer = el.getBoundingClientRect();
      const width = el.parentElement.clientWidth - parseFloat(parent.paddingLeft) - parseFloat(parent.paddingRight);
      const height = window.innerHeight - outer.top - window.scrollY - below;
      // The page is drawn for a 1232 x 592 px box (a 1280 x 720 window) and scaled as a whole to fill the one it gets.
      const zoom = Math.max(0.9, Math.min(width / 1232, height / 592));
      const head = (box.getBoundingClientRect().top - outer.top) / this.zoom;
      this.fitHeight = Math.max(380, Math.floor(height / zoom - head - parseFloat(getComputedStyle(el).paddingBottom)));
      this.boxWidth = width;
      this.boxHeight = height;
      this.zoom = zoom;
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
    draftRange(draft) {
      const value = input => input === '' || input === null || input === undefined ? null : Number(input);
      return {min: value(draft.min), max: value(draft.max)};
    },
    rangeProblem({min, max}, limit) {
      // Same rules as PUT /hiding-api/settings: both empty, or two numbers inside the limits with min below max.
      if (min === null && max === null) return '';
      if (!Number.isFinite(min) || !Number.isFinite(max)) return 'Enter both, or leave both empty.';
      if (min < 0 || max > limit) return 'Use 0–' + limit + '.';
      return min >= max ? 'Min must be below Max.' : '';
    },
    async loadRanges() {
      this.rangesRetryAt = Date.now() + 10000;
      try {
        this.ranges = await this.api('/hiding-api/settings') || {};
        this.rangesRetryAt = Infinity;
      } catch {}
    },
    openRanges() {
      this.rangeFields.forEach(({key}) => { this.draft[key] = {min: this.ranges[key]?.min ?? '', max: this.ranges[key]?.max ?? ''}; });
      this.rangeError = '';
      this.$refs.ranges.showModal();
    },
    async putRanges(changed) {
      // PUT replaces all three ranges, so saving before they have loaded would wipe the others.
      if (this.rangesRetryAt !== Infinity) { this.rangeError = 'Healthy ranges have not loaded yet. Try again in a moment.'; return false; }
      this.saving = true;
      this.rangeError = '';
      try {
        this.ranges = await this.api('/hiding-api/settings', Object.fromEntries(this.rangeFields.map(({key}) => [key, changed[key] || {min: this.ranges[key]?.min ?? null, max: this.ranges[key]?.max ?? null}])), 'PUT');
        this.say('Healthy ranges saved.');
        return true;
      } catch (error) {
        this.rangeError = error.message;
        return false;
      } finally {
        this.saving = false;
      }
    },
    async saveRanges() {
      if (this.saving || Object.keys(this.draftProblems).length) return;
      if (await this.putRanges(Object.fromEntries(this.rangeFields.map(({key}) => [key, this.draftRange(this.draft[key])])))) this.$refs.ranges.close();
    },
    weightOpening(event) {
      if (event.newState !== 'open') return;
      this.weightDraft = {min: this.ranges.weight_g?.min ?? '', max: this.ranges.weight_g?.max ?? ''};
      this.rangeError = '';
    },
    weightToggled(event) {
      if (event.newState !== 'open') return;
      this.$nextTick(() => {
        this.placeWeight();
        this.$refs.weightPop.querySelector('input').focus();
      });
    },
    placeWeight() {
      // Hangs below its button, right edges aligned; moved inside the window, or above the button, when it would not fit.
      const pop = this.$refs.weightPop, button = this.$refs.weightButton;
      if (!pop?.matches(':popover-open') || !button) return;
      const at = button.getBoundingClientRect(), width = pop.offsetWidth, height = pop.offsetHeight;
      // It is enlarged like the page, growing left and down from its top right corner.
      pop.style.left = Math.max(8 + width * this.zoom, Math.min(at.right, window.innerWidth - 8)) - width + 'px';
      pop.style.top = (at.bottom + 6 + height * this.zoom > window.innerHeight - 4 ? Math.max(8, at.top - height * this.zoom - 6) : at.bottom + 6) + 'px';
    },
    async saveWeightRange() {
      if (this.saving || this.weightProblem) return;
      if (await this.putRanges({weight_g: this.draftRange(this.weightDraft)})) this.$refs.weightPop.hidePopover();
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
    loadStats() {
      this.statsAt = Date.now() + 60000;
      const now = new Date(), from = now - this.dayMs;
      const query = start => '?from=' + encodeURIComponent(new Date(start).toISOString()) + '&to=' + encodeURIComponent(now.toISOString());
      this.api('/hiding-api/history/climate' + query(from) + '&bucket=600').then(data => {
        this.climate = (data?.rows || []).map(row => ({...row, t: Date.parse(row.t)})).sort((a, b) => a.t - b.t);
        this.climateFrom = from;
      }).catch(() => {});
      this.api('/hiding-api/history/heating' + query(new Date(now.getFullYear(), now.getMonth(), now.getDate()))).then(data => { this.heatingRows = data?.rows || []; }).catch(() => {});
    },
    signed(value) { return (value > 0 ? '+' : value < 0 ? '−' : '±') + Math.abs(value).toFixed(1); },
    // Time alone for today, with the date otherwise.
    clock(time) {
      const date = new Date(time);
      if (isNaN(date)) return '—';
      return date.toDateString() === new Date(this.now).toDateString() ? date.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}) : this.recordDate(date);
    },
    async loadWeights() {
      const request = ++this.weightsRequest;
      // At least a month is loaded whatever period is shown, for the weight figures.
      const end = Date.now(), begin = end - Math.max(this.days, 31) * this.dayMs, span = 31 * this.dayMs;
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
    // ---- History view
    chooseLog(table) {
      if (table === this.logTable) return;
      this.logTable = table;
      this.logRemoveError = '';
      this.logRows = [];
      this.loadLog();
    },
    async loadLog() {
      if (this.logRangeInvalid) return;
      // datetime-local values carry no zone; Date reads them as local time.
      let from = new Date(this.logFrom), to = new Date(this.logTo);
      if (this.logPreset) {
        to = new Date();
        from = new Date(to - this.logPreset * 3600000);
        this.logFrom = this.inputTime(from);
        this.logTo = this.inputTime(to);
      }
      const request = ++this.logRequest, table = this.logTable;
      this.logAt = Date.now() + 60000;
      this.logLoading = true;
      this.logError = '';
      try {
        const data = await this.api('/hiding-api/history/' + table + '?from=' + encodeURIComponent(from.toISOString()) + '&to=' + encodeURIComponent(to.toISOString()) + (table === 'climate' ? '&bucket=' + this.logBucket : ''));
        if (request !== this.logRequest) return;
        this.logRows = Array.isArray(data?.rows) ? data.rows : [];
        this.logBucketUsed = Number(data?.bucket) || 0;
        this.logLoaded = {table, from, to};
      } catch (error) {
        if (request !== this.logRequest) return;
        this.logRows = [];
        this.logError = error.message;
      }
      this.logLoading = false;
    },
    pad(date) {
      return [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()].map(part => String(part).padStart(2, '0'));
    },
    inputTime(date) { const [y, mo, d, h, mi] = this.pad(date); return y + '-' + mo + '-' + d + 'T' + h + ':' + mi; },
    fileTime(date) { const [y, mo, d, h, mi] = this.pad(date); return y + mo + d + '-' + h + mi; },
    localTime(iso) {
      const date = new Date(iso);
      if (isNaN(date)) return '—';
      const [y, mo, d, h, mi, s] = this.pad(date);
      return y + '-' + mo + '-' + d + ' ' + h + ':' + mi + ':' + s;
    },
    span(seconds) {
      if (!Number.isFinite(seconds) || seconds < 0) return '—';
      const n = Math.round(seconds), h = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = n % 60;
      return [h && h + ' h', m && m + ' min', (s || !n) && s + ' s'].filter(Boolean).join(' ');
    },
    cell(row, column) {
      const value = column.text ? column.text(row) : row[column.key];
      if (value === null || value === undefined || value === '') return '—';
      if (typeof value === 'boolean') return value ? 'Yes' : 'No';
      if (typeof value !== 'number' || !('digits' in column)) return String(value);
      return column.digits === 'auto' ? String(Math.round(value * 10) / 10) : this.num(value, column.digits);
    },
    askRemoveLog(row) {
      this.logRemoving = row.id;
      // Cancel takes the focus, so Enter cannot delete by accident.
      this.$nextTick(() => this.$el.querySelector('td .cancel')?.focus());
    },
    async removeLog(row) {
      this.logRemoveBusy = true;
      this.logRemoveError = '';
      try {
        await this.api('/hiding-api/weights/' + encodeURIComponent(row.id), null, 'DELETE');
      } catch (error) {
        this.logRemoveError = error.message;
      }
      this.logRemoving = null;
      this.logRemoveBusy = false;
      this.loadWeights();
      await this.loadLog();
    },
    // Judged against the healthy range as it is now; the record itself stores no status.
    weightStatus(row) { return {low: 'Underweight', high: 'Overweight', ok: 'In range'}[this.rangeStatus('weight_g', row.weight_g)] || ''; },
    heatingDetails(row) {
      const c = value => this.num(value, 1);
      switch (row.kind) {
        case 'heater_mode':
          return row.mode === 'maintain' ? 'Keep at ' + c(row.low_c) + '–' + c(row.high_c) + ' °C'
            : row.mode === 'until' ? 'Heat to ' + c(row.target_c) + ' °C' : 'Off';
        case 'heater_reply':
          if (!row.ok) return 'Rejected' + (row.message ? ': ' + row.message : '');
          return 'Confirmed' + (row.config?.heater_configured ? ' · ' + c(row.config.heater_min_c) + '–' + c(row.config.heater_max_c) + ' °C' : '');
        case 'heater_reached':
          return 'Target ' + c(row.target_c) + ' °C, pad ' + c(row.pad_c) + ' °C · heater off';
        case 'heating_session':
          return this.span(row.duration_s) + ', pad ' + c(row.start_pad_c) + ' → ' + c(row.end_pad_c) + ' °C' + (Number.isFinite(row.air_c) ? ', air ' + c(row.air_c) + ' °C' : '') + (row.switches > 1 ? ', switched on ' + row.switches + ' times' : '');
      }
      return '';
    },
    csv() {
      const keys = [];
      const rows = this.logTable === 'weights' ? this.logRows.map(row => ({...row, status: this.weightStatus(row)})) : this.logRows;
      rows.forEach(row => Object.keys(row).forEach(key => key === 't' || keys.includes(key) || keys.push(key)));
      const quote = value => {
        if (value === null || value === undefined) return '';
        let text = typeof value === 'object' ? JSON.stringify(value) : String(value);
        // Text that a spreadsheet would run as a formula is stored as plain text instead.
        if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = "'" + text;
        return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
      };
      const lines = [['time_utc', 'time_local', ...keys]].concat(rows.map(row => [row.t, this.localTime(row.t), ...keys.map(key => row[key])]));
      // The BOM makes Excel read the file as UTF-8.
      return '\ufeff' + lines.map(line => line.map(quote).join(',')).join('\r\n') + '\r\n';
    },
    exportCsv() {
      if (!this.logRows.length || !this.logLoaded) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([this.csv()], {type: 'text/csv;charset=utf-8'}));
      link.download = 'hiding-' + this.logLoaded.table + '-' + this.fileTime(this.logLoaded.from) + '-' + this.fileTime(this.logLoaded.to) + '.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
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
    this.readHash();
    window.addEventListener('hashchange', this.readHash);
    this.fit();
    window.addEventListener('resize', this.fit);
    window.addEventListener('resize', this.placeWeight);
    // Capture, because the page or a column may be what scrolls under the open weight-range popover.
    window.addEventListener('scroll', this.placeWeight, true);
    this.chartObserver = new ResizeObserver(([entry]) => {
      this.chartWidth = Math.max(180, Math.floor(entry.contentRect.width));
      this.chartHeight = Math.max(120, Math.floor(entry.contentRect.height));
    });
    this.chartObserver.observe(this.$refs.weightChart);
    this.drawThermal();
    this.timer = setInterval(() => {
      this.now = Date.now();
      this.fit();
      // Slow refresh of the figures, and only for the view that is showing.
      if (this.view === 'dashboard' && this.now >= this.statsAt) this.loadStats();
      if (this.view === 'history' && this.now >= this.logAt && this.logPreset && !this.logRemoving && !this.logLoading) this.loadLog();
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
    window.removeEventListener('hashchange', this.readHash);
    window.removeEventListener('resize', this.fit);
    window.removeEventListener('resize', this.placeWeight);
    window.removeEventListener('scroll', this.placeWeight, true);
    this.chartObserver?.disconnect();
  }
};
</script>

<style>
.habitat{box-sizing:border-box;transform-origin:0 0;--ink:#1c1c1e;--muted:#62636a;--blue:#0068db;--border:#e4e4eb;--line:#e9e9ee;--thermal-gradient:linear-gradient(90deg,#0e2aa5,#5f4ee0,#e335a7,#ffa12c,#eb2325);container-type:inline-size;padding:10px 14px 12px;background:#f2f2f7;color:var(--ink);font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums}
.habitat *, .habitat *::before, .habitat *::after{box-sizing:border-box}
.habitat h1,.habitat h2,.habitat h3,.habitat p{margin:0}
.habitat h1{grid-area:title;font-size:28px;line-height:1.1;letter-spacing:-.035em;font-weight:720;text-align:center}
.habitat h2{font-size:17px;font-weight:660;letter-spacing:-.015em}
.habitat h3{font-size:14px;font-weight:650}
.habitat header,.habitat .row,.habitat .thermal-range{display:flex;align-items:center;justify-content:space-between;gap:10px}
.habitat .habitat-heading{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:minmax(31px,auto) auto;grid-template-areas:"message title links" "views views views";gap:8px 12px;margin-bottom:10px}
.habitat .habitat-links{grid-area:links;display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:6px 12px}
.habitat .feedback{grid-area:message;min-width:0;color:var(--muted);font-size:12px}
.habitat .views{grid-area:views;display:flex;padding:3px;border-radius:11px;background:#e3e3e9}
.habitat .views button{flex:1;padding:6px;border-radius:8px;background:transparent;color:var(--muted);font-size:14px}
.habitat .views .selected{background:#fff;color:var(--ink);box-shadow:0 1px 3px #19193126}
.habitat .feedback.warn{color:#8a4600;font-weight:650}
.habitat a{color:var(--blue)}
.habitat .hint{color:var(--muted);font-size:12px}
.habitat .layout{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.habitat .column{display:flex;flex-direction:column;gap:12px;min-width:0}
.habitat .metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.habitat .card{min-width:0;padding:15px;border:1px solid var(--border);border-radius:16px;background:#fff;box-shadow:0 2px 4px #19193107}
.habitat .camera,.habitat .controls{display:flex;flex-direction:column}
.habitat .history,.habitat .scale{container-type:inline-size}
.habitat .camera header{margin-bottom:12px}
.habitat .history>header{margin-bottom:8px}
.habitat .thermal-frame{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:4/3;flex:none;overflow:hidden;border-radius:10px;background:#15132c;color:#eeeef2;text-align:center}
.habitat .thermal-frame canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.habitat .spectrum{height:4px;margin-top:10px;border-radius:5px;background:var(--thermal-gradient)}
.habitat .spectrum.muted{background:var(--line)}
.habitat .thermal-range{margin-top:4px}
.habitat .thermal-range span{white-space:nowrap}
.habitat .thermal-range .thermal-meta{white-space:normal;text-align:center}
.habitat .thermal-meta strong,.habitat .thermal-meta time{color:var(--ink);font-weight:650;white-space:nowrap}
.habitat .spark{display:block;width:100%;height:30px;overflow:visible}
.habitat .spark-row{display:flex;align-items:center;gap:12px}
.habitat .spark-row .hint{flex:none;white-space:nowrap}
.habitat .stats{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 10px;margin:0;font-size:12px}
.habitat .stats dt{color:var(--muted)}
.habitat .stats dd{margin:0;font-weight:600;text-align:right}
.habitat .metric:not(.heating) .stats dd{white-space:nowrap}
.habitat .hint strong{color:var(--ink);font-weight:650}
.habitat .quiet{padding:6px 0}
.habitat .strip{display:flex;flex-wrap:wrap;gap:2px 16px;margin-bottom:10px}
.habitat .summary-strip{display:flex;flex-wrap:wrap;gap:10px;margin:0}
.habitat .summary-strip div{flex:1 1 150px;padding:9px 12px;border-radius:10px;background:#f5f5f7}
.habitat .summary-strip dt{color:var(--muted);font-size:12px}
.habitat .summary-strip dd{margin:2px 0 0;font-size:16px;font-weight:650}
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
.habitat .readings{margin-right:auto;white-space:nowrap}
.habitat .heater .fields{grid-template-columns:1fr 1fr auto;align-items:end}
.habitat .heater .wide{grid-column:span 2}
.habitat .heater .primary{padding-inline:16px}
.habitat .heater .row p{min-width:0}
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
.habitat dialog{width:min(420px,calc(100vw - 32px));transform:scale(var(--z,1));padding:18px;border:0;border-radius:16px;background:#fff;color:var(--ink);box-shadow:0 24px 60px #00000047}
.habitat dialog::backdrop{background:#0000004d}
.habitat dialog form{display:grid;gap:16px}
.habitat fieldset{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;min-width:0;margin:0;padding:0;border:0}
.habitat legend{margin-bottom:4px;padding:0;font-weight:650}
.habitat fieldset .invalid{grid-column:1/-1}
.habitat .popover{position:fixed;inset:auto;width:min(280px,calc(100vw - 16px));margin:0;transform:scale(var(--z,1));transform-origin:top right;padding:12px;border:1px solid var(--border);border-radius:14px;background:#fff;color:var(--ink);box-shadow:0 12px 32px #0000002e}
.habitat .popover:popover-open{display:grid;gap:10px}
.habitat .log{display:flex;flex-direction:column;gap:14px;font-size:15px}
.habitat .log .toolbar,.habitat .log .filters,.habitat .log .resolution,.habitat .log label{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px}
.habitat .log .toolbar{justify-content:space-between}
.habitat .log .resolution{margin-left:auto}
.habitat .log label{gap:8px;font-size:14px}
.habitat .log input{width:auto;max-width:100%;margin-top:0}
.habitat .log button{padding:9px 16px}
.habitat .log .segments{max-width:100%;padding:4px;border-radius:10px}
.habitat .log .segments button{padding:6px 16px;font-size:14px}
.habitat .log .small{padding:5px 12px;font-size:13px}
.habitat .log .hint{font-size:13px}
.habitat .log .actions{text-align:right}
.habitat .log .actions>*{margin-left:8px}
.habitat .log .confirming{min-width:230px;white-space:normal}
.habitat .log .confirming span{display:block;margin:0 0 6px;font-weight:600}
.habitat .state{display:grid;flex:1;gap:10px;place-items:center;place-content:center;min-height:220px;border-radius:9px;background:#f5f5f7;color:var(--muted);text-align:center}
.habitat .table-wrap{max-height:max(260px,calc(100dvh - 330px));overflow:auto;border:1px solid var(--line);border-radius:10px;scrollbar-width:thin;scrollbar-color:#bdbdc8 #f0f0f4}
.habitat .table-wrap:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.habitat .table-wrap.stale{opacity:.55}
.habitat table{width:100%;border-collapse:collapse;font-size:16px}
.habitat th,.habitat td{padding:11px 16px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}
.habitat th{position:sticky;top:0;z-index:1;background:#f7f7fa;color:var(--muted);font-size:14px;font-weight:650}
.habitat .numeric{text-align:right}
.habitat tbody tr:hover{background:#f5f8fd}
.habitat tbody tr:last-child td{border-bottom:0}
@media (prefers-reduced-motion:reduce){.habitat .switch,.habitat .switch i{transition:none}}
@container (max-width:660px){
  .habitat .habitat-heading{grid-template-columns:minmax(0,1fr);grid-template-rows:auto;grid-template-areas:"title" "views" "links" "message"}
  .habitat .habitat-links{justify-content:center}
  .habitat .log .toolbar>.segments{width:100%}
  .habitat .log .toolbar>.segments button{flex:1;padding-inline:4px}
  .habitat .log .toolbar>.primary{width:100%}
  .habitat .log .filters label{flex:1 1 100%}
  .habitat .log .filters input{flex:1;min-width:0}
  .habitat .log .segments button{padding-inline:10px}
  .habitat .log .resolution{width:100%;margin-left:0}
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
@media (min-width:1280px) and (min-height:700px){
  .habitat{padding:4px 12px 8px}
  .habitat .log .table-wrap{flex:1;min-height:0;max-height:none}
  .habitat .layout{grid-template-columns:minmax(0,.96fr) minmax(0,1.19fr) minmax(300px,.8fr)}
  .habitat .column,.habitat .column:last-child{grid-column:auto;display:flex;min-height:0;overflow:auto;scrollbar-width:thin}
  .habitat .camera{flex:1 1 0;min-height:230px}
  .habitat .thermal-frame{flex:1;align-self:center;width:auto;max-width:100%;min-height:80px}
  .habitat .history{display:flex;flex-direction:column;flex:1 1 0;min-height:230px}
  .habitat .history-grid{flex:1;min-height:0;grid-template-columns:minmax(0,1fr) minmax(150px,46%);grid-template-rows:minmax(0,1fr)}
  .habitat .weigh-ins{border-top:0;border-left:1px solid var(--line);padding:0 0 0 16px}
  .habitat .scale-grid{grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr)}
  .habitat .live{grid-template-columns:none;align-items:stretch}
  .habitat .chart{height:auto}
  .habitat .weigh-ins{min-height:0}
  .habitat .records{flex:1 1 0;min-height:0;max-height:none}
  .habitat .heating{flex:1 0 auto;justify-content:space-between}
  .habitat .metrics,.habitat .scale,.habitat .heater{flex:none}
}
</style>
