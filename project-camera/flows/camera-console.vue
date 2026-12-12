<template>
<div class="sd5531-cam" :style="frame">
  <div class="body">
    <section class="col lives" aria-label="Live view">
      <div class="scroll">
        <p class="note" v-if="notice">{{ notice }}</p>
        <article class="card cam" v-for="c in cams" :key="c.id">
          <header class="hd">
            <h2 class="name">{{ c.name }}</h2>
            <span class="pills">
              <span class="pill" :class="c.conn.cls"><i class="dot"></i>{{ c.conn.label }}</span>
              <span class="pill" :class="c.det.cls"><i class="dot"></i>{{ c.det.label }}</span>
            </span>
          </header>
          <div class="hd sub">
            <span class="live-tag" :class="{ on: c.liveSrc && !c.down && !isEdit(c) }"><i class="dot"></i>{{ isEdit(c) ? 'Still image · set detection area' : 'Live stream' }}</span>
            <button type="button" class="btn" v-if="!isEdit(c)" :disabled="!c.configured || c.down" @click="editRoi(c)">Set detection area</button>
          </div>
          <div class="live" :data-cam="c.id" :class="{ editing: isEdit(c), vacant: !c.configured }" :style="{ aspectRatio: c.aspect, '--ar': c.aspect }" @pointerdown="addPoint(c, $event)">
            <template v-if="c.configured">
              <iframe class="live-img" v-if="c.liveSrc && !c.down" :key="c.liveSrc" :srcdoc="liveDoc(c)" tabindex="-1" aria-hidden="true"
                      @pic="fitBox(c, $event.detail)" @gone="liveFailed(c)"></iframe>
              <svg class="overlay" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
                <g v-if="isEdit(c)">
                  <polygon class="draft" v-if="edit.pts.length >= 3" :points="pts(edit.pts)"></polygon>
                  <polyline class="draft" v-else :points="pts(edit.pts)"></polyline>
                  <ellipse v-for="(p, i) in edit.pts" :key="i" :cx="p[0]" :cy="p[1]" :rx="c.dot[0]" :ry="c.dot[1]"></ellipse>
                </g>
                <g v-else-if="!c.down">
                  <polygon class="roi" v-if="c.roi" :points="pts(c.roi)"></polygon>
                  <rect class="motion" v-if="c.box" :x="c.box[0]" :y="c.box[1]" :width="c.box[2] - c.box[0]" :height="c.box[3] - c.box[1]"></rect>
                  <polyline class="trail" v-if="trail(c)" :points="trail(c)"></polyline>
                  <rect class="gecko" v-if="c.gecko && c.gecko.box" :class="{ lost: c.gecko.state === 'lost' }" :x="c.gecko.box[0]" :y="c.gecko.box[1]"
                        :width="c.gecko.box[2] - c.gecko.box[0]" :height="c.gecko.box[3] - c.gecko.box[1]"></rect>
                </g>
              </svg>
              <div class="badge" v-if="c.recText && !isEdit(c)"><i class="dot"></i>{{ c.recText }}</div>
              <div class="off" v-if="c.down"><span>Camera unreachable</span></div>
              <div class="off" v-else-if="c.liveOff"><span>{{ c.liveMsg }}</span><button type="button" class="btn glass" @click="resume(c)">Resume</button></div>
            </template>
            <div class="vacant-in" v-else>
              <svg class="cam-gl" viewBox="0 0 28 28" aria-hidden="true"><rect x="3" y="8" width="15" height="12" rx="3"></rect><path d="M19 12.4l5.4-3.1v9.4L19 15.6z"></path></svg>
              <span>Not connected</span>
            </div>
          </div>
          <div class="roi-bar" v-if="isEdit(c)">
            <p class="hint">Click the 4 corners of the enclosure in order. Up to 12 points. <span class="err" v-if="edit.err" role="alert">{{ edit.err }}</span></p>
            <div class="roi-acts">
              <button type="button" class="btn" :disabled="!edit.pts.length" @click="edit.pts.pop()">Undo point</button>
              <button type="button" class="btn" :disabled="edit.busy" @click="clearRoi(c)">No area (whole picture)</button>
              <button type="button" class="btn" @click="editRoi(null)">Cancel</button>
              <button type="button" class="btn primary" :disabled="edit.pts.length < 3 || edit.busy" @click="sendRoi(c, edit.pts)">Save</button>
            </div>
          </div>
          <p class="keys" v-else-if="c.configured">
            <span><i class="k k-roi"></i>{{ c.roi ? `Detection area (${c.roi.length} points), outside ignored` : 'No detection area: whole picture, except date and name' }}</span>
            <span><i class="k k-motion"></i>Motion</span>
            <span><i class="k k-gecko"></i>Gecko and 1 min path</span>
          </p>
          <p class="keys" v-else>Not connected yet. Live view appears here once it is.</p>
        </article>
      </div>
    </section>

    <section class="col side">
      <div class="card console">
        <h2 class="sec">Console</h2>
        <div class="sys" role="group" aria-label="ROCK board status">
          <p class="muted" v-if="!board">{{ sys.failed ? 'Can’t read the board status. Retrying automatically.' : 'Reading board status…' }}</p>
          <template v-else>
            <dl class="temp" :class="board.level">
              <dt>CPU temp{{ board.limits }}</dt>
              <dd><b>{{ board.temp }}</b><span class="pill" :class="board.level" role="status" v-if="board.word"><i class="dot"></i>{{ board.word }}</span><svg class="spark" viewBox="0 0 1 1" preserveAspectRatio="none" role="img" aria-label="CPU temperature, last 5 minutes"><polyline :points="board.tempLine"></polyline></svg></dd>
            </dl>
            <dl class="rest">
              <div>
                <dt>CPU usage</dt>
                <dd><b>{{ board.cpu }}</b><svg class="spark" viewBox="0 0 1 1" preserveAspectRatio="none" role="img" aria-label="CPU usage, last 5 minutes"><polyline :points="board.cpuLine"></polyline></svg></dd>
              </div>
              <div><dt>Load</dt><dd :class="{ over: board.over }"><b>{{ board.load }}</b><span v-if="board.cores"> / {{ board.cores }} cores</span></dd></div>
              <div><dt>Memory</dt><dd><b>{{ board.mem }}</b></dd></div>
            </dl>
          </template>
        </div>
        <div class="seg" role="group" aria-label="Camera to control" v-if="cams.length > 1" :style="{ '--n': cams.length, '--i': targetIndex }">
          <i class="thumb"></i>
          <button type="button" v-for="c in cams" :key="c.id" :class="{ on: c.id === target }" :aria-pressed="c.id === target" @click="pick(c.id)">{{ c.name }}</button>
        </div>
        <div class="acts">
          <button type="button" class="act start" title="Start recording" :class="{ busy: busy === 'start' }" :disabled="!canAct || recRunning === true" @click="recorder('start')">
            <i class="spin" v-if="busy === 'start'"></i>
            <svg class="gl" v-else viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="7.5" fill="none" stroke="currentColor" stroke-width="1.6"></circle><circle cx="9" cy="9" r="4.4" fill="currentColor"></circle></svg>
            <span>{{ busy === 'start' ? 'Starting…' : 'Start' }}</span>
          </button>
          <button type="button" class="act stop" title="Stop recording" :class="{ busy: busy === 'stop' }" :disabled="!canAct || recRunning === false" @click="askStop">
            <i class="spin" v-if="busy === 'stop'"></i>
            <svg class="gl" v-else viewBox="0 0 18 18" aria-hidden="true"><rect x="3" y="3" width="12" height="12" rx="3.5" fill="currentColor"></rect></svg>
            <span>{{ busy === 'stop' ? 'Stopping…' : 'Stop' }}</span>
          </button>
          <button type="button" class="act stat" title="Recording status" :class="{ busy: busy === 'status' }" :disabled="!canAct" @click="showStatus">
            <i class="spin" v-if="busy === 'status'"></i>
            <svg class="gl" v-else viewBox="0 0 18 18" aria-hidden="true"><path d="M3 14V9.5M7 14V4M11 14V7.5M15 14v-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"></path></svg>
            <span>{{ busy === 'status' ? 'Reading…' : 'Status' }}</span>
          </button>
        </div>
        <p class="ctx">{{ stateLine }}</p>
        <p class="res" role="status" v-if="result" :class="{ bad: !result.ok }">{{ result.text }}<span v-if="result.detail">{{ result.detail }}</span></p>
        <div class="fold" :class="{ open: sumShown }">
          <div class="fold-in">
            <div class="sum" v-if="tcam">
              <div class="hd">
                <h3 class="cap">Recording status · {{ tcam.name }}</h3>
                <button type="button" class="x" aria-label="Hide recording status" @click="sumOpen = false">×</button>
              </div>
              <dl class="kv" v-if="sum">
                <template v-for="r in sum" :key="r[0]"><dt>{{ r[0] }}</dt><dd>{{ r[1] }}</dd></template>
              </dl>
              <p class="muted" v-else>{{ busy === 'status' ? 'Reading…' : 'Can’t read the recording status: camera unreachable.' }}</p>
            </div>
          </div>
        </div>
      </div>

      <h2 class="sec gap">Camera status</h2>
      <div class="scroll">
        <article class="card st" v-for="c in cams" :key="c.id">
          <header class="hd">
            <h3 class="name sm">{{ c.name }}</h3>
            <span class="pill" :class="c.badge.cls"><i class="dot"></i>{{ c.badge.label }}</span>
          </header>
          <p class="muted" v-if="!c.configured">Not connected yet. Status appears here once it is.</p>
          <template v-else>
            <dl class="kv">
              <dt>Gecko</dt><dd>{{ c.s.gecko }}</dd>
              <dt>Last motion</dt><dd>{{ lastMotion(c) }}</dd>
              <dt>Detection</dt><dd :class="{ hot: c.s.hot }">{{ c.s.verdict }}</dd>
              <template v-if="c.more">
                <dt>State</dt><dd>{{ c.s.state }}</dd>
                <dt>Started</dt><dd>{{ c.s.start }}</dd>
                <dt>Buffer</dt><dd>{{ c.s.ring }}</dd>
                <dt>Settings</dt><dd>{{ c.s.params }}</dd>
                <dt>Board time</dt><dd>{{ c.clock }}</dd>
              </template>
            </dl>
            <button type="button" class="link" :aria-expanded="c.more" @click="c.more = !c.more">{{ c.more ? 'Hide details' : 'Show details' }}</button>
            <p class="clock-warn" v-if="c.clockWarn">{{ c.clockWarn }}</p>
            <div class="gauge">
              <div class="gauge-hd"><span>Picture changed</span><span>{{ c.s.share }}</span></div>
              <div class="meter"><b :class="{ over: c.s.over }" :style="{ width: c.s.bar + '%' }"></b><i></i></div>
            </div>
          </template>
        </article>
      </div>
    </section>
  </div>

  <section class="card tl" aria-label="Recording timeline">
    <header class="hd">
      <h2 class="sec">Recording timeline</h2>
      <button type="button" class="btn tint" @click="openList">All clips<span class="count" v-if="clipCount">{{ clipCount }}</span></button>
      <div class="seg" role="group" aria-label="Time range" :style="{ '--n': ranges.length, '--i': spanIndex }">
        <i class="thumb"></i>
        <button type="button" v-for="r in ranges" :key="r.s" :class="{ on: r.s === span }" :aria-pressed="r.s === span" @click="setSpan(r.s)">{{ r.label }}</button>
      </div>
    </header>
    <div class="track">
      <div class="tags"><div class="lane-tag" v-for="c in cams" :key="c.id" :class="{ idle: !c.configured }" :title="c.name">{{ tag(c) }}</div></div>
      <div class="plot" ref="tl">
        <div class="tick" v-for="t in line.ticks" :key="t.t" :style="{ left: t.x + 'px' }"><span>{{ t.label }}</span></div>
        <div class="lane" v-for="l in line.lanes" :key="l.id" :class="{ idle: l.idle }">
          <span class="lane-note" v-if="l.idle">Not connected</span>
          <div class="scene" v-for="(s, i) in l.scenes" :key="i" :style="{ left: s.x + 'px' }" :title="s.title"></div>
          <div class="ev" v-for="e in l.evs" :key="e.id" :class="[e.cls, { sel: isSel(l.id, e.id) }]"
               :style="{ left: e.left + 'px', width: e.width + 'px' }" :title="e.title" @pointerdown="selectEvent(l.id, e.id)">
            <div class="pre" :style="{ width: e.preW + 'px' }"></div><div class="bar"></div>
            <div class="stamp" v-if="e.stamp" :class="{ end: e.atEnd }">{{ e.stamp }}</div>
          </div>
        </div>
        <div class="now" :style="{ left: line.now + 'px' }"></div>
      </div>
    </div>
    <p class="keys tl-keys">
      <span><i class="k k-pre"></i>Pre-roll</span>
      <span><i class="k k-ev"></i>Motion until still</span>
      <span><i class="k k-open"></i>Recording</span>
      <span><i class="k k-failed"></i>Failed / incomplete</span>
      <span><i class="k k-scene"></i>Scene change (not recorded)</span>
    </p>
  </section>

  <transition name="sd5531-veil">
    <div class="veil" v-if="sheet" ref="veil" tabindex="-1" @pointerdown.self="closeSheet" @keydown.esc="closeSheet">
      <div class="sheet" role="dialog" aria-modal="true" :aria-label="sheetTitle">
        <header class="sheet-hd">
          <button type="button" class="btn tint" v-if="sheet === 'clip' && fromList" @click="sheet = 'list'">‹ All clips</button>
          <h2 class="sec">{{ sheetTitle }}</h2>
          <button type="button" class="x" aria-label="Close" @click="closeSheet">×</button>
        </header>
        <div class="sheet-bd" v-if="sheet === 'list'">
          <table class="list" v-if="rows.length">
            <thead><tr><th>Camera</th><th>Motion start</th><th>Length</th><th class="hide-sm">Pre-roll</th><th class="hide-sm">Source</th><th>Status</th></tr></thead>
            <tbody>
              <tr class="row" v-for="e in rows" :key="e.cam + e.id" :class="{ sel: isSel(e.cam, e.id) }" tabindex="0"
                  @click="selectEvent(e.cam, e.id)" @keydown.enter="selectEvent(e.cam, e.id)">
                <td>{{ e.name }}</td><td>{{ e.start }}</td><td>{{ e.length }}</td>
                <td class="hide-sm">{{ e.pre }}</td><td class="hide-sm">{{ e.source }}</td>
                <td><span class="tag" :class="e.status">{{ e.statusText }}</span></td>
              </tr>
            </tbody>
          </table>
          <p class="muted" v-else>No saved clips yet.</p>
        </div>
        <div class="sheet-bd player" v-else-if="sel">
          <video v-if="sel.playable" :src="sel.url" controls playsinline preload="metadata"></video>
          <dl class="kv">
            <dt>Camera</dt><dd>{{ sel.name }}</dd>
            <dt>First motion</dt><dd>{{ sel.first }}</dd>
            <dt>Last motion</dt><dd>{{ sel.last }}</dd>
            <dt>Event end</dt><dd>{{ sel.end }}</dd>
            <dt>Clip</dt><dd>{{ sel.clip }}</dd>
            <dt>Pre-roll</dt><dd>{{ sel.pre }}</dd>
            <dt>Motions</dt><dd>{{ sel.motions }}</dd>
            <dt>Source</dt><dd>{{ sel.source }}</dd>
            <dt>Status</dt><dd>{{ sel.status }}</dd>
            <dt>File</dt>
            <dd v-if="!sel.file">—</dd>
            <dd v-else-if="sel.playable"><a class="file" :href="sel.url" target="_blank" rel="noopener" download>{{ sel.file }}</a></dd>
            <dd v-else>{{ sel.file }}<br><span class="muted">No longer on the ROCK</span></dd>
          </dl>
        </div>
        <div class="sheet-bd" v-else><p class="muted">This clip is no longer in the list.</p></div>
      </div>
    </div>
  </transition>

  <transition name="sd5531-veil">
    <div class="veil" v-if="ask" @keydown.esc="ask = null">
      <div class="alert" role="alertdialog" aria-modal="true" :aria-label="ask.title">
        <h2 class="alert-t">{{ ask.title }}</h2>
        <p class="alert-p">{{ ask.text }}</p>
        <div class="alert-acts">
          <button type="button" class="btn" ref="askCancel" @click="ask = null">Cancel</button>
          <button type="button" class="btn" :class="ask.danger ? 'danger' : 'primary'" @click="confirmAsk">{{ ask.ok }}</button>
        </div>
      </div>
    </div>
  </transition>
</div>
</template>

<script>
export default {
  data() {
    return {
      cams: [], notice: 'Connecting…', gone: false, boot: null, seer: null, off: null,
      sys: { d: null, failed: false, hist: [], timer: null, run: 0 },   // board strip: last /camera-api/system reply and 5 minutes of samples
      target: null, busy: '', result: null, sumOpen: false,   // console: selected camera, running action, its outcome
      edit: null,       // detection-area editor: { id, pts, err, busy } for one camera, or null
      ask: null,        // confirmation alert: { title, text, ok, danger, run }
      sheet: null, fromList: false, selected: null,   // sheet: 'list' | 'clip'; selected: { cam, id }
      span: 3600, line: { ticks: [], lanes: [], now: 0 },
      ranges: [{ s: 600, label: '10 min' }, { s: 3600, label: '1 hour' }, { s: 21600, label: '6 hours' }, { s: 86400, label: '24 hours' }],
      SOURCE: { gecko: 'Gecko moved', motion: 'Picture changed', manual: 'Manual' },
      STATUS: { ok: 'Saved', partial: 'Incomplete', failed: 'Failed' },
      ERR: { 'camera not configured': 'camera not connected yet', 'unknown camera': 'no such camera' },   // other errors read well as the backend words them
      VERDICT: { still: 'Still', small: 'Change too small (noise)', pending: 'Change seen, checking if it lasts…', motion: 'Motion detected',
                 large: 'Change too large (ignored)', scene: 'Scene change (whole picture changed)', settling: 'Settling after a scene change' }
    }
  },
  computed: {
    frame() { return this.off == null ? null : { '--sd-off': this.off + 'px' } },
    active() { return this.cams.filter(c => c.configured) },
    // Board strip. A field the board could not read is null and shows "—".
    board() {
      const d = this.sys.d
      if (!d) return null
      const n = (v, unit) => Number.isFinite(v) ? v.toFixed(1) + unit : '—'
      const t = d.temp_c, th = d.temp_throttle_c, load = (d.load || [])[0]
      // Hot from 90 °C, or within 10 °C of the temperature where the board starts to throttle.
      const level = !Number.isFinite(t) ? '' : t >= 90 || (Number.isFinite(th) && t >= th - 10) ? 'bad' : t >= 75 ? 'warn' : 'ok'
      return {
        level, word: { ok: 'Normal', warn: 'High', bad: 'Too hot' }[level],
        temp: n(t, ' °C'), cpu: n(d.cpu_percent, '%'), mem: n(d.mem_percent, '%'),
        load: Number.isFinite(load) ? load.toFixed(2) : '—', cores: d.cores, over: d.cores > 0 && load >= d.cores,
        limits: [[th, 'throttle'], [d.temp_critical_c, 'shutdown']].filter(l => Number.isFinite(l[0])).map(l => ` · ${l[0]} °C ${l[1]}`).join(''),
        tempLine: this.spark('temp', 10), cpuLine: this.spark('cpu', 50)
      }
    },
    tcam() { return this.cams.find(c => c.id === this.target) || null },
    targetIndex() { return Math.max(0, this.cams.findIndex(c => c.id === this.target)) },
    spanIndex() { return this.ranges.findIndex(r => r.s === this.span) },
    canAct() { return !!this.tcam && this.tcam.configured && !this.busy },
    // Is the selected camera's recorder running: true / false / null (unknown, both buttons stay usable).
    // The summary decides; a fresh status only fills in while there is no summary.
    recRunning() {
      const c = this.tcam
      if (!c || c.down) return null
      if (c.summary && !c.sumFail) return !!(c.summary.recorder || {}).running
      return c.fresh ? true : null
    },
    sumShown() { return this.sumOpen && !!this.tcam && this.tcam.configured },
    clipCount() { return this.cams.reduce((n, c) => n + c.events.length, 0) },
    stateLine() {
      const c = this.tcam
      if (!c) return ''
      if (!c.configured) return `${c.name} is not connected yet, so it can’t be controlled.`
      if (this.busy === 'stop') return 'Stopping and saving the current clip. This can take up to 30 s…'
      if (this.busy === 'start') return 'Starting the recorder…'
      if (c.down) return `${c.name} is unreachable.`
      const p = c.summary && c.summary.recorder
      if (!p) return `Controlling ${c.name}`
      return p.running ? `${c.name} recorder is running${p.since ? `, started ${this.day(p.since)} ${this.hms(p.since).slice(0, 5)}` : ''}.`
        : `${c.name} recorder is stopped. Live view is still available.`
    },
    // What `gecko_rock.py status` prints, for the selected camera.
    sum() {
      const c = this.tcam, m = c && !c.sumFail && c.summary
      if (!m) return null
      const p = m.recorder || {}, d = m.disk || {}, db = m.database || {}, gb = b => (b / 2 ** 30).toFixed(0)
      const up = p.running && p.since ? ` (up ${this.secs(Math.max(0, Date.now() / 1000 + c.offset - p.since))})` : ''
      return [
        ['Recorder', !p.running ? 'Stopped (live view still available)' : p.fresh ? `Running (PID ${p.pid})` : `PID ${p.pid} is not updating its status`],
        ['Started', p.since ? `${this.day(p.since)} ${this.hms(p.since)}${up}` : '—'],
        ['Gecko', c.s.gecko],
        ['Recording', c.recording ? `Yes, ${c.recText.replace('Recording ', '')} so far` : 'No'],
        ['Disk', `${gb(d.free_bytes)} GB free of ${gb(d.total_bytes)} GB · ${d.clips} clips`],
        ['Database', `camera_events ${db.events_synced} synced · camera_live ${db.live_written} written`]
      ]
    },
    rows() {
      const out = []
      for (const c of this.cams) for (const e of c.events) out.push({
        cam: c.id, name: c.name, id: e.event_id, t: e.first_motion,
        start: `${this.day(e.first_motion)} ${this.hms(e.first_motion)}`,
        length: this.secs(e.duration_s), pre: this.secs(e.actual_pre_roll_s), source: this.sourceText(e),
        status: e.status, statusText: this.STATUS[e.status] || e.status
      })
      return out.sort((a, b) => b.t - a.t)
    },
    sel() {
      const k = this.selected, c = k && this.cam(k.cam), e = c && c.events.find(x => x.event_id === k.id)
      if (!e) return null
      return {
        name: c.name, file: e.file, playable: !!e.file && e.on_board !== false, url: c.base + '/clips/' + e.file,
        first: `${this.day(e.first_motion)} ${this.hms(e.first_motion)}`,
        last: this.hms(e.last_motion),
        end: `${this.hms(e.event_end)} (still for ${e.still_s} s)`,
        clip: e.clip_window ? this.hms(e.clip_window[0]) + ' – ' + this.hms(e.clip_window[1]) : '—',
        pre: this.secs(e.actual_pre_roll_s), motions: (e.motions || []).length, source: this.sourceText(e),
        status: (this.STATUS[e.status] || e.status) + (e.failure ? ': ' + e.failure : '')
      }
    },
    sheetTitle() {
      if (this.sheet === 'list') return 'Saved clips'
      return this.sel ? `${this.sel.name} · ${this.sel.first}` : 'Clip'
    }
  },
  watch: {
    // Move focus into the layer that just opened, so Esc and Tab act on it.
    sheet(v) { if (v) this.$nextTick(() => this.$refs.veil && this.$refs.veil.focus()) },
    ask(v) { if (v) this.$nextTick(() => this.$refs.askCancel && this.$refs.askCancel.focus()) }
  },
  methods: {
    pad(n) { return String(n).padStart(2, '0') },
    hms(t) { const d = new Date(t * 1000); return `${this.pad(d.getHours())}:${this.pad(d.getMinutes())}:${this.pad(d.getSeconds())}` },
    day(t) { const d = new Date(t * 1000); return `${d.getDate()} ${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.getMonth()]}` },
    secs(s) {
      if (s == null) return '—'
      if (s < 60) return `${s.toFixed(1)} s`
      return s < 3600 ? `${Math.floor(s / 60)} min ${Math.floor(s % 60)} s` : `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min`
    },
    ago(now, t) { return this.secs(Math.max(0, now - t)) },
    where(g) { return `(${Math.round(g.x * 100)}%, ${Math.round(g.y * 100)}%)` },
    pts(p) { return p.map(([x, y]) => `${x},${y}`).join(' ') },
    tag(c) { const m = /(\d+)\s*$/.exec(c.name); return m ? m[1] : c.name },   // "IP camera 01" → "01" for the lane labels
    cam(id) { return this.cams.find(c => c.id === id) },
    isEdit(c) { return !!this.edit && this.edit.id === c.id },
    isSel(cam, id) { const k = this.selected; return !!k && k.cam === cam && k.id === id },
    trail(c) { const g = c.gecko; return g && g.box && g.trail && g.trail.length > 1 ? this.pts(g.trail) : '' },
    sourceText(e) { return (e.source || '').split(',').map(s => this.SOURCE[s] || s).join(', ') },
    lastMotion(c) {
      if (c.s.last !== '—' || !c.events.length) return c.s.last
      const t = c.events[0].last_motion   // newest saved clip, when nothing is being recorded
      return `${this.day(t)} ${this.hms(t)}`
    },
    geckoText(g, now) {
      if (!g) return '—'
      if (g.state === 'learning') return `Building the background picture. Keep the scene still (${Math.round((g.progress || 0) * 100)}%)`
      if (g.state === 'searching') return 'Not locked: waiting for its first move'
      const re = g.learning ? '; relearning background, locked by appearance' : ''
      if (g.state === 'moving') return `Moving at ${this.where(g)}${re}`
      if (g.state === 'still') return `Still at ${this.where(g)} for ${this.ago(now, g.still_since ?? g.last_seen)}, confirmed ${this.ago(now, g.last_confirmed)} ago${re}`
      if (g.state === 'lost') return `Lost: last seen at ${this.where(g)}, ${this.ago(now, g.last_seen)} ago`
      return g.state
    },
    blank(state) {
      return { state, start: '—', last: '—', ring: '—', params: '—', gecko: '—', verdict: '—', hot: false, share: '—', bar: 0, over: false }
    },
    // Live view, snapshots and clips load straight from the camera's page on the board, so reach it
    // by the host this dashboard was opened with (lab address or Tailscale) and keep only its port.
    sameHost(base) {
      if (!base) return base
      try { const u = new URL(base); u.hostname = window.location.hostname; return u.origin } catch (e) { return base }
    },
    newCam(c) {
      const on = !!c.configured && !!c.base
      return {
        id: c.id, name: c.name || c.id, configured: on, base: this.sameHost((c.base || '').replace(/\/+$/, '')),
        down: false, fresh: false, timer: null, eventsDue: 0, summaryDue: 0,
        conn: { cls: '', label: on ? 'Connecting…' : 'Not connected' }, det: { cls: '', label: 'Motion detection' },
        badge: { cls: '', label: on ? 'Connecting…' : 'Not connected' },
        clock: '—', clockWarn: '', recText: '', recording: false, s: this.blank('—'), more: false,
        rec: null, offset: 0, roi: null, box: null, gecko: null,
        events: [], scenes: [], summary: null, sumFail: false,
        liveSrc: null, liveOff: false, liveMsg: '', seen: false, aspect: '16 / 9', dot: [0.01, 0.01]
      }
    },

    timeout(ms) { return AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined },
    async getJson(path) {
      const res = await fetch(path, { cache: 'no-store', signal: this.timeout(8000) })
      if (!res.ok) throw new Error(path + ' ' + res.status)
      return res.json()
    },
    async postJson(path, body, ms) {
      const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify(body), signal: this.timeout(ms) })
      return { ok: res.ok, status: res.status, body: await res.json().catch(() => ({})) }
    },
    async loadCams() {
      let list
      try { list = await this.getJson('/camera-api/cameras') } catch (e) {
        if (this.gone) return
        this.notice = 'Can’t read the camera list. Retrying in 10 s…'
        this.boot = setTimeout(this.loadCams, 10000)
        return
      }
      if (this.gone) return
      this.cams = list.map(this.newCam)
      this.notice = list.length ? '' : 'No cameras are set up yet.'
      this.target = list.length ? list[0].id : null
      await this.$nextTick()
      this.fit(); this.drawTimeline()
      // The observer reports each picture box once at the start, which opens the streams that are on screen.
      this.seer = new IntersectionObserver(this.onSeen)
      for (const el of this.$el && this.$el.querySelectorAll ? this.$el.querySelectorAll('.live:not(.vacant)') : []) this.seer.observe(el)
      for (const c of this.active) this.tick(c)
    },
    // One loop per configured camera: 1 s while it answers, 10 s after a failure,
    // so a camera that is off does not fill the shared Node-RED log.
    async tick(c) {
      const started = Date.now()
      let ok = false
      try {
        ok = await this.pollStatus(c)
        if (ok && started >= c.eventsDue) c.eventsDue = started + (await this.pollEvents(c) ? 3000 : 10000)
        if (ok && started >= c.summaryDue) c.summaryDue = started + (await this.pollSummary(c) ? 5000 : 10000)
        if (!this.gone) this.drawTimeline()
      } catch (e) { ok = false; console.error(e) }   // an unexpected reply must not end the loop
      if (this.gone) return
      c.timer = setTimeout(() => this.tick(c), ok ? Math.max(0, 1000 - (Date.now() - started)) : 10000)
    },
    async pollStatus(c) {
      let r
      try { r = await this.getJson(`/camera-api/${c.id}/status`) } catch (e) {
        c.down = true; c.fresh = false; c.recText = ''; c.clockWarn = ''; c.recording = false; c.box = null; c.s = this.blank('Camera unreachable')
        c.conn = c.badge = { cls: 'bad', label: 'Camera unreachable' }; c.det = { cls: '', label: 'Motion detection' }
        return false
      }
      if (this.gone) return false
      // The stream died with the connection; reopen it once the camera is back.
      if (c.down && !document.hidden) { c.down = false; this.resume(c) }
      c.down = false
      c.offset = r.board_time - Date.now() / 1000
      const st = c.rec = r.recorder
      c.clock = this.hms(r.board_time)
      c.clockWarn = Math.abs(c.offset) > 2
        ? `Board clock differs from this computer by ${c.offset.toFixed(1)} s. Recorded times may be off; set the clock first.` : ''
      c.fresh = !!st && r.board_time - st.t < 5
      if (!c.fresh) {
        c.conn = { cls: 'ok', label: 'Camera connected' }; c.det = { cls: 'bad', label: 'Detection not running' }
        c.badge = { cls: 'warn', label: 'Recorder not running' }
        c.recText = ''; c.recording = false; c.box = null; c.gecko = null; c.s = this.blank('Recorder not running')
        return true
      }
      const s = c.s, ev = st.open_event
      c.conn = st.segmenter_alive ? { cls: 'ok', label: 'Camera connected' } : { cls: 'bad', label: 'Buffer stopped' }
      c.det = { cls: st.detector_alive ? 'ok' : 'bad',
                label: !st.detector_enabled ? 'Detection off' : st.detector_alive ? 'Motion detection' : 'Detection stopped' }
      c.badge = ev ? { cls: 'rec', label: 'Recording' } : { cls: 'ok', label: st.pending_events ? 'Saving clip' : 'Waiting for motion' }
      c.recording = !!ev
      c.recText = ev ? 'Recording ' + this.secs(r.board_time - ev.first_motion + st.pre_roll_s) : ''
      s.state = ev ? `Recording (ends after ${st.still_s} s still)` : st.pending_events ? 'Saving clip' : 'Waiting for motion'
      s.start = ev ? this.hms(ev.first_motion) : '—'
      s.last = ev ? `${this.hms(ev.last_motion)} (${this.secs(r.board_time - ev.last_motion)} ago)` : '—'
      s.ring = `Last ${this.secs(st.ring_seconds)}`
      s.params = `${st.trigger === 'gecko' ? 'Records when the gecko moves' : 'Records on any motion'} · pre-roll ${st.pre_roll_s} s · ends after ${st.still_s} s still`
      const d = st.detector && r.board_time - st.detector.at < 3 ? st.detector : null
      const th = st.global_fraction
      s.verdict = d ? (this.VERDICT[d.label] || d.label) : '—'
      s.hot = !!d && d.label === 'motion'
      s.share = d ? `${(d.global_share * 100).toFixed(1)}% (scene change at ≥ ${(th * 100).toFixed(0)}%)` : '—'
      s.bar = d ? Math.min(100, d.global_share / (th * 2) * 100) : 0
      s.over = !!d && d.global_share >= th
      c.roi = st.roi; c.box = d && d.label === 'motion' ? d.box : null
      c.gecko = st.tracker; s.gecko = this.geckoText(st.tracker, r.board_time)
      this.fitBox(c)
      return true
    },
    async pollEvents(c) {
      try {
        const list = await this.getJson(`/camera-api/${c.id}/events`)
        const key = l => JSON.stringify(l.map(e => [e.event_id, e.on_board]))
        if (key(list) !== key(c.events)) c.events = Object.freeze(list)
        c.scenes = Object.freeze(await this.getJson(`/camera-api/${c.id}/scenes`))
        return true
      } catch (e) { return false }   // status poll reports connection problems
    },
    async pollSummary(c) {
      try { c.summary = Object.freeze(await this.getJson(`/camera-api/${c.id}/summary`)); c.sumFail = false } catch (e) { c.sumFail = true }
      return !c.sumFail
    },
    // Board metrics: every 5 s while the tab is visible, 15 s after a failure.
    // `run` retires a request that a newer call replaced, so hiding and showing the tab never leaves two loops.
    async pollSys() {
      const s = this.sys, run = ++s.run
      clearTimeout(s.timer)
      let d
      try { d = await this.getJson('/camera-api/system') } catch (e) { d = null }
      if (this.gone || run !== s.run) return
      s.d = d && Object.freeze(d); s.failed = !d
      const at = Date.now()
      if (d) s.hist = Object.freeze([...s.hist.filter(h => h.at > at - 300000), { at, temp: d.temp_c, cpu: d.cpu_percent }])
      if (!document.hidden) s.timer = setTimeout(this.pollSys, d ? 5000 : 15000)
    },
    // One metric over the samples kept (5 minutes at most) as points in a 1 × 1 box.
    // The height covers at least `span` units, so a steady reading draws a flat line and not its noise.
    spark(key, span) {
      const all = this.sys.hist, h = all.filter(s => Number.isFinite(s[key]))
      if (h.length < 2 || h[h.length - 1] !== all[all.length - 1]) return ''   // no trend beside a reading that is missing now
      const v = h.map(s => s[key]), lo = Math.min(...v), hi = Math.max(...v), range = Math.max(span, hi - lo), t0 = h[0].at
      return this.pts(h.map(s => [(s.at - t0) / (h[h.length - 1].at - t0), .5 - (s[key] - (lo + hi) / 2) / range]))
    },

    // ---- console: the three gecko_rock.py commands for the selected camera
    pick(id) { this.target = id; this.result = null },
    askStop() {
      const c = this.tcam
      this.ask = { title: 'Stop recording?', ok: 'Stop recording', danger: true, run: () => this.recorder('stop'),
                   text: `${c.name} stops recording. The current clip is saved as incomplete. Live view stays on.` }
    },
    confirmAsk() { const run = this.ask.run; this.ask = null; run() },
    async recorder(action) {
      const c = this.tcam
      if (!this.canAct) return
      this.busy = action; this.result = null
      let out
      try {
        const r = await this.postJson(`/camera-api/${c.id}/recorder`, { action }, 40000), b = r.body
        if (!r.ok) out = { ok: false, text: 'Not done: ' + (this.ERR[b.error] || b.error || 'HTTP ' + r.status) }
        else if (action === 'start') out = { ok: !!b.running, text: !b.running ? 'The recorder did not start.' : b.changed ? 'Recording started.' : 'The recorder was already running.' }
        else out = { ok: !b.running, text: b.running ? 'The recorder is still running.' : b.changed ? 'Recording stopped. Live view keeps running.' : 'The recorder was not running.' }
        if (r.ok && !out.ok && b.message) out.detail = b.message
      } catch (e) { out = { ok: false, text: 'Not done: camera unreachable.' } }
      await this.pollSummary(c)   // the buttons come back already matching the new state
      if (this.gone) return
      this.busy = ''; this.result = out
    },
    async showStatus() {
      const c = this.tcam
      if (!this.canAct) return
      this.sumOpen = true; this.busy = 'status'; this.result = null
      await this.pollSummary(c)
      this.busy = ''
    },

    // ---- detection area overlay and editor. Coordinates are fractions of the picture.
    // The live box takes the picture's aspect ratio, so the SVG covers exactly the picture.
    fitBox(c, pic) {   // pic: the <img> inside the live frame, when a picture has just arrived
      if (pic && pic.naturalWidth) {
        const shape = `${pic.naturalWidth} / ${pic.naturalHeight}`
        // Cameras whose stream has not opened yet (off screen) take this shape too, so their box does not shift when it opens.
        for (const o of this.active) if (o === c || o.aspect === '16 / 9') o.aspect = shape
      }
      const box = this.$el && this.$el.querySelector ? this.$el.querySelector(`.live[data-cam="${c.id}"]`) : null
      if (box) c.dot = [5 / (box.clientWidth || 1), 5 / (box.clientHeight || 1)]
    },
    editRoi(c) {   // null leaves the editor
      const was = this.edit && this.cam(this.edit.id)
      this.edit = c ? { id: c.id, pts: [], err: '', busy: false } : null
      if (was && was !== c) this.resume(was)
      if (c) this.resume(c)
    },
    addPoint(c, e) {
      if (!this.isEdit(c) || this.edit.pts.length >= 12 || e.target.closest('button')) return
      const r = e.currentTarget.getBoundingClientRect()
      const f = v => Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000
      this.edit.pts.push([f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)])
    },
    clearRoi(c) {
      this.ask = { title: 'Remove the detection area?', text: 'Without an area, the whole picture is checked.', ok: 'Remove area', run: () => this.sendRoi(c, null) }
    },
    async sendRoi(c, points) {
      const ed = this.edit
      if (ed) { ed.busy = true; ed.err = '' }
      let err
      try {
        const r = await this.postJson(`/camera-api/${c.id}/roi`, { points }, 8000)
        if (r.ok) { c.roi = r.body.points || null; if (this.isEdit(c)) this.editRoi(null); return }
        err = 'Not saved: ' + (this.ERR[r.body.error] || r.body.error || 'HTTP ' + r.status)
      } catch (e) { err = 'Not saved: camera unreachable' }
      if (ed) { ed.busy = false; ed.err = err }
    },

    // Live view: hold a stream only while the tab is visible and its picture is on screen, so the board can stop encoding the rest.
    resume(c) {   // a still snapshot while its area is being edited, the stream while on screen, nothing otherwise
      const edit = this.isEdit(c)
      c.liveSrc = edit || c.seen ? c.base + (edit ? '/snapshot.jpg?' : '/live.mjpg?') + Date.now() : null; c.liveOff = false
    },
    // The picture sits in a small document of its own: Safari ends an <img> stream only when its document goes,
    // not when src is cleared, so every pause would leave one more stream open on the board.
    liveDoc(c) {
      const src = c.liveSrc.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
      return `<!doctype html><body style="margin:0;overflow:hidden"><img alt="" style="display:block;width:100vw;height:100vh;object-fit:contain" src="${src}" `
        + `onload="frameElement.dispatchEvent(new parent.CustomEvent('pic',{detail:this}))" onerror="frameElement.dispatchEvent(new parent.Event('gone'))">`
    },
    onSeen(entries) {
      for (const e of entries) {
        const c = this.cam(e.target.dataset.cam)
        c.seen = e.isIntersecting
        // The snapshot under an area being drawn stays as it is; it holds no connection.
        if (!this.isEdit(c) && (!c.seen || (!document.hidden && !c.down))) this.resume(c)
      }
    },
    pauseLive(c, why) { c.liveSrc = null; c.liveOff = true; c.liveMsg = why },
    liveFailed(c) { if (!this.gone && c.liveSrc) this.pauseLive(c, 'Live view interrupted') },
    onVisibility() {
      for (const c of this.active) {
        if (document.hidden) this.pauseLive(c, 'Live view paused')
        else if (!c.down) this.resume(c)
      }
      if (document.hidden) clearTimeout(this.sys.timer); else this.pollSys()
    },

    setSpan(s) { this.span = s; this.drawTimeline() },
    drawTimeline() {
      const el = this.$refs.tl
      if (!el) return
      const w = el.clientWidth, span = this.span, wall = Date.now() / 1000
      // The axis uses the first camera's clock; every lane is placed by its own, so "now" is the right edge for all.
      const axis = wall + (this.active.length ? this.active[0].offset : 0), a0 = axis - span
      const step = [60, 300, 600, 1800, 3600, 7200, 21600].find(s => span / s <= 8) || 21600
      const ticks = []
      for (let t = Math.ceil(a0 / step) * step; t < axis; t += step)
        ticks.push({ t, x: (t - a0) / span * w, label: (span > 43200 ? this.day(t) + ' ' : '') + this.hms(t).slice(0, 5) })
      const lanes = this.cams.map(c => {
        if (!c.configured) return { id: c.id, idle: true, scenes: [], evs: [] }
        const now = wall + c.offset, t0 = now - span, x = t => (t - t0) / span * w
        const scenes = c.scenes.filter(s => s.t >= t0).map(s => ({ x: x(s.t),
          title: `${c.name} · ${this.hms(s.t)} scene change: ${Math.round(s.global_share * 100)}% of the picture changed at once, not recorded` }))
        const shown = c.events.map(e => ({ id: e.event_id, a: e.first_motion, b: e.event_end, pre: e.actual_pre_roll_s ?? e.pre_roll_s,
                                           cls: e.status === 'ok' ? '' : 'failed' }))
        const open = c.recording && c.rec.open_event
        if (open) shown.push({ id: open.event_id, a: open.first_motion, b: now, pre: c.rec.pre_roll_s, cls: 'open' })
        shown.sort((p, q) => q.a - p.a)   // newest first, so the newest markers keep their labels
        const evs = []
        let freeRight = Infinity   // labels already placed occupy everything right of this x
        for (const e of shown) {
          if (e.b < t0) continue
          const left = x(e.a), width = Math.max(4, x(e.b) - left), preW = Math.max(0, x(e.a) - x(e.a - e.pre))
          // Label is about 56 px wide: left-aligned on the marker, or right-aligned at the right edge.
          const atEnd = left > w - 70, x0 = atEnd ? Math.min(left + width, w) - 64 : left
          const showStamp = x0 + 68 < freeRight   // skip labels that would overlap a newer one
          if (showStamp) freeRight = x0
          const note = e.cls === 'open' ? ' (recording now, playable when it ends)' : e.cls === 'failed' ? ' (failed / incomplete)' : ''
          evs.push({ id: e.id, cls: e.cls, left, width, preW, atEnd, stamp: showStamp ? this.hms(e.a) : '',
                     title: `${c.name} · ${this.hms(e.a)} motion detected${note}` })
        }
        return { id: c.id, scenes, evs }
      })
      this.line = { ticks, lanes, now: w - 2 }
    },
    selectEvent(camId, id) {
      const c = this.cam(camId)
      if (!c || !c.events.some(e => e.event_id === id)) return   // the open event has no clip yet
      this.fromList = this.sheet === 'list'
      this.selected = { cam: camId, id }; this.sheet = 'clip'
    },
    openList() { this.fromList = false; this.sheet = 'list' },
    closeSheet() { this.sheet = null },

    // Fill the viewport below the Dashboard header: own top offset plus the padding of every wrapper below us.
    fit() {
      const el = this.$el
      if (!el || !el.offsetParent) return
      let off = 0
      for (let n = el; n; n = n.offsetParent) off += n.offsetTop
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        const cs = getComputedStyle(p)
        off += (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.marginBottom) || 0) + (parseFloat(cs.borderBottomWidth) || 0)
      }
      this.off = off < window.innerHeight / 2 ? Math.ceil(off) : null   // implausible measurement: keep the CSS default
    },
    onResize() {
      this.fit()
      this.$nextTick(() => { if (this.gone) return; for (const c of this.active) this.fitBox(c); this.drawTimeline() })
    },

    teardown() {
      this.gone = true
      clearTimeout(this.boot); clearTimeout(this.sys.timer)
      for (const c of this.cams) clearTimeout(c.timer)
      document.removeEventListener('visibilitychange', this.onVisibility)
      if (this.seer) this.seer.disconnect()
      window.removeEventListener('resize', this.onResize)
      // Leaving the page must end the MJPEG requests, or the boards keep encoding for nobody.
      const frames = this.$el && this.$el.querySelectorAll ? this.$el.querySelectorAll('.live-img') : []
      for (const f of frames) f.remove()
    }
  },
  mounted() {
    document.addEventListener('visibilitychange', this.onVisibility)
    window.addEventListener('resize', this.onResize)
    this.fit()
    this.loadCams()
    if (!document.hidden) this.pollSys()
  },
  // ui-template only supports unmounted() for teardown; $el is still reachable here.
  unmounted() { this.teardown() }
}
</script>

<style>
/* Light colours only: the Dashboard page is light whatever the OS setting is.
   The component fills the viewport below the Dashboard header (--sd-off is measured in fit()):
   live views and camera status scroll on their own, the timeline stays pinned at the bottom. */
.sd5531-cam {
  --bg: #f5f5f7; --card: #ffffff; --ink: #1d1d1f; --ink2: #6e6e73; --hair: rgba(0, 0, 0, .08);
  --fill: rgba(118, 118, 128, .12); --fill2: rgba(118, 118, 128, .22);
  --blue: #0071e3; --red: #ff3b30; --red-ink: #c4221a; --green: #34c759; --orange: #ff9500; --orange-ink: #a15200;
  --ease: cubic-bezier(.32, .72, 0, 1);
  position: relative; box-sizing: border-box; width: 100%; min-height: 540px;
  height: calc(100vh - var(--sd-off, 124px)); height: calc(100dvh - var(--sd-off, 124px));
  display: grid; grid-template-rows: minmax(0, 1fr) auto; gap: 12px; padding: 12px;
  border-radius: 20px; overflow: hidden; background: var(--bg); color: var(--ink); text-align: left;
  font: 400 .875rem/1.45 -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Helvetica Neue", "Microsoft YaHei", sans-serif;
  -webkit-font-smoothing: antialiased;
}
.sd5531-cam .body { min-height: 0; display: grid; gap: 12px; grid-template-columns: auto minmax(320px, 1fr); container-type: size; }
/* The live column is as wide as the 16:9 picture that fits its height (see .lives .live below; 104px is the same chrome measured
   against this column), plus the card padding; the console column takes the rest, at least 320px. */
.sd5531-cam .lives { width: min(calc((100cqh - 104px) * 16 / 9 + 28px), calc(100cqw - 332px)); }
.sd5531-cam .col { min-width: 0; min-height: 0; display: flex; flex-direction: column; }
/* Scroll edges fade out instead of ending at a hard line; the padding keeps resting content clear of the fade. */
.sd5531-cam .scroll { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin;
                      display: flex; flex-direction: column; gap: 12px; padding: 10px 2px; margin: 0 -2px -10px;
                      -webkit-mask-image: linear-gradient(transparent, #000 10px, #000 calc(100% - 10px), transparent);
                      mask-image: linear-gradient(transparent, #000 10px, #000 calc(100% - 10px), transparent); }
.sd5531-cam .lives .scroll { margin-top: -10px; container-type: size; }
.sd5531-cam .side .scroll { min-height: 120px; }   /* an open status panel shrinks the console, not this list */
.sd5531-cam .card { box-sizing: border-box; min-width: 0; flex: none; margin: 0; padding: 14px; border-radius: 16px;
                    background: var(--card); box-shadow: 0 0 0 .5px rgba(0, 0, 0, .06), 0 1px 3px rgba(0, 0, 0, .05); }
.sd5531-cam .note { margin: 0; padding: 14px; color: var(--ink2); }

/* ---- type */
.sd5531-cam .name { margin: 0; font-size: 1.0625rem; line-height: 1.3; font-weight: 600; letter-spacing: -.01em; }
.sd5531-cam .name.sm { font-size: .9375rem; }
.sd5531-cam .sec { margin: 0; font-size: 1.0625rem; line-height: 1.3; font-weight: 600; letter-spacing: -.01em; }
.sd5531-cam .sec.gap { margin: 16px 4px 0; }
.sd5531-cam .cap { margin: 0; font-size: .75rem; line-height: 1.3; font-weight: 600; color: var(--ink2); }
.sd5531-cam .muted { margin: 0; color: var(--ink2); }
.sd5531-cam .hot { color: var(--red-ink); font-weight: 600; }
.sd5531-cam .clock-warn { margin: 10px 0 0; font-size: .75rem; color: var(--orange-ink); }
.sd5531-cam .hd { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
.sd5531-cam .hd.sub { margin: 10px 0 8px; min-height: 30px; }

/* ---- pills */
.sd5531-cam .pills { display: flex; flex-wrap: wrap; gap: 6px; }
.sd5531-cam .pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 8px; border-radius: 999px;
                    background: var(--fill); color: var(--ink2); font-size: .75rem; line-height: 1.4; font-weight: 500; white-space: nowrap; }
.sd5531-cam .dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: #aeaeb2; }
.sd5531-cam .pill.ok .dot { background: var(--green); }
.sd5531-cam .pill.warn .dot { background: var(--orange); }
.sd5531-cam .pill.bad, .sd5531-cam .pill.rec { color: var(--red-ink); }
.sd5531-cam .pill.bad .dot, .sd5531-cam .pill.rec .dot { background: var(--red); }
.sd5531-cam .pill.rec .dot, .sd5531-cam .badge .dot { animation: sd5531-cam-blink 1s ease-in-out infinite; }
@keyframes sd5531-cam-blink { 50% { opacity: .25; } }
@keyframes sd5531-cam-spin { to { transform: rotate(360deg); } }
.sd5531-cam .live-tag { display: inline-flex; align-items: center; gap: 6px; font-size: .75rem; font-weight: 600; color: var(--ink2); letter-spacing: .01em; }
.sd5531-cam .live-tag.on .dot { background: var(--green); }

/* ---- board strip: top of the console card, label over value. The temperature has the first row,
   the other three readings share the row below it. */
.sd5531-cam .sys { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 24px; min-height: 56px; margin-top: 8px; padding-bottom: 12px;
                   border-bottom: .5px solid var(--hair); font-variant-numeric: tabular-nums; }
.sd5531-cam .sys .muted { align-self: center; font-size: .8125rem; }
.sd5531-cam .sys dl { margin: 0; }
.sd5531-cam .sys .temp { flex: 1 0 auto; }
.sd5531-cam .sys .rest { flex: 1 1 100%; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; }
.sd5531-cam .sys dt { margin: 0; font-size: .75rem; line-height: 1.3; color: var(--ink2); }
/* Every value line is set in the temperature's size, so the smaller figures sit on its baseline. */
.sd5531-cam .sys dd { margin: 0; font-size: 1.0625rem; line-height: 1.4; white-space: nowrap; }
.sd5531-cam .sys dd b { font-size: .8125rem; font-weight: 600; }
.sd5531-cam .sys dd span { font-size: .75rem; color: var(--ink2); }
.sd5531-cam .sys .temp b { font-size: inherit; letter-spacing: -.01em; }
.sd5531-cam .sys .warn b, .sd5531-cam .sys .warn .spark, .sd5531-cam .sys .over b { color: var(--orange-ink); }
.sd5531-cam .sys .bad b, .sd5531-cam .sys .bad .spark { color: var(--red-ink); }
.sd5531-cam .sys .pill { margin-left: 8px; vertical-align: 1px; }
.sd5531-cam .spark { width: 48px; height: 14px; margin-left: 8px; vertical-align: -1px; overflow: visible; color: var(--ink2); }
.sd5531-cam .spark polyline { fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linejoin: round; stroke-linecap: round;
                              vector-effect: non-scaling-stroke; }

/* ---- buttons: feedback on the press itself, not on release */
.sd5531-cam .btn, .sd5531-cam .act, .sd5531-cam .seg button, .sd5531-cam .x, .sd5531-cam .link {
  box-sizing: border-box; margin: 0; border: 0; font: inherit; cursor: pointer; -webkit-appearance: none; appearance: none;
  touch-action: manipulation; -webkit-tap-highlight-color: transparent; user-select: none; -webkit-user-select: none; }
.sd5531-cam .btn { min-height: 30px; padding: 4px 13px; border-radius: 999px; background: var(--fill); color: var(--ink);
                   font-size: .8125rem; font-weight: 500; white-space: nowrap;
                   transition: transform .1s ease-out, background-color .15s ease-out; }
.sd5531-cam .btn.tint { color: var(--blue); }
.sd5531-cam .btn.primary { background: var(--blue); color: #fff; font-weight: 600; }
.sd5531-cam .btn.danger { color: var(--red-ink); font-weight: 600; }
.sd5531-cam .btn.glass { background: rgba(255, 255, 255, .24); color: #fff; }
.sd5531-cam .btn:active, .sd5531-cam .act:active, .sd5531-cam .x:active { transform: scale(.96); background-color: var(--fill2); }
.sd5531-cam .btn.primary:active { background-color: #0062c4; }
.sd5531-cam .btn.glass:active { background-color: rgba(255, 255, 255, .34); }
.sd5531-cam .btn:disabled, .sd5531-cam .act:disabled { opacity: .4; cursor: default; transform: none; }
.sd5531-cam .btn:focus-visible, .sd5531-cam .act:focus-visible, .sd5531-cam .seg button:focus-visible, .sd5531-cam .x:focus-visible,
.sd5531-cam .link:focus-visible, .sd5531-cam .row:focus-visible { outline: 3px solid rgba(0, 113, 227, .5); outline-offset: 2px; }
.sd5531-cam .x { flex: none; width: 28px; height: 28px; padding: 0; border-radius: 50%; background: var(--fill); color: var(--ink2);
                 font-size: 1.125rem; line-height: 1; transition: transform .1s ease-out; }
.sd5531-cam .link { padding: 6px 0 0; background: none; color: var(--blue); font-size: .75rem; }
.sd5531-cam .link:active { opacity: .6; }

/* ---- segmented control: the thumb slides to the choice */
.sd5531-cam .seg { position: relative; display: grid; grid-template-columns: repeat(var(--n), minmax(0, 1fr)); padding: 2px;
                   border-radius: 9px; background: var(--fill); }
.sd5531-cam .seg .thumb { position: absolute; top: 2px; bottom: 2px; left: 2px; width: calc((100% - 4px) / var(--n)); border-radius: 7px;
                          background: #fff; box-shadow: 0 0 0 .5px rgba(0, 0, 0, .04), 0 1px 3px rgba(0, 0, 0, .12);
                          transform: translateX(calc(var(--i) * 100%)); transition: transform .28s var(--ease); }
.sd5531-cam .seg button { position: relative; min-height: 28px; padding: 3px 6px; border-radius: 7px; background: none; color: var(--ink);
                          font-size: .8125rem; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sd5531-cam .seg button.on { font-weight: 600; }
.sd5531-cam .seg button:active { opacity: .6; }

/* ---- live view */
.sd5531-cam .live { position: relative; aspect-ratio: 16 / 9; border-radius: 12px; overflow: hidden; background: #000; }
.sd5531-cam .live.editing { cursor: crosshair; touch-action: none; }
.sd5531-cam .live.vacant { background: var(--fill); }
/* The whole picture fits the column's height: past that the box narrows instead of growing below the fold.
   106px is what sits above the picture in its card (scroll padding, card padding, name row, Live stream row) plus the bottom fade. */
.sd5531-cam .lives .live { max-width: calc((100cqh - 106px) * var(--ar, 16 / 9)); margin-inline: auto; }
.sd5531-cam .live-img { display: block; width: 100%; height: 100%; border: 0; pointer-events: none; }
.sd5531-cam .overlay { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.sd5531-cam .overlay .roi { fill: rgba(10, 132, 255, .1); stroke: #64a8ff; stroke-width: 2; vector-effect: non-scaling-stroke; }
.sd5531-cam .overlay .draft { fill: rgba(255, 214, 10, .12); stroke: #ffd60a; stroke-width: 2; stroke-dasharray: 6 4; vector-effect: non-scaling-stroke; }
.sd5531-cam .overlay polyline.draft { fill: none; }
.sd5531-cam .overlay ellipse { fill: #ffd60a; stroke: #000; stroke-width: 1; vector-effect: non-scaling-stroke; }
.sd5531-cam .overlay .motion { fill: none; stroke: #ff453a; stroke-width: 2; vector-effect: non-scaling-stroke; }
.sd5531-cam .overlay .gecko { fill: none; stroke: #30d158; stroke-width: 3; vector-effect: non-scaling-stroke; }
.sd5531-cam .overlay .gecko.lost { stroke: #ff9f0a; stroke-dasharray: 5 4; }
.sd5531-cam .overlay .trail { fill: none; stroke: #30d158; stroke-width: 2; opacity: .8; vector-effect: non-scaling-stroke; }
/* Chrome that floats over the picture is a dark material; its text is heavier so it stays legible on any frame. */
.sd5531-cam .badge { position: absolute; top: 10px; left: 10px; display: inline-flex; align-items: center; gap: 6px; padding: 4px 11px 4px 9px;
                     border-radius: 999px; background: rgba(28, 28, 30, .55); -webkit-backdrop-filter: blur(14px) saturate(180%);
                     backdrop-filter: blur(14px) saturate(180%); color: #fff; font-size: .75rem; font-weight: 600; letter-spacing: .01em;
                     font-variant-numeric: tabular-nums; }
.sd5531-cam .badge .dot { background: var(--red); }
.sd5531-cam .off { position: absolute; inset: 0; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 10px;
                   padding: 12px; background: rgba(0, 0, 0, .5); -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px);
                   color: #fff; font-weight: 600; }
.sd5531-cam .vacant-in { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center;
                         gap: 6px; color: var(--ink2); font-size: .8125rem; }
.sd5531-cam .cam-gl { width: 30px; height: 30px; fill: #aeaeb2; }
.sd5531-cam .roi-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; margin-top: 10px; }
.sd5531-cam .hint { margin: 0; flex: 1 1 220px; font-size: .8125rem; }
.sd5531-cam .err { display: block; color: var(--red-ink); font-weight: 600; }
.sd5531-cam .roi-acts { display: flex; flex-wrap: wrap; gap: 6px; margin-left: auto; }
.sd5531-cam .keys { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 10px 0 0; font-size: .75rem; color: var(--ink2); }
.sd5531-cam .k { display: inline-block; width: 10px; height: 10px; margin-right: 5px; border-radius: 3px; vertical-align: -1px; }
.sd5531-cam .k-roi { box-shadow: inset 0 0 0 1.5px var(--blue); }
.sd5531-cam .k-motion { box-shadow: inset 0 0 0 1.5px var(--red); }
.sd5531-cam .k-gecko { box-shadow: inset 0 0 0 1.5px var(--green); }
.sd5531-cam .k-pre { background: rgba(0, 113, 227, .24); }
.sd5531-cam .k-ev { background: var(--blue); }
.sd5531-cam .k-open { background: var(--red); }
.sd5531-cam .k-failed { background: var(--orange); }
.sd5531-cam .k-scene { width: 2px; margin-left: 4px; margin-right: 9px; border-radius: 1px; background: var(--ink2); }

/* ---- console */
.sd5531-cam .console { flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
.sd5531-cam .console .seg { margin-top: 10px; }
.sd5531-cam .acts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 10px; }
.sd5531-cam .act { min-height: 68px; padding: 10px 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px;
                   border-radius: 14px; background: var(--fill); color: var(--ink); font-size: .875rem; font-weight: 600; line-height: 1.2;
                   transition: transform .1s ease-out, background-color .15s ease-out; }
.sd5531-cam .act.busy:disabled { opacity: 1; }
.sd5531-cam .gl { width: 18px; height: 18px; }
.sd5531-cam .act.start .gl { color: #248a3d; }
.sd5531-cam .act.stop .gl { color: var(--red); }
.sd5531-cam .act.stat .gl { color: var(--blue); }
.sd5531-cam .spin { box-sizing: border-box; width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--fill2); border-top-color: var(--ink2);
                    animation: sd5531-cam-spin .8s linear infinite; }
.sd5531-cam .ctx { margin: 10px 2px 0; font-size: .8125rem; color: var(--ink2); }
.sd5531-cam .res { margin: 4px 2px 0; font-size: .8125rem; font-weight: 600; color: #1f7a3a; }
.sd5531-cam .res.bad { color: var(--red-ink); }
.sd5531-cam .res span { display: block; font-weight: 400; color: var(--ink2); overflow-wrap: anywhere; }
.sd5531-cam .fold { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .3s var(--ease); }
.sd5531-cam .fold.open { grid-template-rows: 1fr; }
.sd5531-cam .fold-in { min-height: 0; overflow: hidden; visibility: hidden; transition: visibility 0s .3s; }
.sd5531-cam .fold.open .fold-in { visibility: visible; transition-delay: 0s; }
.sd5531-cam .sum { margin-top: 12px; padding: 10px 12px 12px; border-radius: 12px; background: var(--fill); }
.sd5531-cam .sum .kv { margin-top: 6px; }

/* ---- camera status cards */
.sd5531-cam .kv { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 5px 12px; margin: 10px 0 0; font-size: .8125rem; }
.sd5531-cam .kv dt { margin: 0; color: var(--ink2); white-space: nowrap; }
.sd5531-cam .kv dd { margin: 0; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.sd5531-cam .st .muted { margin-top: 8px; font-size: .8125rem; }
.sd5531-cam .gauge { margin-top: 12px; }
.sd5531-cam .gauge-hd { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 8px; font-size: .75rem; color: var(--ink2);
                        font-variant-numeric: tabular-nums; }
.sd5531-cam .meter { position: relative; height: 6px; margin-top: 5px; border-radius: 3px; overflow: hidden; background: var(--fill); }
.sd5531-cam .meter b { position: absolute; inset: 0 auto 0 0; width: 0; border-radius: 3px; background: var(--blue); transition: width .25s ease-out; }
.sd5531-cam .meter b.over { background: var(--orange); }
.sd5531-cam .meter i { position: absolute; top: 0; bottom: 0; left: 50%; width: 2px; margin-left: -1px; background: var(--red); }

/* ---- timeline, pinned */
.sd5531-cam .tl { padding: 12px 14px; }
.sd5531-cam .tl .sec { margin-right: auto; }
.sd5531-cam .count { margin-left: 6px; font-weight: 400; font-variant-numeric: tabular-nums; opacity: .7; }
.sd5531-cam .track { display: grid; grid-template-columns: auto minmax(0, 1fr); margin-top: 10px; }
.sd5531-cam .lane-tag { box-sizing: border-box; height: 40px; padding: 20px 8px 0 2px; font-size: .6875rem; line-height: 14px; font-weight: 600; color: var(--ink2);
                        font-variant-numeric: tabular-nums; white-space: nowrap; }
.sd5531-cam .plot { position: relative; min-height: 40px; padding-bottom: 18px; border-radius: 10px; overflow: hidden; background: var(--fill); }
.sd5531-cam .lane { position: relative; height: 40px; }
.sd5531-cam .lane.idle, .sd5531-cam .lane-tag.idle { height: 24px; }
.sd5531-cam .lane-tag.idle { padding-top: 5px; opacity: .5; }
.sd5531-cam .lane.idle { background: rgba(255, 255, 255, .5); }
.sd5531-cam .lane-note { position: absolute; left: 8px; top: 5px; font-size: .6875rem; line-height: 14px; color: var(--ink2); opacity: .75; }
.sd5531-cam .lane + .lane { box-shadow: inset 0 .5px 0 var(--hair); }
.sd5531-cam .tick { position: absolute; top: 0; bottom: 0; width: 0; border-left: 1px solid rgba(0, 0, 0, .06); }
.sd5531-cam .tick span { position: absolute; bottom: 3px; left: 5px; font-size: .6875rem; line-height: 13px; color: var(--ink2);
                         white-space: nowrap; font-variant-numeric: tabular-nums; }
.sd5531-cam .now { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--ink); opacity: .35; }
.sd5531-cam .scene { position: absolute; top: 20px; height: 14px; width: 2px; margin-left: -1px; border-radius: 1px; background: var(--ink2); opacity: .6; }
.sd5531-cam .scene::after { content: ""; position: absolute; inset: -4px -5px; }
.sd5531-cam .ev { position: absolute; top: 20px; height: 14px; cursor: pointer; touch-action: manipulation; }
.sd5531-cam .ev.open { cursor: default; }
.sd5531-cam .ev::after { content: ""; position: absolute; inset: -12px -6px; }   /* larger touch target */
.sd5531-cam .ev .pre { position: absolute; top: 0; bottom: 0; right: 100%; border-radius: 4px 0 0 4px; background: rgba(0, 113, 227, .24); }
.sd5531-cam .ev .bar { position: absolute; inset: 0; min-width: 4px; border-radius: 4px; background: var(--blue); }
.sd5531-cam .ev:active .bar { filter: brightness(.8); }
.sd5531-cam .ev.failed .bar { background: var(--orange); }
.sd5531-cam .ev.failed .pre { background: rgba(255, 149, 0, .26); }
.sd5531-cam .ev.open .bar { background: var(--red); animation: sd5531-cam-blink 1.2s ease-in-out infinite; }
.sd5531-cam .ev.open .pre { background: rgba(255, 59, 48, .24); }
.sd5531-cam .ev.sel .bar { box-shadow: 0 0 0 1.5px #fff, 0 0 0 3.5px var(--ink); }
.sd5531-cam .ev .stamp { position: absolute; bottom: 100%; left: 0; margin-bottom: 3px; font-size: .6875rem; line-height: 13px; color: var(--ink);
                         white-space: nowrap; font-variant-numeric: tabular-nums; }
.sd5531-cam .ev .stamp.end { left: auto; right: 0; }
.sd5531-cam .tl-keys { margin-top: 8px; }

/* ---- sheet and alert: dim to focus; they rise from the timeline and leave the same way */
.sd5531-cam .veil { position: absolute; inset: 0; z-index: 5; box-sizing: border-box; display: grid; place-items: center; padding: 16px;
                    background: rgba(0, 0, 0, .32); outline: none; }
.sd5531-cam .sheet { box-sizing: border-box; width: min(960px, 100%); max-height: 100%; overflow-y: auto; overscroll-behavior: contain;
                     border-radius: 20px; background: #fff; box-shadow: 0 24px 60px rgba(0, 0, 0, .28); transform-origin: 50% 100%; }
.sd5531-cam .sheet-hd { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 10px; padding: 14px 16px 12px 18px;
                        background: rgba(255, 255, 255, .8); -webkit-backdrop-filter: blur(20px) saturate(180%); backdrop-filter: blur(20px) saturate(180%); }
.sd5531-cam .sheet-hd .sec { margin-right: auto; font-variant-numeric: tabular-nums; }
.sd5531-cam .sheet-bd { padding: 2px 18px 18px; }
.sd5531-cam .player { display: grid; gap: 16px; grid-template-columns: minmax(0, 2fr) minmax(220px, 1fr); align-items: start; }
.sd5531-cam .player video { display: block; width: 100%; border-radius: 12px; background: #000; }
.sd5531-cam .player .kv { margin-top: 0; }
.sd5531-cam .file { color: var(--blue); word-break: break-all; }
.sd5531-cam .list { width: 100%; border-collapse: collapse; font-size: .8125rem; font-variant-numeric: tabular-nums; }
.sd5531-cam .list th, .sd5531-cam .list td { padding: 8px; text-align: left; border-bottom: .5px solid var(--hair); }
.sd5531-cam .list th { font-size: .75rem; font-weight: 500; color: var(--ink2); }
.sd5531-cam .row { cursor: pointer; }
.sd5531-cam .row:active, .sd5531-cam .row.sel { background: var(--fill); }
.sd5531-cam .tag { padding: 1px 8px; border-radius: 999px; background: var(--fill); font-size: .6875rem; font-weight: 500; color: var(--ink2); }
.sd5531-cam .tag.ok { color: #1f7a3a; }
.sd5531-cam .tag.failed, .sd5531-cam .tag.partial { color: var(--orange-ink); }
.sd5531-cam .alert { box-sizing: border-box; width: min(300px, 100%); padding: 20px 16px 16px; border-radius: 18px; text-align: center;
                     background: rgba(255, 255, 255, .86); -webkit-backdrop-filter: blur(30px) saturate(180%); backdrop-filter: blur(30px) saturate(180%);
                     box-shadow: 0 20px 50px rgba(0, 0, 0, .25); }
.sd5531-cam .alert-t { margin: 0; font-size: 1.0625rem; line-height: 1.3; font-weight: 600; }
.sd5531-cam .alert-p { margin: 6px 0 0; font-size: .8125rem; }
.sd5531-cam .alert-acts { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 16px; }
.sd5531-cam .alert-acts .btn { min-height: 36px; border-radius: 10px; }
.sd5531-cam .sd5531-veil-enter-active { transition: opacity .32s ease-out; }
.sd5531-cam .sd5531-veil-leave-active { transition: opacity .22s ease-in; }
.sd5531-cam .sd5531-veil-enter-active .sheet, .sd5531-cam .sd5531-veil-enter-active .alert { transition: transform .32s var(--ease); }
.sd5531-cam .sd5531-veil-leave-active .sheet, .sd5531-cam .sd5531-veil-leave-active .alert { transition: transform .22s ease-in; }
.sd5531-cam .sd5531-veil-enter-from, .sd5531-cam .sd5531-veil-leave-to { opacity: 0; }
.sd5531-cam .sd5531-veil-enter-from .sheet, .sd5531-cam .sd5531-veil-leave-to .sheet { transform: translateY(36px) scale(.97); }
.sd5531-cam .sd5531-veil-enter-from .alert, .sd5531-cam .sd5531-veil-leave-to .alert { transform: scale(1.08); }

@media (hover: hover) {
  .sd5531-cam .btn:hover:enabled, .sd5531-cam .act:hover:enabled, .sd5531-cam .x:hover { background-color: var(--fill2); }
  .sd5531-cam .btn.primary:hover:enabled { background-color: #0068d1; }
  .sd5531-cam .btn.glass:hover { background-color: rgba(255, 255, 255, .32); }
  .sd5531-cam .row:hover { background: var(--fill); }
  .sd5531-cam .link:hover { text-decoration: underline; }
}
@media (pointer: coarse) {
  .sd5531-cam .btn, .sd5531-cam .seg button { min-height: 36px; }
  .sd5531-cam .x { width: 36px; height: 36px; }
}
/* Short laptop screens: the console card with the board readings keeps its full height; the status list below it scrolls in what is left. */
@media (min-width: 761px) and (max-height: 860px) {
  .sd5531-cam .side .scroll { min-height: 48px; }
}
/* One column: everything above the timeline scrolls together, the timeline stays pinned. */
@media (max-width: 760px) {
  .sd5531-cam { padding: 8px; gap: 8px; border-radius: 16px; }
  .sd5531-cam .body { display: block; overflow-y: auto; overscroll-behavior: contain; container-type: normal; }
  .sd5531-cam .lives { width: auto; }
  .sd5531-cam .col { display: block; }
  .sd5531-cam .scroll, .sd5531-cam .lives .scroll { overflow: visible; margin: 0; padding: 0; -webkit-mask-image: none; mask-image: none; container-type: normal; }
  .sd5531-cam .lives .live { max-width: none; }
  .sd5531-cam .side { margin-top: 12px; }
  .sd5531-cam .side .scroll { margin-top: 10px; }
  .sd5531-cam .console { overflow: visible; }
  .sd5531-cam .live.vacant { aspect-ratio: 16 / 6 !important; }
  .sd5531-cam .tl { padding: 10px; }
  .sd5531-cam .tl-keys, .sd5531-cam .hide-sm { display: none; }
  .sd5531-cam .player { grid-template-columns: 1fr; }
  .sd5531-cam .veil { place-items: end center; padding: 0; }
  .sd5531-cam .sheet { max-height: 92%; border-radius: 20px 20px 0 0; }
  .sd5531-cam .alert { margin: 16px; align-self: center; }
  .sd5531-cam .sd5531-veil-enter-from .sheet, .sd5531-cam .sd5531-veil-leave-to .sheet { transform: translateY(100%); }
}
/* Reduced motion: keep the feedback, drop the travel. Layers cross-fade; nothing slides, scales or blinks. */
@media (prefers-reduced-motion: reduce) {
  .sd5531-cam .btn, .sd5531-cam .act, .sd5531-cam .x, .sd5531-cam .seg .thumb, .sd5531-cam .fold, .sd5531-cam .meter b { transition: none; }
  .sd5531-cam .btn:active, .sd5531-cam .act:active, .sd5531-cam .x:active { transform: none; }
  .sd5531-cam .pill.rec .dot, .sd5531-cam .badge .dot, .sd5531-cam .ev.open .bar { animation: none; }
  .sd5531-cam .spin { animation-duration: 1.6s; }
  .sd5531-cam .sd5531-veil-enter-active, .sd5531-cam .sd5531-veil-leave-active { transition: opacity .15s linear; }
  .sd5531-cam .sd5531-veil-enter-from .sheet, .sd5531-cam .sd5531-veil-leave-to .sheet,
  .sd5531-cam .sd5531-veil-enter-from .alert, .sd5531-cam .sd5531-veil-leave-to .alert { transform: none; }
}
@media (prefers-reduced-transparency: reduce) {
  .sd5531-cam .badge, .sd5531-cam .off, .sd5531-cam .sheet-hd, .sd5531-cam .alert { -webkit-backdrop-filter: none; backdrop-filter: none; }
  .sd5531-cam .badge { background: #1c1c1e; }
  .sd5531-cam .off { background: rgba(0, 0, 0, .86); }
  .sd5531-cam .sheet-hd, .sd5531-cam .alert { background: #fff; }
}
@media (prefers-contrast: more) {
  .sd5531-cam { --ink2: #3a3a3c; --hair: rgba(0, 0, 0, .4); }
  .sd5531-cam .card, .sd5531-cam .sheet, .sd5531-cam .alert { box-shadow: 0 0 0 1px rgba(0, 0, 0, .55); }
  .sd5531-cam .pill, .sd5531-cam .btn, .sd5531-cam .act, .sd5531-cam .seg, .sd5531-cam .plot { box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .45); }
}
</style>
