<template>
  <main class="habitat-history">
    <header class="page-heading">
      <div><h1>History data</h1><p>Calibration, climate, heating and weigh-in records</p></div>
      <a href="/dashboard/habitat">‹ Habitat</a>
    </header>

    <section class="card">
      <div class="toolbar">
        <div class="segments" role="group" aria-label="Records"><button v-for="view in views" :key="view.table" :class="{ selected: table === view.table }" :aria-pressed="table === view.table" @click="choose(view.table)">{{ view.label }}</button></div>
        <button class="primary" :disabled="loading || !rows.length" @click="exportCsv">Export CSV</button>
      </div>

      <form class="filters" @submit.prevent="load">
        <div class="segments" role="group" aria-label="Time range"><button v-for="option in presets" :key="option.hours" type="button" :class="{ selected: preset === option.hours }" :aria-pressed="preset === option.hours" @click="preset = option.hours; load()">{{ option.label }}</button></div>
        <label>From<input v-model="from" type="datetime-local" required @input="preset = 0"></label>
        <label>To<input v-model="to" type="datetime-local" required @input="preset = 0"></label>
        <button type="submit" :disabled="!!preset || !!rangeInvalid">Apply</button>
        <div v-if="table === 'climate'" class="resolution"><span class="hint">Resolution</span><div class="segments" role="group" aria-label="Resolution"><button v-for="option in buckets" :key="option.seconds" type="button" :class="{ selected: bucket === option.seconds }" :aria-pressed="bucket === option.seconds" @click="bucket = option.seconds; load()">{{ option.label }}</button></div></div>
      </form>
      <p v-if="rangeInvalid" class="invalid" aria-live="polite">{{ rangeInvalid }}</p>

      <p v-if="removeError" class="invalid" role="alert">Weigh-in not deleted: {{ removeError }}</p>
      <div v-if="error" class="state" role="alert"><p class="invalid">Could not load records: {{ error }}</p><button @click="load">Retry</button></div>
      <div v-else-if="loading && !rows.length" class="state" role="status">Loading…</div>
      <div v-else-if="!rows.length" class="state">No records in this period</div>
      <template v-else>
        <p class="hint summary" role="status">{{ rows.length.toLocaleString('en-GB') }} {{ rows.length === 1 ? 'row' : 'rows' }}{{ loading ? ' · Loading…' : '' }}{{ rows.length >= 5000 ? ' · Only the newest 5,000 are shown. Shorten the range to see older records.' : '' }}{{ usedBucket && usedBucket !== bucket ? ' · Averaged over ' + duration(usedBucket) + ' steps to fit the range.' : '' }}{{ table === 'weights' && !weightRange ? ' · No healthy weight range set (Habitat page, Edit ranges).' : '' }}</p>
        <div :class="['table-wrap', { stale: loading }]" tabindex="0" aria-label="Scrollable records table">
          <table>
            <thead><tr><th>Time</th><th v-for="column in columns" :key="column.label" :class="{ numeric: 'digits' in column }">{{ column.label }}</th><th v-if="table === 'weights'" class="actions" aria-label="Actions"></th></tr></thead>
            <tbody>
              <tr v-for="(row, index) in rows" :key="index">
                <td><time :datetime="row.t">{{ localTime(row.t) }}</time></td>
                <td v-for="column in columns" :key="column.label" :class="{ numeric: 'digits' in column }">{{ cell(row, column) }}</td>
                <td v-if="table === 'weights'" :class="['actions', { confirming: removing === row.id }]">
                  <template v-if="removing === row.id"><span>Delete {{ cell(row, columns[0]) }} g from {{ localTime(row.t) }}?</span><button class="small danger" :disabled="removeBusy" @click="remove(row)">Delete</button><button class="small cancel" @click="removing = null">Cancel</button></template>
                  <button v-else-if="row.id" class="small" :aria-label="'Delete weigh-in ' + cell(row, columns[0]) + ' g, ' + localTime(row.t)" @click="askRemove(row)">Delete</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </section>
  </main>
</template>

<script>
export default {
  data() {
    return {
      views: [{table: 'calibration', label: 'Calibration'}, {table: 'climate', label: 'Climate'}, {table: 'heating', label: 'Heating'}, {table: 'weights', label: 'Weigh-ins'}],
      presets: [{hours: 24, label: '24 h'}, {hours: 168, label: '7 days'}, {hours: 720, label: '30 days'}],
      buckets: [{seconds: 60, label: '1 min'}, {seconds: 600, label: '10 min'}, {seconds: 3600, label: '1 h'}],
      table: 'climate', preset: 24, bucket: 60, from: '', to: '',
      weightRange: null, removing: null, removeBusy: false, removeError: '', rows: [], loaded: null, usedBucket: 0, loading: false, error: '', request: 0,
      tables: {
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
    columns() { return this.tables[this.table]; },
    rangeInvalid() {
      if (this.preset) return '';
      const from = new Date(this.from), to = new Date(this.to);
      if (isNaN(from) || isNaN(to)) return 'Enter both From and To.';
      return from < to ? '' : 'From must be earlier than To.';
    }
  },
  methods: {
    choose(table) {
      if (table === this.table) return;
      this.table = table;
      this.removeError = '';
      this.rows = [];
      this.load();
    },
    async load() {
      if (this.rangeInvalid) return;
      // datetime-local values carry no zone; Date reads them as local time.
      let from = new Date(this.from), to = new Date(this.to);
      if (this.preset) {
        to = new Date();
        from = new Date(to - this.preset * 3600000);
        this.from = this.inputTime(from);
        this.to = this.inputTime(to);
      }
      const request = ++this.request, table = this.table;
      this.loading = true;
      this.error = '';
      try {
        const response = await fetch('/hiding-api/history/' + table + '?from=' + encodeURIComponent(from.toISOString()) + '&to=' + encodeURIComponent(to.toISOString()) + (table === 'climate' ? '&bucket=' + this.bucket : ''));
        const data = await response.json().catch(() => null);
        if (request !== this.request) return;
        if (!response.ok) throw new Error(data?.error || 'Request failed (' + response.status + ')');
        this.rows = Array.isArray(data?.rows) ? data.rows : [];
        this.usedBucket = Number(data?.bucket) || 0;
        this.loaded = {table, from, to};
      } catch (error) {
        if (request !== this.request) return;
        this.rows = [];
        this.error = error instanceof TypeError ? 'Cannot reach the server' : error.message;
      }
      this.loading = false;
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
    num(value, digits) { return Number.isFinite(value) ? value.toFixed(digits) : '—'; },
    duration(seconds) {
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
    askRemove(row) {
      this.removing = row.id;
      // Cancel takes the focus, so Enter cannot delete by accident.
      this.$nextTick(() => this.$el.querySelector('td .cancel')?.focus());
    },
    async remove(row) {
      this.removeBusy = true;
      this.removeError = '';
      try {
        const response = await fetch('/hiding-api/weights/' + encodeURIComponent(row.id), {method: 'DELETE'});
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error || 'Request failed (' + response.status + ')');
      } catch (error) {
        this.removeError = error instanceof TypeError ? 'Cannot reach the server' : error.message;
      }
      this.removing = null;
      this.removeBusy = false;
      await this.load();
    },
    weightStatus(row) {
      // Judged against the range set on the Habitat page as it is now; the record itself stores no status.
      const range = this.weightRange;
      if (!range || !Number.isFinite(row.weight_g)) return '';
      return row.weight_g < range.min ? 'Underweight' : row.weight_g > range.max ? 'Overweight' : 'In range';
    },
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
          return this.duration(row.duration_s) + ', pad ' + c(row.start_pad_c) + ' → ' + c(row.end_pad_c) + ' °C' + (Number.isFinite(row.air_c) ? ', air ' + c(row.air_c) + ' °C' : '') + (row.switches > 1 ? ', switched on ' + row.switches + ' times' : '');
      }
      return '';
    },
    csv() {
      const keys = [];
      const rows = this.table === 'weights' ? this.rows.map(row => ({...row, status: this.weightStatus(row)})) : this.rows;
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
      return '﻿' + lines.map(line => line.map(quote).join(',')).join('\r\n') + '\r\n';
    },
    exportCsv() {
      if (!this.rows.length || !this.loaded) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([this.csv()], {type: 'text/csv;charset=utf-8'}));
      link.download = 'hiding-' + this.loaded.table + '-' + this.fileTime(this.loaded.from) + '-' + this.fileTime(this.loaded.to) + '.csv';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
  },
  mounted() {
    this.load();
    fetch('/hiding-api/settings').then(response => response.ok ? response.json() : null).then(settings => {
      const range = settings?.weight_g;
      this.weightRange = Number.isFinite(range?.min) && Number.isFinite(range?.max) ? range : null;
    }).catch(() => {});
  }
};
</script>

<style>
.habitat-history{--ink:#1c1c1e;--muted:#62636a;--blue:#0068db;--border:#e4e4eb;--line:#e9e9ee;container-type:inline-size;padding:10px 14px 12px;background:#f2f2f7;color:var(--ink);font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums}
.habitat-history *,.habitat-history *::before,.habitat-history *::after{box-sizing:border-box}
.habitat-history h1,.habitat-history p{margin:0}
.habitat-history h1{font-size:26px;line-height:1.1;letter-spacing:-.04em;font-weight:670}
.habitat-history .page-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}
.habitat-history .page-heading p{margin-top:2px;color:var(--muted);font-size:12px}
.habitat-history a{flex:none;color:var(--blue)}
.habitat-history .hint{color:var(--muted);font-size:12px}
.habitat-history .invalid{color:#a13436;font-size:12px;font-weight:600}
.habitat-history .card{display:flex;flex-direction:column;gap:12px;min-width:0;padding:15px;border:1px solid var(--border);border-radius:16px;background:#fff;box-shadow:0 2px 4px #19193107}
.habitat-history .toolbar,.habitat-history .filters,.habitat-history .resolution{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.habitat-history .toolbar{justify-content:space-between}
.habitat-history .filters{align-items:flex-end}
.habitat-history .resolution{margin-left:auto}
.habitat-history label{display:block;min-width:0;color:#414248;font-size:12px}
.habitat-history button,.habitat-history input{font:inherit}
.habitat-history input{display:block;max-width:100%;margin-top:5px;padding:6px 8px;border:1px solid #dedee7;border-radius:7px;background:#fff;color:var(--ink)}
.habitat-history button{padding:8px 12px;border:0;border-radius:8px;background:#efeff3;color:var(--ink);font-weight:600;cursor:pointer}
.habitat-history button:disabled{opacity:.46;cursor:not-allowed}
.habitat-history button:focus-visible,.habitat-history input:focus-visible,.habitat-history .table-wrap:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.habitat-history .primary{background:#006fe8;color:#fff}
.habitat-history .small{padding:3px 10px;font-size:12px}
.habitat-history .danger{background:#fcebec;color:#a13436}
.habitat-history .actions{text-align:right}
.habitat-history .actions>*{margin-left:8px}
.habitat-history .confirming{min-width:230px;white-space:normal}
.habitat-history .confirming span{display:block;margin:0 0 6px;font-weight:600}
.habitat-history .segments{display:flex;max-width:100%;padding:3px;border-radius:8px;background:#efeff4}
.habitat-history .segments button{padding:6px 12px;background:transparent;color:var(--muted);font-size:13px;white-space:nowrap}
.habitat-history .segments .selected{background:#fff;color:var(--ink);box-shadow:0 1px 3px #19193122}
.habitat-history .state{display:grid;gap:10px;place-items:center;place-content:center;min-height:220px;border-radius:9px;background:#f5f5f7;color:var(--muted);text-align:center}
.habitat-history .table-wrap{max-height:max(260px,calc(100dvh - 330px));overflow:auto;border:1px solid var(--line);border-radius:10px;scrollbar-width:thin;scrollbar-color:#bdbdc8 #f0f0f4}
.habitat-history .table-wrap.stale{opacity:.55}
.habitat-history table{width:100%;border-collapse:collapse;font-size:13px}
.habitat-history th,.habitat-history td{padding:8px 12px;border-bottom:1px solid var(--line);text-align:left;white-space:nowrap}
.habitat-history th{position:sticky;top:0;z-index:1;background:#f7f7fa;color:var(--muted);font-size:12px;font-weight:650}
.habitat-history .numeric{text-align:right}
.habitat-history tbody tr:hover{background:#f5f8fd}
.habitat-history tbody tr:last-child td{border-bottom:0}
@container (max-width:660px){
  .habitat-history .toolbar>.segments{width:100%}
  .habitat-history .toolbar>.segments button{flex:1;padding-inline:4px}
  .habitat-history .toolbar>.primary{width:100%}
  .habitat-history .filters label{flex:1 1 150px}
  .habitat-history .filters input{width:100%;font-size:16px}
  .habitat-history .resolution{width:100%;margin-left:0}
}
</style>
