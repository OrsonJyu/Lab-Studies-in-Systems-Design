<template>
<div class="sd5531-cam">
  <div class="hd">
    <div class="title">SD5531 观察记录</div>
    <span class="pills" v-if="!notice">
      <span class="pill" :class="seg.cls"><span class="dot"></span>{{ seg.label }}</span>
      <span class="pill" :class="det.cls"><span class="dot"></span>{{ det.label }}</span>
      <span class="pill">{{ clock }}</span>
    </span>
  </div>
  <div class="empty notice" v-if="notice">{{ notice }}</div>
  <div class="main" v-else>
    <div class="card">
      <div class="tl-head">
        <div class="h2">{{ draft ? '设置检测区域（静止截图）' : '实时画面（子码流）' }}</div>
        <button type="button" class="btn" v-if="!draft" @click="editRoi(true)">设置检测区域</button>
      </div>
      <div class="live" :class="{ editing: draft }" :style="{ aspectRatio: aspect }" @pointerdown="addPoint">
        <img class="live-img" ref="live" alt="实时画面" :src="liveSrc" @load="fitBox">
        <svg class="overlay" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
          <g v-if="draft">
            <polygon class="draft" v-if="draftClosed" :points="pts(draft)"></polygon>
            <polyline v-else :points="pts(draft)"></polyline>
            <ellipse v-for="(p, i) in draft" :key="i" :cx="p[0]" :cy="p[1]" :rx="dot[0]" :ry="dot[1]"></ellipse>
          </g>
          <g v-else>
            <polygon v-if="roi" :points="pts(roi)"></polygon>
            <rect v-if="motionBox" :x="motionBox.x" :y="motionBox.y" :width="motionBox.w" :height="motionBox.h"></rect>
            <polyline class="trail" v-if="geckoBox" :points="geckoBox.trail"></polyline>
            <rect class="gecko" v-if="geckoBox" :class="{ lost: geckoBox.lost }" :x="geckoBox.x" :y="geckoBox.y" :width="geckoBox.w" :height="geckoBox.h"></rect>
          </g>
        </svg>
        <div class="badge" v-if="recText">{{ recText }}</div>
        <div class="off" v-if="liveOff"><span>画面已暂停 · <button type="button" class="btn" @click="startLive">继续观看</button></span></div>
      </div>
      <div class="roi-bar" v-if="draft">
        <span>在画面上依次点出饲养箱的 4 个角（可多点，最多 12 个）。</span>
        <span class="roi-actions">
          <button type="button" class="btn" @click="undoPoint">撤销一点</button>
          <button type="button" class="btn" @click="clearRoi">不限区域（整幅画面）</button>
          <button type="button" class="btn" @click="editRoi(false)">取消</button>
          <button type="button" class="btn primary" :disabled="!draftClosed" @click="sendRoi(draft)">保存</button>
        </span>
      </div>
      <div class="roi-note">{{ roiNote }}</div>
    </div>
    <div class="card">
      <div class="h2">当前状态</div>
      <dl>
        <dt>状态</dt><dd>{{ s.state }}</dd>
        <dt>本次开始</dt><dd>{{ s.start }}</dd>
        <dt>最近运动</dt><dd>{{ s.last }}</dd>
        <dt>缓存</dt><dd>{{ s.ring }}</dd>
        <dt>参数</dt><dd>{{ s.params }}</dd>
        <dt>守宫</dt><dd>{{ s.gecko }}</dd>
      </dl>
      <div class="gauge">
        <div class="kv"><span>检测判断</span><span :class="{ hot: s.hot }">{{ s.verdict }}</span></div>
        <div class="kv gap"><span>整幅画面变化</span><span>{{ s.share }}</span></div>
        <div class="meter"><b :class="{ over: s.over }" :style="{ width: s.bar + '%' }"></b><i></i></div>
      </div>
      <div class="warn" v-if="clockWarn">{{ clockWarn }}</div>
    </div>

    <div class="card full">
      <div class="tl-head">
        <div class="h2">时间轴 · 每个标记是一段已保存的录像</div>
        <div class="seg">
          <button type="button" v-for="r in ranges" :key="r.s" :class="{ on: r.s === span }" @click="setSpan(r.s)">{{ r.label }}</button>
        </div>
      </div>
      <div class="timeline" ref="tl">
        <div class="tick" v-for="t in line.ticks" :key="t.t" :style="{ left: t.x + 'px' }"><span>{{ t.label }}</span></div>
        <div class="now" :style="{ left: line.now + 'px' }"></div>
        <div class="scene" v-for="(c, i) in line.scenes" :key="i" :style="{ left: c.x + 'px' }" :title="c.title"></div>
        <div class="ev" v-for="e in line.evs" :key="e.id" :class="[e.cls, { sel: e.id === selected }]"
             :style="{ left: e.left + 'px', width: e.width + 'px' }" :title="e.title" @pointerdown="selectEvent(e.id)">
          <div class="pre" :style="{ width: e.preW + 'px' }"></div><div class="body"></div>
          <div class="stamp" v-if="e.stamp" :class="{ end: e.atEnd }">{{ e.stamp }}</div>
        </div>
      </div>
      <div class="legend">
        <span style="--c:var(--pre)">触发前保留</span>
        <span style="--c:var(--accent)">检测到运动 → 静止结束</span>
        <span style="--c:var(--rec)">正在录制</span>
        <span style="--c:var(--warn)">保存失败 / 不完整</span>
        <span style="--c:var(--muted)">环境变化（开关灯等，不录）</span>
      </div>
      <div class="player" v-if="sel">
        <video v-if="sel.playable" :src="sel.url" controls playsinline preload="metadata"></video>
        <dl>
          <dt>检测到运动</dt><dd>{{ sel.first }}</dd>
          <dt>最后一次运动</dt><dd>{{ sel.last }}</dd>
          <dt>事件结束</dt><dd>{{ sel.end }}</dd>
          <dt>片段</dt><dd>{{ sel.clip }}</dd>
          <dt>触发前保留</dt><dd>{{ sel.pre }}</dd>
          <dt>运动段数</dt><dd>{{ sel.motions }}</dd>
          <dt>状态</dt><dd>{{ sel.status }}</dd>
          <dt>文件</dt>
          <dd v-if="!sel.file">—</dd>
          <dd v-else-if="sel.playable"><a :href="sel.url" target="_blank" rel="noopener" download>{{ sel.file }}</a></dd>
          <dd v-else>{{ sel.file }}<br><span class="muted">片段已不在 ROCK 上</span></dd>
        </dl>
      </div>
    </div>

    <div class="card full">
      <div class="h2">已保存的片段</div>
      <table>
        <thead><tr><th>开始运动</th><th>片段长度</th><th class="hide-sm">触发前保留</th><th class="hide-sm">来源</th><th>状态</th></tr></thead>
        <tbody>
          <tr class="row" v-for="e in rows" :key="e.id" :class="{ sel: e.id === selected }" @click="selectEvent(e.id)">
            <td>{{ e.start }}</td><td>{{ e.length }}</td>
            <td class="hide-sm">{{ e.pre }}</td>
            <td class="hide-sm">{{ e.source }}</td>
            <td><span class="tag" :class="e.status">{{ e.statusText }}</span></td>
          </tr>
        </tbody>
      </table>
      <div class="empty" v-if="!events.length">还没有保存的片段。</div>
    </div>
  </div>
</div>
</template>

<script>
export default {
  data() {
    return {
      base: null, notice: '正在连接…', down: false, gone: false, timer: null, eventsDue: 0,
      seg: { cls: '', label: '录像缓存' }, det: { cls: '', label: '运动检测' },
      clock: '板卡时间 --:--:--', clockWarn: '', recText: '',
      s: { state: '—', start: '—', last: '—', ring: '—', params: '—', gecko: '—',
           verdict: '—', hot: false, share: '—', bar: 0, over: false },
      span: 3600, events: [], scenes: [], rec: null, offset: 0, selected: null,
      roi: null, box: null, draft: null, gecko: null,   // draft: points being drawn, or null
      liveSrc: null, liveOff: true, aspect: '16 / 9', dot: [0.01, 0.01],
      line: { ticks: [], scenes: [], evs: [], now: 0 },
      ranges: [{ s: 600, label: '10 分钟' }, { s: 3600, label: '1 小时' }, { s: 21600, label: '6 小时' }, { s: 86400, label: '24 小时' }],
      SOURCE: { gecko: '守宫移动', motion: '画面变化', manual: '手动' },
      STATUS: { ok: '已保存', partial: '不完整', failed: '失败' },
      VERDICT: { still: '画面静止', small: '变化太小（噪点）', pending: '有变化，确认是否持续…', motion: '检测到运动',
                 large: '变化范围太大（不算）', scene: '环境变化（整幅画面一起变）', settling: '环境变化后等待画面稳定' }
    }
  },
  computed: {
    draftClosed() { return !!this.draft && this.draft.length >= 3 },
    roiNote() {
      if (this.draft) return ''
      return (this.roi ? `检测区域：已设置（${this.roi.length} 个点）。框外的变化不参与判断；红框是当前检测到的运动。`
        : '检测区域：未设置，整幅画面都参与判断（摄像头日期和名称除外）。') + ' 绿框是锁定的守宫，绿线是最近 1 分钟的轨迹。'
    },
    motionBox() {
      const b = this.box
      return b ? { x: b[0], y: b[1], w: b[2] - b[0], h: b[3] - b[1] } : null
    },
    geckoBox() {
      const g = this.gecko
      if (!g || !g.box) return null
      const [x0, y0, x1, y1] = g.box
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, lost: g.state === 'lost',
               trail: g.trail && g.trail.length > 1 ? this.pts(g.trail) : '' }
    },
    rows() {
      return this.events.map(e => ({
        id: e.event_id, start: `${this.day(e.first_motion)} ${this.hms(e.first_motion)}`,
        length: this.secs(e.duration_s), pre: this.secs(e.actual_pre_roll_s),
        source: (e.source || '').split(',').map(s => this.SOURCE[s] || s).join('、'),
        status: e.status, statusText: this.STATUS[e.status] || e.status
      }))
    },
    sel() {
      const e = this.events.find(x => x.event_id === this.selected)
      if (!e) return null
      return {
        file: e.file, playable: !!e.file && e.on_board !== false, url: this.base + '/clips/' + e.file,
        first: `${this.day(e.first_motion)} ${this.hms(e.first_motion)}`,
        last: this.hms(e.last_motion),
        end: `${this.hms(e.event_end)}（静止 ${e.still_s} 秒）`,
        clip: e.clip_window ? this.hms(e.clip_window[0]) + ' – ' + this.hms(e.clip_window[1]) : '—',
        pre: this.secs(e.actual_pre_roll_s),
        motions: (e.motions || []).length,
        status: (this.STATUS[e.status] || e.status) + (e.failure ? '：' + e.failure : '')
      }
    }
  },
  methods: {
    pad(n) { return String(n).padStart(2, '0') },
    hms(t) { const d = new Date(t * 1000); return `${this.pad(d.getHours())}:${this.pad(d.getMinutes())}:${this.pad(d.getSeconds())}` },
    day(t) { const d = new Date(t * 1000); return `${d.getMonth() + 1}/${d.getDate()}` },
    secs(s) { return s == null ? '—' : s < 60 ? `${s.toFixed(1)} 秒` : `${Math.floor(s / 60)} 分 ${Math.round(s % 60)} 秒` },
    ago(now, t) { return this.secs(Math.max(0, now - t)) },
    where(g) { return `(${Math.round(g.x * 100)}%, ${Math.round(g.y * 100)}%)` },
    pts(p) { return p.map(([x, y]) => `${x},${y}`).join(' ') },
    geckoText(g, now) {
      if (!g) return '—'
      if (g.state === 'learning') return `正在生成背景图，请保持画面静止（${Math.round((g.progress || 0) * 100)}%）`
      if (g.state === 'searching') return '未锁定：等它第一次移动'
      const re = g.learning ? '；环境变化后正在重建背景，凭样子保持锁定' : ''
      if (g.state === 'moving') return `移动中，位于 ${this.where(g)}${re}`
      if (g.state === 'still') return `静止于 ${this.where(g)}，已 ${this.ago(now, g.still_since ?? g.last_seen)}，最后确认 ${this.ago(now, g.last_confirmed)}前${re}`
      if (g.state === 'lost') return `丢失：最后出现于 ${this.where(g)}（${this.ago(now, g.last_seen)}前）`
      return g.state
    },

    async getJson(path) {
      const res = await fetch(path, { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(8000) : undefined })
      if (!res.ok) throw new Error(path + ' ' + res.status)
      return res.json()
    },
    // One loop for everything: 1 s while the camera answers, 10 s after a failure,
    // so a camera that is off does not fill the shared Node-RED log.
    async tick() {
      const started = Date.now()
      let ok = true
      if (!this.base) { ok = await this.loadConfig(); await this.$nextTick() }
      if (ok) ok = await this.pollStatus()
      if (ok && started >= this.eventsDue) this.eventsDue = started + (await this.pollEvents() ? 3000 : 10000)
      if (this.gone) return
      this.timer = setTimeout(this.tick, ok ? Math.max(0, 1000 - (Date.now() - started)) : 10000)
    },
    async loadConfig() {
      try {
        this.base = ((await this.getJson('/camera-api/config')).base || '').replace(/\/+$/, '')
      } catch (e) { this.notice = '无法连接摄像头'; return false }
      this.notice = this.base ? '' : '摄像头地址未设置'
      if (this.base && !document.hidden) this.startLive()
      return !!this.base
    },
    async pollStatus() {
      let r
      try { r = await this.getJson('/camera-api/status') } catch (e) {
        this.down = true
        this.seg = { cls: 'bad', label: '无法连接摄像头' }; this.det = { cls: 'bad', label: '运动检测' }
        return false
      }
      // The stream died with the connection; reopen it once the camera is back.
      if (this.down && !this.draft && !document.hidden) this.startLive()
      this.down = false
      this.offset = r.board_time - Date.now() / 1000
      const st = this.rec = r.recorder, s = this.s
      this.clock = '板卡时间 ' + this.hms(r.board_time)
      this.clockWarn = Math.abs(this.offset) > 2
        ? `板卡时间与这台电脑相差 ${this.offset.toFixed(1)} 秒，记录的时刻可能不准，请先校时。` : ''
      const fresh = st && r.board_time - st.t < 5
      if (!fresh) {
        this.seg = { cls: 'bad', label: '录制程序未运行' }; this.det = { cls: 'bad', label: '运动检测' }
        s.state = '录制程序未运行'; this.recText = ''
      } else {
        this.seg = { cls: st.segmenter_alive ? 'ok' : 'bad', label: '录像缓存' }
        this.det = { cls: st.detector_alive ? 'ok' : 'bad', label: st.detector_enabled ? '运动检测' : '运动检测（未启用）' }
        const ev = st.open_event
        this.recText = ev ? '录制中 ' + this.secs(r.board_time - ev.first_motion + st.pre_roll_s) : ''
        s.state = ev ? `录制中（静止 ${st.still_s} 秒后结束）` : st.pending_events ? '正在保存片段' : '等待运动'
        s.start = ev ? this.hms(ev.first_motion) : '—'
        s.last = ev ? `${this.hms(ev.last_motion)}（${this.secs(r.board_time - ev.last_motion)}前）` : '—'
        s.ring = `最近 ${this.secs(st.ring_seconds)}`
        s.params = `${st.trigger === 'gecko' ? '守宫移动才录' : '画面变化就录'} · 触发前保留 ${st.pre_roll_s} 秒 · 静止 ${st.still_s} 秒结束`
        const d = st.detector && r.board_time - st.detector.at < 3 ? st.detector : null
        const th = st.global_fraction
        s.verdict = d ? (this.VERDICT[d.label] || d.label) : '—'
        s.hot = !!d && d.label === 'motion'
        s.share = d ? `${(d.global_share * 100).toFixed(1)}%（≥ ${(th * 100).toFixed(0)}% 视为环境变化）` : '—'
        s.bar = d ? Math.min(100, d.global_share / (th * 2) * 100) : 0
        s.over = !!d && d.global_share >= th
        this.roi = st.roi; this.box = d && d.label === 'motion' ? d.box : null
        this.gecko = st.tracker; s.gecko = this.geckoText(st.tracker, r.board_time)
      }
      this.fitBox(); this.drawTimeline()
      return true
    },
    async pollEvents() {
      try {
        const list = await this.getJson('/camera-api/events')
        const key = l => JSON.stringify(l.map(e => [e.event_id, e.on_board]))
        if (key(list) !== key(this.events)) { this.events = Object.freeze(list); this.drawTimeline() }
        this.scenes = Object.freeze(await this.getJson('/camera-api/scenes'))
        return true
      } catch (e) { return false }   // status poll reports connection problems
    },

    // ---- detection area overlay and editor. Coordinates are fractions of the picture.
    // The live box takes the picture's aspect ratio, so the SVG covers exactly the picture.
    fitBox() {
      const img = this.$refs.live
      if (!img) return
      if (img.naturalWidth) this.aspect = `${img.naturalWidth} / ${img.naturalHeight}`
      this.dot = [5 / (img.clientWidth || 1), 5 / (img.clientHeight || 1)]
    },
    editRoi(on) {
      this.draft = on ? [] : null
      if (on) this.showSnapshot(); else this.startLive()
    },
    addPoint(e) {
      if (!this.draft || this.draft.length >= 12) return
      const r = e.currentTarget.getBoundingClientRect()
      const f = v => Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000
      this.draft.push([f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)])
    },
    undoPoint() { if (this.draft) this.draft.pop() },
    clearRoi() { if (confirm('取消检测区域，改为整幅画面都参与判断？')) this.sendRoi(null) },
    async sendRoi(points) {
      try {
        const res = await fetch('/camera-api/roi', { method: 'POST', headers: { 'Content-Type': 'application/json' },
                                                     body: JSON.stringify({ points }) })
        const body = await res.json()
        if (!res.ok) { alert('没有保存：' + (body.error || res.status)); return }
        this.roi = body.points; this.editRoi(false)
      } catch (e) { alert('没有保存：无法连接摄像头') }
    },

    // Live view: release the stream when the tab is hidden so the board can stop it.
    startLive() { this.liveSrc = this.base + '/live.mjpg?' + Date.now(); this.liveOff = false },
    stopLive() { this.liveSrc = null; this.liveOff = true },
    showSnapshot() { this.liveSrc = this.base + '/snapshot.jpg?' + Date.now(); this.liveOff = false },
    onVisibility() {
      if (!this.base) return
      if (document.hidden) this.stopLive()
      else if (this.draft) this.showSnapshot()
      else this.startLive()
    },

    setSpan(s) { this.span = s; this.drawTimeline() },
    drawTimeline() {
      const el = this.$refs.tl
      if (!el) return
      const w = el.clientWidth, span = this.span, now = Date.now() / 1000 + this.offset, t0 = now - span
      const x = t => (t - t0) / span * w
      const ticks = [], evs = []
      const step = [60, 300, 600, 1800, 3600, 7200, 21600].find(s => span / s <= 8) || 21600
      for (let t = Math.ceil(t0 / step) * step; t < now; t += step)
        ticks.push({ t, x: x(t), label: (span > 43200 ? this.day(t) + ' ' : '') + this.hms(t).slice(0, 5) })
      const scenes = this.scenes.filter(s => s.t >= t0).map(s => ({ x: x(s.t),
        title: `${this.hms(s.t)} 环境变化：整幅画面 ${Math.round(s.global_share * 100)}% 一起变，未录制` }))
      const shown = this.events.map(e => ({ id: e.event_id, a: e.first_motion, b: e.event_end, pre: e.actual_pre_roll_s ?? e.pre_roll_s,
                                            cls: e.status === 'ok' ? '' : 'failed' }))
      const open = this.rec && this.rec.open_event
      if (open) shown.push({ id: open.event_id, a: open.first_motion, b: now, pre: this.rec.pre_roll_s, cls: 'open' })
      shown.sort((p, q) => q.a - p.a)   // newest first, so the newest markers keep their labels
      let freeRight = Infinity   // labels already placed occupy everything right of this x
      for (const e of shown) {
        if (e.b < t0) continue
        const left = x(e.a), width = Math.max(4, x(e.b) - left), preW = Math.max(0, x(e.a) - x(e.a - e.pre))
        // Label is about 60 px wide: left-aligned on the marker, or right-aligned at the right edge.
        const atEnd = left > w - 74, x0 = atEnd ? Math.min(left + width, w) - 68 : left
        const showStamp = x0 + 72 < freeRight   // skip labels that would overlap a newer one
        if (showStamp) freeRight = x0
        evs.push({ id: e.id, cls: e.cls, left, width, preW, atEnd, title: `${this.hms(e.a)} 检测到运动`,
                   stamp: showStamp ? this.hms(e.a) : '' })
      }
      this.line = { ticks, scenes, evs, now: w - 2 }
    },
    selectEvent(id) {
      if (this.events.some(x => x.event_id === id)) this.selected = id   // the open event has no clip yet
    },

    teardown() {
      this.gone = true
      clearTimeout(this.timer)
      document.removeEventListener('visibilitychange', this.onVisibility)
      window.removeEventListener('resize', this.drawTimeline)
      // Leaving the page must end the MJPEG request, or the board keeps encoding for nobody.
      const img = this.$el && this.$el.querySelector ? this.$el.querySelector('.live-img') : null
      if (img) { img.src = ''; img.removeAttribute('src') }
    }
  },
  mounted() {
    document.addEventListener('visibilitychange', this.onVisibility)
    window.addEventListener('resize', this.drawTimeline)
    this.tick()
  },
  // ui-template only supports unmounted() for teardown; $el is still reachable here.
  unmounted() { this.teardown() }
}
</script>

<style>
/* Light colours only: the Dashboard page is light whatever the OS setting is. */
.sd5531-cam {
  --bg: #f6f7f9; --panel: #ffffff; --ink: #1d2330; --muted: #69707d; --line: #e2e5ea;
  --accent: #2f6fde; --rec: #e0403a; --ok: #2e9d5b; --warn: #c98a12; --pre: #2f6fde33;
  --track: #eef1f5;
  box-sizing: border-box; width: 100%; border-radius: 10px; overflow: hidden;
  background: var(--bg); color: var(--ink);
  font: 14px/1.5 -apple-system, "PingFang SC", "Segoe UI", sans-serif;
}
.sd5531-cam .hd { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center;
                  padding: 14px 20px; border-bottom: 1px solid var(--line); background: var(--panel); }
.sd5531-cam .title { font-size: 17px; margin: 0 auto 0 0; font-weight: 600; }
.sd5531-cam .pills { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
.sd5531-cam .pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px;
                    background: var(--track); color: var(--muted); font-size: 12px; }
.sd5531-cam .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--muted); }
.sd5531-cam .pill.ok .dot { background: var(--ok); }
.sd5531-cam .pill.bad .dot { background: var(--rec); }
.sd5531-cam .main { padding: 16px; display: grid; gap: 16px;
                    grid-template-columns: minmax(0, 2fr) minmax(260px, 1fr); }
.sd5531-cam .card { box-sizing: border-box; min-width: 0; background: var(--panel); border: 1px solid var(--line);
                    border-radius: 10px; padding: 14px; }
.sd5531-cam .h2 { font-size: 13px; color: var(--muted); font-weight: 600; margin: 0 0 10px; }
.sd5531-cam .live { position: relative; aspect-ratio: 16 / 9; background: #000; border-radius: 6px; overflow: hidden; }
.sd5531-cam .live img { width: 100%; height: 100%; object-fit: contain; display: block; }
.sd5531-cam .live .badge { position: absolute; top: 10px; left: 10px; padding: 4px 10px; border-radius: 6px;
                           background: #000a; color: #fff; font-size: 13px; }
.sd5531-cam .live .badge::before { content: ""; display: inline-block; width: 9px; height: 9px; border-radius: 50%;
                                   background: var(--rec); margin-right: 6px; animation: sd5531-cam-blink 1s infinite; }
@keyframes sd5531-cam-blink { 50% { opacity: .25; } }
.sd5531-cam .live .off { position: absolute; inset: 0; display: grid; place-items: center; color: #fff;
                         background: #000c; font-size: 14px; }
.sd5531-cam .live .overlay { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.sd5531-cam .overlay polygon { fill: #2f6fde22; stroke: #6b9cff; stroke-width: 2; vector-effect: non-scaling-stroke; }
.sd5531-cam .overlay polygon.draft { fill: #f0b44022; stroke: #f0b440; stroke-dasharray: 6 4; }
.sd5531-cam .overlay polyline { fill: none; stroke: #f0b440; stroke-width: 2; stroke-dasharray: 6 4; vector-effect: non-scaling-stroke; }
.sd5531-cam .overlay rect { fill: none; stroke: #ff6159; stroke-width: 2; vector-effect: non-scaling-stroke; }
.sd5531-cam .overlay rect.gecko { stroke: #4cc47f; stroke-width: 3; }
.sd5531-cam .overlay rect.gecko.lost { stroke: #f0b440; stroke-dasharray: 5 4; }
.sd5531-cam .overlay polyline.trail { stroke: #4cc47f; stroke-dasharray: none; opacity: .8; }
.sd5531-cam .overlay ellipse { fill: #f0b440; stroke: #000; stroke-width: 1; vector-effect: non-scaling-stroke; }
.sd5531-cam .live.editing { cursor: crosshair; }
.sd5531-cam .btn { border: 1px solid var(--line); background: var(--panel); color: var(--ink); padding: 3px 10px;
                   font: inherit; font-size: 12px; border-radius: 6px; cursor: pointer; }
.sd5531-cam .btn.primary { background: var(--accent); border-color: var(--accent); color: #fff; }
.sd5531-cam .btn:disabled { opacity: .45; cursor: default; }
.sd5531-cam .roi-bar { display: flex; margin-top: 10px; gap: 8px; flex-wrap: wrap; align-items: center; font-size: 13px; }
.sd5531-cam .roi-actions { display: flex; gap: 6px; flex-wrap: wrap; margin-left: auto; }
.sd5531-cam .roi-note { color: var(--muted); font-size: 12px; margin-top: 8px; }
.sd5531-cam .scene { position: absolute; top: 4px; height: 18px; width: 2px; margin-left: -1px; background: var(--muted); opacity: .7; }
.sd5531-cam .scene::after { content: ""; position: absolute; inset: -4px -5px; }
.sd5531-cam dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 12px; margin: 0; }
.sd5531-cam dt { color: var(--muted); }
.sd5531-cam dd { margin: 0; font-variant-numeric: tabular-nums; }
.sd5531-cam .gauge { margin-top: 12px; }
.sd5531-cam .kv { display: flex; justify-content: space-between; gap: 8px; color: var(--muted); font-size: 12px; }
.sd5531-cam .kv.gap { margin-top: 8px; }
.sd5531-cam .hot { color: var(--rec); }
.sd5531-cam .muted { color: var(--muted); }
.sd5531-cam .meter { height: 8px; background: var(--track); border-radius: 4px; position: relative; overflow: hidden; margin-top: 4px; }
.sd5531-cam .meter b { position: absolute; inset: 0 auto 0 0; background: var(--accent); width: 0; transition: width .2s; }
.sd5531-cam .meter b.over { background: var(--warn); }
.sd5531-cam .meter i { position: absolute; top: 0; bottom: 0; left: 50%; width: 2px; background: var(--rec); }
.sd5531-cam .warn { color: var(--warn); font-size: 12px; margin-top: 10px; }
.sd5531-cam .full { grid-column: 1 / -1; }
.sd5531-cam .tl-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
.sd5531-cam .tl-head .h2 { margin: 0 auto 0 0; }
.sd5531-cam .seg button { border: 1px solid var(--line); background: var(--panel); color: var(--ink);
                          padding: 3px 10px; font: inherit; font-size: 12px; cursor: pointer; }
.sd5531-cam .seg button:first-child { border-radius: 6px 0 0 6px; }
.sd5531-cam .seg button:last-child { border-radius: 0 6px 6px 0; }
.sd5531-cam .seg button.on { background: var(--accent); color: #fff; border-color: var(--accent); }
.sd5531-cam .timeline { position: relative; height: 92px; background: var(--track); border-radius: 8px; overflow: hidden; }
.sd5531-cam .tick { position: absolute; bottom: 0; height: 100%; border-left: 1px dashed var(--line); }
.sd5531-cam .tick span { position: absolute; bottom: 4px; left: 4px; font-size: 11px; color: var(--muted); white-space: nowrap; }
.sd5531-cam .now { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--ink); opacity: .5; }
.sd5531-cam .ev { position: absolute; top: 30px; height: 26px; cursor: pointer; }
.sd5531-cam .ev::after { content: ""; position: absolute; inset: -8px -6px; }   /* larger touch target */
.sd5531-cam .ev .pre { position: absolute; top: 0; bottom: 0; right: 100%; background: var(--pre); border-radius: 4px 0 0 4px; }
.sd5531-cam .ev .body { position: absolute; inset: 0; background: var(--accent); border-radius: 4px; min-width: 4px; }
.sd5531-cam .ev.open .body { background: var(--rec); animation: sd5531-cam-blink 1.2s infinite; }
.sd5531-cam .ev.failed .body { background: var(--warn); }
.sd5531-cam .ev.sel .body { outline: 2px solid var(--ink); outline-offset: 1px; }
.sd5531-cam .ev .stamp { position: absolute; bottom: 100%; left: 0; margin-bottom: 4px; font-size: 11px;
                         white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--ink); }
.sd5531-cam .ev .stamp::before { content: ""; position: absolute; left: 0; top: 100%; height: 6px; border-left: 1px solid var(--ink); }
.sd5531-cam .ev .stamp.end { left: auto; right: 2px; }
.sd5531-cam .ev .stamp.end::before { left: auto; right: 0; border-left: 0; border-right: 1px solid var(--ink); }
.sd5531-cam .legend { display: flex; gap: 14px; font-size: 12px; color: var(--muted); margin-top: 8px; flex-wrap: wrap; }
.sd5531-cam .legend span::before { content: ""; display: inline-block; width: 12px; height: 8px; border-radius: 2px;
                                   margin-right: 5px; vertical-align: middle; background: var(--c); }
.sd5531-cam .player { display: grid; margin-top: 14px; gap: 14px; grid-template-columns: minmax(0, 2fr) minmax(220px, 1fr); }
.sd5531-cam .player video { width: 100%; border-radius: 6px; background: #000; }
.sd5531-cam table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.sd5531-cam th, .sd5531-cam td { text-align: left; padding: 7px 8px; border-bottom: 1px solid var(--line); }
.sd5531-cam th { color: var(--muted); font-weight: 500; font-size: 12px; }
.sd5531-cam tr.row { cursor: pointer; }
.sd5531-cam tr.row:hover, .sd5531-cam tr.row.sel { background: var(--track); }
.sd5531-cam .tag { font-size: 11px; padding: 1px 7px; border-radius: 999px; background: var(--track); color: var(--muted); }
.sd5531-cam .tag.ok { color: var(--ok); }
.sd5531-cam .tag.failed, .sd5531-cam .tag.partial { color: var(--warn); }
.sd5531-cam .empty { color: var(--muted); padding: 10px 0; }
.sd5531-cam .empty.notice { padding: 24px 20px; }
.sd5531-cam a { color: var(--accent); word-break: break-all; }
@media (max-width: 760px) {
  .sd5531-cam .main { grid-template-columns: 1fr; }
  .sd5531-cam .player { grid-template-columns: 1fr; }
  .sd5531-cam .hide-sm { display: none; }
}
</style>
