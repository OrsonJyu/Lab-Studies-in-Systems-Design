// Offline Function-node and Dashboard method checks. No network or database.
const assert = require('node:assert/strict')
const read = file => require('node:fs').readFileSync(require('node:path').join(__dirname, file), 'utf8')
const stub = { status() {}, warn() {} }
const context = new Map()
const run = file => {
  const body = new Function('msg', 'node', 'context', read(file))
  return msg => body(msg, stub, context)
}
const query = run('history-query.js')
const save = run('prepare-storage.js')
const ui = new Function(read('history-player.vue').split('<script>')[1].split('</script>')[0].replace('export default', 'return'))()
const player = { ...ui.data(), ...ui.methods, send(msg) { this.sent = msg }, $nextTick() {} }
ui.mounted.call(player)
assert.equal(player.sent.topic, 'thermal-history-latest')
assert.equal(query(player.sent).payload[1].limit, 1)
assert.equal(query({payload:123}).payload[1].sort.received_at, -1)
assert.equal(query({topic:'other',payload:{}}), null)
player.startLocal = '2026-12-03T16:07'
player.endLocal = '2026-12-03T16:09'
player.requestHistory()
const req = player.sent
assert.equal(query({...req,payload:{...req.payload,end:req.payload.start}}), null)
const [filter, opts] = query(req).payload
assert.equal(filter.received_at.$gte.toISOString(), '2026-12-03T08:07:00.000Z')
assert.equal(filter.received_at.$lt.toISOString(), '2026-12-03T08:09:00.000Z')
assert.equal(filter.device_id, player.deviceId)
assert.equal(opts.limit, 500)
assert.deepEqual(opts.sort, {received_at:1,frame_id:1})
const frame = {device_id:player.deviceId,frame_id:1,width:32,height:24,pixels:Array(768).fill(25)}
assert.equal(save({payload:{...frame,pixels:[1]}}), null)
assert.equal(save({payload:{...frame,pixels:Array(768).fill(NaN)}}), null)
const v2 = save({payload:frame}).payload[0]
assert.ok(!('captured_at' in v2))
assert.equal(save({payload:{...frame,device_id:'second'}}), null) // Shared throttle
context.clear()
const v4 = save({payload:{...frame,frame_id:2,captured_at_ms:1800000000000}}).payload[0]
assert.equal(v4.captured_at.getTime(),1800000000000)
player.loadFrames({payload:[{...v4,received_at:new Date(20)},{...v2,received_at:new Date(10)},{pixels:[]}]})
assert.deepEqual(player.frames.map(f=>f.frame_id),[1,2])
player.loadFrames({payload:[]})
assert.equal(player.frames.length,0)
console.log('PASS: storage, query, HKT conversion and player data handling')
