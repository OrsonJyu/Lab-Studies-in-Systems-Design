import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isIP } from 'node:net';
import test from 'node:test';
import vm from 'node:vm';

const flowText = fs.readFileSync(new URL('../flows/hiding.json', import.meta.url), 'utf8');
const nodes = new Map(JSON.parse(flowText).map(node => [node.id, node]));
const epoch = Date.parse('2026-12-09T08:00:00.000Z');
const day = 86400000;
const plain = value => JSON.parse(JSON.stringify(value));

function memory() {
    const values = new Map();
    return {
        get: key => values.get(key),
        set: (key, value) => values.set(key, value)
    };
}

function sandbox() {
    let now = epoch;
    let seq = 0;
    let timerSeq = 0;
    const timers = new Map();
    const queue = [];
    const contexts = new Map();
    const storedWeights = new Map();
    const storedSettings = new Map();
    const flow = memory();
    const global = memory();
    const calls = [];
    const replies = [];
    const commands = [];
    const states = [];
    const warnings = [];
    const held = [];
    const mock = { restore: null, rows: [], error: null, hold: null };

    class ClockDate extends Date {
        constructor(...args) { super(...(args.length ? args : [now])); }
        static now() { return now; }
    }

    function send(id, output, msgid) {
        if (!output) return;
        const values = Array.isArray(output) ? output : [output];
        for (const [port, value] of values.entries()) {
            const wires = nodes.get(id).wires[port] || [];
            const messages = Array.isArray(value) ? value : [value];
            for (const msg of messages) {
                if (!msg) continue;
                for (const target of wires) {
                    queue.push([target, { ...msg, _msgid: msgid }]);
                }
            }
        }
    }

    function mongoResult(id, msg) {
        const operation = msg.operation || nodes.get(id).operation;
        if (mock.error === operation) {
            queue.push(['h4_hiding_db_catch', {
                ...msg, error: { source: { name: nodes.get(id).name }, message: 'db failure' }
            }]);
            return;
        }
        let result = { acknowledged: true };
        if (operation === 'findOne') {
            result = msg.collection === 'hiding_settings' ?
                storedSettings.get(msg.payload[0]._id) ?? null : mock.restore;
        }
        if (operation === 'replaceOne' && msg.collection === 'hiding_settings') {
            const [filter, replacement, { upsert }] = msg.payload;
            if (storedSettings.has(filter._id) || upsert) storedSettings.set(replacement._id, replacement);
        }
        if (operation === 'aggregate') result = mock.rows;
        if (operation === 'deleteOne' && msg.collection === 'hiding_weights') {
            const oid = msg.payload[0].$expr.$eq[1].$toObjectId.toLowerCase();
            const row = [...storedWeights].find(([, value]) => value._id === oid);
            result = { acknowledged: true, deletedCount: row && storedWeights.delete(row[0]) ? 1 : 0 };
        }
        if (operation === 'bulkWrite') {
            let upsertedCount = 0;
            for (const entry of msg.payload[0]) {
                const { filter, update } = entry.updateOne;
                const key = filter.at.getTime();
                if (!storedWeights.has(key)) {
                    storedWeights.set(key, update.$setOnInsert);
                    upsertedCount++;
                }
            }
            result = { upsertedCount };
        }
        const { collection, operation: dynamicOp, ...retained } = msg;
        send(id, { ...retained, payload: result }, msg._msgid);
    }

    function flush() {
        for (let hops = 0; queue.length; hops++) {
            assert.ok(hops < 100, 'unexpected flow loop');
            const [id, msg] = queue.shift();
            const descriptor = nodes.get(id);
            assert.ok(descriptor, id);
            if (descriptor.type === 'function') {
                if (!contexts.has(id)) {
                    const context = memory();
                    if (descriptor.initialize) vm.runInNewContext(descriptor.initialize, { context });
                    contexts.set(id, context);
                }
                const result = vm.runInNewContext('(function () {\n' + descriptor.func + '\n})()', {
                    msg,
                    node: { send: output => send(id, output, msg._msgid), warn: message => warnings.push(message) },
                    context: contexts.get(id), flow, global, env: { get: () => undefined },
                    Date: ClockDate, Buffer,
                    setTimeout: (callback, ms) => {
                        timers.set(++timerSeq, { at: now + ms, callback });
                        return timerSeq;
                    },
                    clearTimeout: timer => timers.delete(timer)
                }, { filename: id, timeout: 1000 });
                send(id, result, msg._msgid);
            } else if (descriptor.type === 'mongodb4') {
                calls.push({ id, ...msg });
                if (mock.hold === (msg.operation || descriptor.operation)) held.push([id, msg]);
                else mongoResult(id, msg);
            } else if (descriptor.type === 'http response') {
                replies.push({ id: msg.res.id, status: msg.statusCode, body: plain(msg.payload) });
            } else if (descriptor.type === 'websocket out') {
                commands.push(JSON.parse(msg.payload));
            } else if (descriptor.type === 'ui-template') {
                states.push(plain(msg.payload));
            } else if (id === 'dfba426b966d6e32' || descriptor.type === 'catch') {
                send(id, msg, msg._msgid);
            }
        }
    }

    function enter(id, fields) {
        queue.push([id, { _msgid: 'message-' + (++seq), ...fields }]);
        flush();
    }

    function http(method, path, payload, query = {}) {
        let params = {};
        const endpoint = [...nodes.values()].find(node => {
            if (node.type !== 'http in' || node.method !== method.toLowerCase()) return false;
            if (node.url === path) return true;
            const [base, parameter] = node.url.split('/:');
            if (!parameter || !path.startsWith(base + '/')) return false;
            const value = path.slice(base.length + 1);
            if (!value || value.includes('/')) return false;
            params = { [parameter]: decodeURIComponent(value) };
            return true;
        });
        assert.ok(endpoint, path);
        const id = 'request-' + (++seq);
        send(endpoint.id, {
            _msgid: id, req: { method, path, query, params },
            res: { id }, payload
        }, id);
        flush();
        return id;
    }

    function response(id, status) {
        const matched = replies.filter(reply => reply.id === id);
        assert.equal(matched.length, 1, 'expected exactly one HTTP response for ' + id);
        assert.equal(matched[0].status, status);
        return matched[0].body;
    }

    function advance(ms) {
        const end = now + ms;
        let next;
        while ((next = [...timers].sort((a, b) => a[1].at - b[1].at)[0]) && next[1].at <= end) {
            now = next[1].at;
            timers.delete(next[0]);
            next[1].callback();
            flush();
        }
        now = end;
    }

    function release() {
        for (const [id, msg] of held.splice(0)) mongoResult(id, msg);
        flush();
    }

    return {
        http, response, advance, release, mock, calls, replies, commands, states, warnings,
        storedWeights, storedSettings,
        heaterCommands: () => commands.filter(command => command.c === 'SetHeaterRange'),
        start: () => enter('h4_hiding_startup', {}),
        read: overrides => enter('dfba426b966d6e32', {
            payload: { e: 'SensorData', data: {
                pad_on: false, pad_temperature_c: 27, sht_temperature_c: 25, weight_g: 55, ...overrides
            } }
        }),
        packet: payload => enter('dfba426b966d6e32', { payload }),
        deviceCommand: payload => enter('h4_gecko_command', { payload }),
        events: kind => calls.filter(call =>
            call.operation === 'insertOne' && call.payload[0].kind === kind).map(call => call.payload[0]),
        latest: () => states.at(-1)?.heater,
        state: () => states.at(-1)
    };
}

const heater = '/hiding-api/heater';
const weights = '/hiding-api/weights';
const settings = '/hiding-api/settings';
const pathFor = table => '/hiding-api/history/' + table;

test('baseline nodes and safe Dashboard wiring are present', () => {
    const list = JSON.parse(flowText);
    assert.equal(list.length, nodes.size);
    assert.ok(flowText.includes('ws://ESP32_ADDRESS/ws'));
    for (const address of flowText.match(/(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])/g) || []) {
        if (isIP(address) === 4) assert.equal(address, '127.0.0.1', 'non-loopback IPv4 in flow');
    }
    const pages = list.filter(node => node.type === 'ui-page');
    assert.deepEqual(pages.map(page => page.id), ['h4_gecko_ui_page']);
    const [page] = pages;
    assert.equal(page.path, '/habitat');
    assert.equal(page.name, 'Hiding habitat');
    assert.equal(page.ui, 'e3736a6d6bf994a8');
    assert.equal(page.theme, 'h4_gecko_ui_theme');
    assert.equal(page.layout, 'grid');
    assert.equal(page.order, 10);
    assert.equal(nodes.get('h4_gecko_ui_group').page, page.id);
    assert.equal(nodes.get('h4_gecko_ui_template').group, 'h4_gecko_ui_group');
    for (const retired of ['h4_history_page', 'h4_history_group', 'h4_history_template']) {
        assert.equal(flowText.includes(JSON.stringify(retired)), false);
    }
    const mongodb = list.filter(node => node.type === 'mongodb4');
    assert.deepEqual(nodes.get('h4_hiding_db_catch').scope, mongodb.map(node => node.id));
    for (const node of mongodb) assert.equal(node.clientNode, '6b3fe996d1ae085f');
});

test('GET returns the exact default shape and a consistent recent device config', () => {
    const s = sandbox();
    s.start();
    const initial = {
        mode: 'off', low_c: null, high_c: null, target_c: null,
        since: new Date(epoch).toISOString(), status: 'idle', message: '', device: null
    };
    assert.deepEqual(s.response(s.http('GET', heater), 200), initial);
    assert.deepEqual(s.latest(), initial);
    const device = { heater_configured: true, heater_min_c: 29, heater_max_c: 30 };
    s.packet({ e: 'ConfigChanged', config: { ...device, unrelated: 73 } });
    const synced = {
        ...initial, mode: 'maintain', low_c: 29, high_c: 30,
        message: 'Synced from device', device
    };
    assert.deepEqual(s.response(s.http('GET', heater), 200), synced);
    assert.deepEqual(s.latest(), synced);
    s.read();
    assert.equal(s.state().data.weight_g, 55);
    s.advance(31000);
    assert.deepEqual(s.commands, []);
    assert.deepEqual(plain(s.events('heater_mode')), [{
        at: initial.since, kind: 'heater_mode', mode: 'maintain',
        low_c: 29, high_c: 30, target_c: null, min_c: 29, max_c: 30, sn: null, source: 'device'
    }]);
});

test('first reading probes once and retries once after 30 seconds without config', () => {
    const s = sandbox();
    s.start();
    s.advance(2000);
    assert.deepEqual(s.commands, []);
    s.read();
    const [first] = s.commands;
    assert.equal(first.c, 'GetConfig');
    assert.ok(Number.isInteger(first.sn) && first.sn >= 4000000000 && first.sn <= 4294967295);
    s.read();
    s.packet({ r: 'GetConfig', sn: first.sn, s: false });
    s.advance(29999);
    assert.equal(s.commands.length, 1);
    s.advance(1);
    assert.deepEqual(s.commands[1], { c: 'GetConfig', sn: first.sn + 1 });
    s.advance(90000);
    s.read();
    assert.equal(s.commands.length, 2);
    assert.equal(s.events('heater_mode').length, 0);
});

test('GetConfig reply adopts the actual range, prevents retry and can be restored', () => {
    const s = sandbox();
    s.read();
    s.advance(1000);
    const device = { heater_configured: true, heater_min_c: 29.3, heater_max_c: 30.5 };
    const [{ sn }] = s.commands;
    s.packet({ r: 'GetConfig', sn, s: true, config: device });
    const state = {
        mode: 'maintain', low_c: 29.3, high_c: 30.5, target_c: null,
        since: new Date(epoch + 1000).toISOString(), status: 'idle',
        message: 'Synced from device', device
    };
    assert.deepEqual(s.latest(), state);
    assert.deepEqual(s.response(s.http('GET', heater), 200), state);
    const [event] = s.events('heater_mode');
    assert.equal(event.sn, sn);
    assert.equal(event.source, 'device');
    s.advance(31000);
    s.packet({ e: 'ConfigChanged', config: device });
    assert.equal(s.commands.length, 1);
    assert.equal(s.events('heater_mode').length, 1);

    const next = sandbox();
    next.mock.restore = event;
    next.start();
    assert.deepEqual(next.latest(), { ...state, message: '', device: null });
    assert.deepEqual(next.commands, []);
});

test('the config retry shares the sequence without replacing a pending heater command', () => {
    const s = sandbox();
    s.read();
    s.advance(25000);
    s.read();
    s.response(s.http('POST', heater, { mode: 'maintain', low_c: 29, high_c: 30 }), 200);
    s.advance(5000);
    const [first, set, retry] = s.commands;
    assert.equal(set.sn, first.sn + 1);
    assert.deepEqual(retry, { c: 'GetConfig', sn: set.sn + 1 });
    const config = { heater_configured: true, heater_min_c: 25, heater_max_c: 26 };
    s.packet({ r: 'GetConfig', sn: retry.sn, s: true, config });
    assert.equal(s.latest().status, 'sending');
    assert.equal(s.latest().low_c, 29);
    assert.deepEqual(s.latest().device, config);
    assert.equal(s.events('heater_mode').length, 1);
    s.packet({ r: 'SetHeaterRange', sn: set.sn, s: true });
    s.advance(10000);
    assert.equal(s.latest().status, 'confirmed');
});

test('reconciliation preserves a matching until range and adopts valid off and maintain ranges', () => {
    const s = sandbox();
    s.mock.restore = { at: new Date(epoch - day), mode: 'until', target_c: 30 };
    s.start();
    for (const config of [
        { heater_configured: false, heater_min_c: 29, heater_max_c: 30 },
        { heater_configured: true, heater_min_c: '29', heater_max_c: 30 },
        { heater_configured: true, heater_min_c: 30, heater_max_c: 30.5 }
    ]) {
        s.packet({ e: 'ConfigChanged', config });
        assert.equal(s.latest().mode, 'until');
    }
    assert.equal(s.events('heater_mode').length, 0);

    s.packet({ e: 'ConfigChanged', config: {
        heater_configured: true, heater_min_c: 28, heater_max_c: 30
    } });
    assert.equal(s.latest().mode, 'maintain');
    assert.equal(s.latest().target_c, null);

    s.packet({ e: 'ConfigChanged', config: {
        heater_configured: true, heater_min_c: 4.9, heater_max_c: 5.5
    } });
    assert.equal(s.latest().mode, 'off');
    assert.equal(s.latest().low_c, null);
    assert.equal(s.latest().status, 'idle');
    assert.equal(s.latest().message, 'Synced from device');
    assert.deepEqual(s.events('heater_mode').map(event => [event.mode, event.min_c, event.source]), [
        ['maintain', 28, 'device'], ['off', 4.9, 'device']
    ]);
    assert.deepEqual(s.commands, []);
});

test('heater POST returns exactly one 400 for every invalid request', () => {
    const s = sandbox();
    const invalid = [
        Buffer.from('{'), Buffer.from('null'), [], {}, { mode: 'heat' }, { mode: 1 },
        { mode: 'maintain' }, { mode: 'maintain', low_c: '29', high_c: 30 },
        { mode: 'maintain', low_c: 29, high_c: Infinity },
        { mode: 'maintain', low_c: 19.99, high_c: 29 },
        { mode: 'maintain', low_c: 29, high_c: 35.01 },
        { mode: 'maintain', low_c: 29, high_c: 29.49 },
        { mode: 'maintain', low_c: 32, high_c: 31 },
        { mode: 'until' }, { mode: 'until', target_c: '30' }, { mode: 'until', target_c: NaN },
        { mode: 'until', target_c: 19.99 }, { mode: 'until', target_c: 35.01 }
    ];
    s.read();
    for (const body of invalid) assert.equal(typeof s.response(s.http('POST', heater, body), 400).error, 'string');
    assert.equal(s.heaterCommands().length, 0);
    assert.equal(s.events('heater_mode').length, 0);
});

test('heater POST checks freshness at 15 seconds and sends no command when offline', () => {
    const s = sandbox();
    assert.ok(s.response(s.http('POST', heater, { mode: 'off' }), 503).error);
    s.packet({ e: 'ConfigChanged', config: {} });
    assert.ok(s.response(s.http('POST', heater, { mode: 'off' }), 503).error);
    s.read();
    s.advance(15000);
    assert.equal(s.response(s.http('POST', heater, { mode: 'off' }), 200).status, 'sending');
    s.advance(1);
    assert.ok(s.response(s.http('POST', heater, { mode: 'off' }), 503).error);
    assert.equal(s.commands.length, 1);
});

test('each mode sends its exact range through the validator and persists a mode event', () => {
    const s = sandbox();
    s.read();
    const cases = [
        [{ mode: 'off' }, 5, 5.5],
        [{ mode: 'maintain', low_c: 20, high_c: 35 }, 20, 35],
        [{ mode: 'maintain', low_c: 31.8, high_c: 32.3 }, 31.8, 32.3],
        [{ mode: 'until', target_c: 20 }, 20, 20.5],
        [{ mode: 'until', target_c: 35 }, 35, 35.5]
    ];
    for (const [body, min_c, max_c] of cases) {
        const reply = s.response(s.http('POST', heater, Buffer.from(JSON.stringify(body))), 200);
        const command = s.commands.at(-1);
        assert.equal(reply.mode, body.mode);
        assert.equal(reply.status, 'sending');
        assert.equal(reply.low_c, body.low_c ?? null);
        assert.equal(reply.high_c, body.high_c ?? null);
        assert.equal(reply.target_c, body.target_c ?? null);
        assert.deepEqual(s.latest(), reply);
        assert.ok(Number.isInteger(command.sn) && command.sn >= 4000000000 && command.sn <= 4294967295);
        assert.deepEqual(command, { c: 'SetHeaterRange', sn: command.sn, min_c, max_c });
        const { at, kind, ...event } = s.events('heater_mode').at(-1);
        assert.equal(at.toISOString(), reply.since);
        assert.equal(kind, 'heater_mode');
        assert.deepEqual(plain(event), {
            mode: reply.mode, low_c: reply.low_c, high_c: reply.high_c,
            target_c: reply.target_c, min_c, max_c, sn: command.sn
        });
    }
    assert.equal(new Set(s.heaterCommands().map(command => command.sn)).size, cases.length);
});

test('until reaches once and issues off while keeping reached after its reply', () => {
    const s = sandbox();
    s.read();
    s.response(s.http('POST', heater, { mode: 'until', target_c: 30 }), 200);
    s.read({ pad_temperature_c: 29.99 });
    assert.equal(s.heaterCommands().length, 1);
    s.advance(2000);
    s.read({ pad_temperature_c: 30 });
    const off = s.commands.at(-1);
    assert.deepEqual(off, { c: 'SetHeaterRange', sn: off.sn, min_c: 5, max_c: 5.5 });
    assert.equal(s.latest().mode, 'off');
    assert.equal(s.latest().status, 'reached');
    assert.equal(s.latest().target_c, 30);
    assert.equal(s.latest().low_c, null);
    assert.equal(s.latest().high_c, null);
    assert.deepEqual(s.latest(), s.response(s.http('GET', heater), 200));
    assert.equal(s.events('heater_mode').at(-1).mode, 'off');
    assert.equal(s.events('heater_mode').at(-1).target_c, null);
    assert.deepEqual(plain(s.events('heater_reached')), [{
        at: new Date(epoch + 2000).toISOString(), kind: 'heater_reached', target_c: 30, pad_c: 30
    }]);
    s.packet({ r: 'SetHeaterRange', sn: off.sn, s: true, config: {
        heater_configured: true, heater_min_c: 5, heater_max_c: 5.5
    } });
    s.read({ pad_temperature_c: 31 });
    s.advance(11000);
    assert.equal(s.latest().status, 'reached');
    assert.equal(s.heaterCommands().length, 2);
    assert.equal(s.events('heater_mode').length, 2);
    assert.equal(s.events('heater_reached').length, 1);
});

test('only the matching heater reply updates status, and every range reply is logged', () => {
    const s = sandbox();
    s.read();
    s.response(s.http('POST', heater, { mode: 'off' }), 200);
    const stale = s.commands.at(-1).sn;
    s.response(s.http('POST', heater, { mode: 'maintain', low_c: 29, high_c: 30 }), 200);
    const current = s.commands.at(-1).sn;
    s.packet({ r: 'SetHeaterRange', sn: stale, s: true });
    s.packet({ r: 'GetConfig', sn: current, s: true });
    assert.equal(s.latest().status, 'sending');
    const config = { heater_configured: true, heater_min_c: 29, heater_max_c: 30 };
    s.packet({ r: 'SetHeaterRange', sn: current, s: false, message: 'range rejected', config });
    assert.equal(s.latest().status, 'rejected');
    assert.equal(s.latest().message, 'range rejected');
    assert.deepEqual(s.latest().device, config);
    assert.deepEqual(plain(s.events('heater_reply').at(-1)), {
        at: new Date(epoch).toISOString(), kind: 'heater_reply',
        sn: current, ok: false, message: 'range rejected', config
    });
    s.response(s.http('POST', heater, { mode: 'off' }), 200);
    s.packet({ r: 'SetHeaterRange', sn: s.commands.at(-1).sn, s: true });
    s.advance(10000);
    assert.equal(s.latest().status, 'confirmed');
    assert.equal(s.events('heater_reply').length, 3);
});

test('heater publishes no_reply at exactly 10 seconds', () => {
    const s = sandbox();
    s.read();
    s.response(s.http('POST', heater, { mode: 'off' }), 200);
    s.advance(9999);
    assert.equal(s.latest().status, 'sending');
    s.advance(1);
    assert.equal(s.latest().status, 'no_reply');
    assert.equal(s.response(s.http('GET', heater), 200).status, 'no_reply');
});

test('startup queries the latest mode without sending commands, and creates all indexes', () => {
    const s = sandbox();
    s.mock.restore = { at: new Date(epoch - day), mode: 'until', target_c: 30 };
    s.start();
    assert.deepEqual(s.latest(), {
        mode: 'until', low_c: null, high_c: null, target_c: 30,
        since: new Date(epoch - day).toISOString(), status: 'idle', message: '', device: null
    });
    assert.equal(s.commands.length, 0);
    assert.deepEqual(plain(s.calls.find(call => call.operation === 'findOne').payload), [
        { kind: 'heater_mode' }, { sort: { at: -1, _id: -1 }, maxTimeMS: 5000 }
    ]);
    assert.deepEqual(plain(s.calls.filter(call => call.operation === 'createIndex')
        .map(call => [call.collection, call.payload])), [
        ['hiding_sensor_data', [{ received_at: 1 }]],
        ['hiding_events', [{ at: 1 }]],
        ['hiding_weights', [{ at: 1 }, { unique: true }]]
    ]);
});

test('a delayed restore never overwrites a live command', () => {
    const s = sandbox();
    s.mock.hold = 'findOne';
    s.mock.restore = { at: new Date(epoch - day), mode: 'until', target_c: 30 };
    s.start();
    s.read();
    s.response(s.http('POST', heater, { mode: 'off' }), 200);
    s.release();
    assert.equal(s.latest().mode, 'off');
    assert.equal(s.latest().status, 'sending');
});

test('a delayed restore cannot overwrite a newer device range', () => {
    const s = sandbox();
    s.mock.hold = 'findOne';
    s.mock.restore = { at: new Date(epoch - day), mode: 'until', target_c: 30 };
    s.start();
    s.read();
    s.packet({ e: 'ConfigChanged', config: {
        heater_configured: true, heater_min_c: 28, heater_max_c: 30
    } });
    const latest = s.latest();
    s.release();
    assert.deepEqual(s.latest(), latest);
    assert.equal(s.latest().mode, 'maintain');
    assert.equal(s.events('heater_mode').length, 1);
    assert.equal(s.heaterCommands().length, 0);
});

test('a cached off range overrides a delayed restore of an old heating mode', () => {
    const s = sandbox();
    s.mock.hold = 'findOne';
    s.mock.restore = { at: new Date(epoch - day), mode: 'until', target_c: 30 };
    s.start();
    s.packet({ e: 'ConfigChanged', config: {
        heater_configured: true, heater_min_c: 5, heater_max_c: 5.5
    } });
    assert.equal(s.events('heater_mode').length, 0);
    s.release();
    assert.equal(s.latest().mode, 'off');
    assert.equal(s.latest().message, 'Synced from device');
    assert.equal(s.events('heater_mode').at(-1).source, 'device');
    assert.deepEqual(s.commands, []);
});

test('the 08:56:52 chatter and 08:57:10 sustained heating form one session', () => {
    const s = sandbox();
    const started = Date.parse('2026-12-09T08:56:52Z');
    s.advance(started - epoch);
    let previous = 0;

    function sample(seconds, pad_on, pad_temperature_c, sht_temperature_c = 25) {
        s.advance((seconds - previous) * 1000);
        s.read({ pad_on, pad_temperature_c, sht_temperature_c });
        previous = seconds;
    }

    // Reported timestamps and temperatures are retained. Fill the omitted slots with
    // representative readings that account for the seven reported short pulses.
    for (const [seconds, on, pad] of [
        [0, true, 28.98], [1, false, null], [2, false, 29.02],
        [3, true, 28.98], [4, false, null], [5, false, 29.02],
        [6, true, 28.98], [7, false, null],
        [8, true, null], [9, false, null], [10, true, 28.98], [11, false, null],
        [12, true, 28.98], [13, false, null], [14, true, 28.98], [15, false, null],
        [16, false, 29.02], [17, false, 29.02]
    ]) sample(seconds, on, pad);
    for (let seconds = 18; seconds <= 28; seconds++) sample(seconds, true, 28.98);
    sample(29, false, null, null);
    for (let seconds = 30; seconds <= 58; seconds++) sample(seconds, false, 29.02, 25.2);
    assert.equal(s.events('heating_session').length, 0);
    sample(59, false, 29.02, 25.2);

    const start = '2026-12-09T08:56:52.000Z';
    const end = '2026-12-09T08:57:21.000Z';
    assert.deepEqual(plain(s.events('heating_session')), [{
        at: end, kind: 'heating_session', start, end, duration_s: 29, switches: 8,
        start_pad_c: 28.98, end_pad_c: 29.02, air_c: 25.2
    }]);
});

test('a missing pad flag counts as off, and clean sessions use the closest finite temperatures', () => {
    const s = sandbox();
    s.read({ pad_on: false, pad_temperature_c: 26.5, sht_temperature_c: null });
    s.advance(1000);
    s.read({ pad_on: true, pad_temperature_c: null, sht_temperature_c: null });
    s.advance(2000);
    s.read({ pad_on: true, pad_temperature_c: 28.5, sht_temperature_c: 24 });
    s.advance(2000);
    s.packet({ e: 'SensorData', data: { pad_temperature_c: null, sht_temperature_c: null } });
    s.advance(500);
    s.read({ pad_on: false, pad_temperature_c: 31.25, sht_temperature_c: null });
    s.advance(500);
    s.read({ pad_on: false, pad_temperature_c: null, sht_temperature_c: 25.2 });
    s.advance(28999);
    assert.equal(s.events('heating_session').length, 0);
    s.advance(1);
    s.read({ pad_on: true, pad_temperature_c: 30, sht_temperature_c: 25.5 });
    const start = new Date(epoch + 1000).toISOString();
    const end = new Date(epoch + 5000).toISOString();
    assert.deepEqual(plain(s.events('heating_session')), [{
        at: end, kind: 'heating_session', start, end, duration_s: 4, switches: 1,
        start_pad_c: 26.5, end_pad_c: 31.25, air_c: 25.2
    }]);
    s.advance(1000);
    s.read({ pad_on: false });
    s.advance(30000);
    s.read({ pad_on: false });
    const second = s.events('heating_session').at(-1);
    assert.equal(s.events('heating_session').length, 2);
    assert.equal(second.start.getTime(), epoch + 35000);
    assert.equal(second.duration_s, 1);
    assert.equal(second.switches, 1);
});

test('a telemetry gap over 30 seconds drops the session even during the off run', () => {
    const s = sandbox();
    s.read({ pad_on: true });
    s.advance(30001);
    s.read({ pad_on: false });
    s.advance(30000);
    s.read({ pad_on: false });
    assert.equal(s.events('heating_session').length, 0);

    s.read({ pad_on: true });
    s.advance(1000);
    s.read({ pad_on: false });
    s.advance(30001);
    s.read({ pad_on: false });
    assert.equal(s.events('heating_session').length, 0);
});

test('after a telemetry gap, a new session uses only the newly observed samples', () => {
    const s = sandbox();
    s.read({ pad_on: true, pad_temperature_c: 28, sht_temperature_c: 25 });
    s.advance(30001);
    s.read({ pad_on: true, pad_temperature_c: null, sht_temperature_c: null });
    s.advance(1000);
    s.read({ pad_on: false, pad_temperature_c: null, sht_temperature_c: null });
    s.advance(30000);
    s.read({ pad_on: false, pad_temperature_c: null, sht_temperature_c: null });
    const [record] = s.events('heating_session');
    assert.equal(s.events('heating_session').length, 1);
    assert.equal(record.start.getTime(), epoch + 30001);
    assert.equal(record.duration_s, 1);
    assert.equal(record.switches, 1);
    assert.equal(record.start_pad_c, null);
    assert.equal(record.end_pad_c, null);
    assert.equal(record.air_c, null);
});

test('UI calibration logs send, matching reply and first following weight in write order', () => {
    const s = sandbox();
    s.read({ weight_g: 55.7 });
    s.mock.hold = 'insertOne';
    s.deviceCommand({ c: 'CalibrateScale', sn: 17, weight_g: 50 });
    assert.deepEqual(s.commands.at(-1), { c: 'CalibrateScale', sn: 17, weight_g: 50 });
    s.packet({ r: 'ZeroScale', sn: 17, s: true });
    s.packet({ r: 'CalibrateScale', sn: 18, s: true });
    s.packet({ r: 'CalibrateScale', sn: 17, s: true, message: 'calibrated' });
    s.read({ weight_g: 50.1 });
    s.read({ weight_g: 52 });
    const [event] = s.events('calibration');
    assert.deepEqual(plain(event), {
        _id: event._id, at: new Date(epoch).toISOString(), kind: 'calibration',
        c: 'CalibrateScale', sn: 17, reference_g: 50, weight_before_g: 55.7
    });
    assert.equal(s.calls.filter(call => call.operation === 'updateOne').length, 0);
    s.mock.hold = null;
    s.release();
    assert.deepEqual(plain(s.calls.filter(call => call.operation === 'updateOne').map(call => call.payload)), [
        [{ _id: event._id }, { $set: { ok: true, message: 'calibrated' } }],
        [{ _id: event._id }, { $set: { weight_after_g: 50.1 } }]
    ]);
    s.deviceCommand({ c: 'CalibrateScale', sn: 19, weight_g: -1 });
    assert.equal(s.commands.filter(command => command.c === 'CalibrateScale').length, 1);
    s.deviceCommand({ c: 'ZeroScale', sn: 19 });
    s.packet({ r: 'ZeroScale', sn: 19, s: false, message: 'scale busy' });
    s.read();
    const zero = s.events('calibration').at(-1);
    assert.equal(zero.reference_g, null);
    assert.deepEqual(plain(s.calls.filter(call => call.operation === 'updateOne').at(-1).payload), [
        { _id: zero._id }, { $set: { ok: false, message: 'scale busy' } }
    ]);
    assert.equal(s.calls.filter(call => call.operation === 'updateOne').length, 3);
});

test('weights validates the whole batch, accepts bounds and upserts by at', () => {
    const s = sandbox();
    const invalid = [
        null, [], {}, { weight_g: '52.3' }, { weight_g: -1000.01 }, { weight_g: 10000.01 },
        { weight_g: Infinity }, { rows: {} }, { rows: [null] }, { rows: [{ t: '42', w: 4 }] },
        { rows: [{ t: 1.5, w: 4 }] }, { rows: [{ t: 8640000000000001, w: 4 }] },
        { rows: [{ t: epoch - 5000, w: 4 }, { t: epoch, w: NaN }] }
    ];
    for (const body of invalid) assert.ok(s.response(s.http('POST', weights, body), 400).error);
    assert.equal(s.calls.length, 0);
    assert.deepEqual(s.response(s.http('POST', weights, { rows: [] }), 200), { saved: 0 });
    assert.deepEqual(s.response(s.http('POST', weights, { weight_g: -1000 }), 200), { saved: 1 });
    const rows = [{ t: epoch, w: 1 }, { t: epoch + 1, w: 10000 }, { t: epoch + 1, w: 2 }];
    assert.deepEqual(s.response(s.http('POST', weights, { rows }), 200), { saved: 1 });
    assert.deepEqual(s.response(s.http('POST', weights, { rows }), 200), { saved: 0 });
    assert.deepEqual(plain(s.storedWeights.get(epoch)), { weight_g: -1000, source: 'ui' });
    assert.deepEqual(plain(s.storedWeights.get(epoch + 1)), { weight_g: 10000, source: 'import' });
    const [ops, options] = s.calls.at(-1).payload;
    assert.equal(ops.length, 2);
    assert.equal(ops[1].updateOne.filter.at.getTime(), epoch + 1);
    assert.equal(ops[1].updateOne.upsert, true);
    assert.equal(options.ordered, false);
});

const weighInId = '672a6a46f53a38ec2432efc1';

test('DELETE validates a 24-character hexadecimal weigh-in id', () => {
    const s = sandbox();
    const invalid = ['short', 'g'.repeat(24), weighInId + '1', weighInId + '\n', ' ' + weighInId];
    for (const id of invalid) {
        const request = s.http('DELETE', weights + '/' + encodeURIComponent(id));
        assert.match(s.response(request, 400).error, /24 hexadecimal/);
    }
    assert.equal(s.calls.length, 0);
    assert.equal(s.replies.length, invalid.length);
});

test('DELETE removes exactly the matched weigh-in and returns 404 on retry', () => {
    const s = sandbox();
    const other = { _id: '672a6a46f53a38ec2432efc2', weight_g: 51 };
    s.storedWeights.set(epoch, { _id: weighInId, weight_g: 52 });
    s.storedWeights.set(epoch + 1, other);
    const uppercase = weighInId.toUpperCase();
    const request = s.http('DELETE', weights + '/' + uppercase);
    assert.deepEqual(s.response(request, 200), { deleted: 1 });
    const [call] = s.calls;
    assert.equal(call.collection, 'hiding_weights');
    assert.equal(call.operation, 'deleteOne');
    assert.deepEqual(plain(call.payload), [{ $expr: { $eq: ['$_id', { $toObjectId: uppercase }] } }]);
    assert.equal(s.storedWeights.has(epoch), false);
    assert.deepEqual([...s.storedWeights.values()], [other]);
    const retry = s.http('DELETE', weights + '/' + weighInId);
    assert.match(s.response(retry, 404).error, /not found/);
    assert.equal(s.replies.length, 2);
});

test('DELETE answers a database error or timeout exactly once', () => {
    const s = sandbox();
    const path = weights + '/' + weighInId;
    s.mock.error = 'deleteOne';
    assert.match(s.response(s.http('DELETE', path), 500).error, /database request failed/);
    s.mock.error = null;

    s.mock.hold = 'deleteOne';
    const slow = s.http('DELETE', path);
    s.advance(7999);
    assert.equal(s.replies.some(reply => reply.id === slow), false);
    s.advance(1);
    s.mock.hold = null;
    s.release();
    assert.match(s.response(slow, 500).error, /request timed out/);
    assert.equal(s.replies.length, 2);
});

const ranges = {
    air_c: { min: 0, max: 50 },
    humidity_pct: { min: 0, max: 100 },
    weight_g: { min: 0, max: 10000 }
};

test('healthy ranges GET returns the documented defaults when the singleton is absent', () => {
    const s = sandbox();
    assert.deepEqual(s.response(s.http('GET', settings), 200), {
        air_c: { min: 24, max: 29 },
        humidity_pct: { min: 30, max: 40 },
        weight_g: { min: null, max: null },
        updated_at: null
    });
    const [read] = s.calls;
    assert.equal(read.collection, 'hiding_settings');
    assert.equal(read.operation, 'findOne');
    assert.deepEqual(plain(read.payload[0]), { _id: 'healthy_ranges' });
    assert.equal(s.storedSettings.size, 0);
});

test('healthy ranges PUT replaces the singleton and round-trips ISO timestamps', () => {
    const s = sandbox();
    const first = s.response(s.http('PUT', settings, Buffer.from(JSON.stringify(ranges))), 200);
    assert.deepEqual(first, { ...ranges, updated_at: new Date(epoch).toISOString() });

    const [write] = s.calls;
    assert.equal(write.collection, 'hiding_settings');
    assert.equal(write.operation, 'replaceOne');
    const [filter, replacement, options] = write.payload;
    assert.deepEqual(plain(filter), { _id: 'healthy_ranges' });
    assert.equal(replacement._id, filter._id);
    assert.ok(replacement.updated_at instanceof Date);
    assert.deepEqual(plain(replacement), { _id: 'healthy_ranges', ...first });
    assert.deepEqual(plain(options), { upsert: true });
    assert.deepEqual(s.response(s.http('GET', settings), 200), first);

    s.advance(1000);
    const next = {
        air_c: { min: null, max: null }, humidity_pct: { min: 30.5, max: 40.25 },
        weight_g: { min: 50, max: 100 }
    };
    s.storedSettings.set(filter._id, { ...replacement, obsolete: true });
    const second = s.response(s.http('PUT', settings, next), 200);
    assert.deepEqual(second, { ...next, updated_at: new Date(epoch + 1000).toISOString() });
    assert.deepEqual(s.response(s.http('GET', settings), 200), second);
    assert.equal(s.storedSettings.size, 1);
    assert.equal(Object.hasOwn(s.storedSettings.get(filter._id), 'obsolete'), false);
});

test('healthy ranges GET exposes only the documented response fields', () => {
    const s = sandbox();
    s.storedSettings.set('healthy_ranges', {
        ...ranges, _id: 'healthy_ranges', obsolete: true, updated_at: new Date(epoch),
        air_c: { ...ranges.air_c, source: 'legacy' }
    });
    assert.deepEqual(s.response(s.http('GET', settings), 200), {
        ...ranges, updated_at: new Date(epoch).toISOString()
    });
});

test('healthy ranges PUT rejects malformed JSON, missing or unknown keys and invalid pairs', () => {
    const s = sandbox();
    const invalidBodies = [
        Buffer.from('{'), null, [], {}, { air_c: ranges.air_c, humidity_pct: ranges.humidity_pct },
        { ...ranges, updated_at: null }, { ...ranges, extra: true },
        { air_c: ranges.air_c, humidity: ranges.humidity_pct, weight_g: ranges.weight_g }
    ];
    for (const [name, { max }] of Object.entries(ranges)) {
        const invalidPairs = [
            null, [], 'disabled', {}, { min: 0 }, { max: 1 }, { min: 0, max: 1, extra: 1 },
            { min: null, max: 1 }, { min: 0, max: null }, { min: 0, max: 0 },
            { min: 2, max: 1 }, { min: -0.1, max: 1 }, { min: 0, max: max + 0.1 },
            { min: NaN, max: 1 }, { min: 0, max: Infinity }, { min: -Infinity, max: 1 },
            { min: '0', max: 1 }, { min: 0, max: '1' }, { min: false, max: 1 }
        ];
        for (const pair of invalidPairs) invalidBodies.push({ ...ranges, [name]: pair });
    }
    for (const body of invalidBodies) {
        assert.equal(typeof s.response(s.http('PUT', settings, body), 400).error, 'string');
    }
    assert.equal(s.calls.length, 0);
    assert.equal(s.replies.length, invalidBodies.length);
});

test('healthy ranges GET and PUT answer database errors and timeouts exactly once', () => {
    const s = sandbox();
    for (const [method, operation, body] of [
        ['GET', 'findOne', undefined], ['PUT', 'replaceOne', ranges]
    ]) {
        s.mock.error = operation;
        assert.match(s.response(s.http(method, settings, body), 500).error, /database request failed/);
        s.mock.error = null;

        s.mock.hold = operation;
        const slow = s.http(method, settings, body);
        s.advance(7999);
        assert.equal(s.replies.some(reply => reply.id === slow), false);
        s.advance(1);
        s.mock.hold = null;
        s.release();
        assert.match(s.response(slow, 500).error, /request timed out/);
    }
    assert.equal(s.replies.length, 4);
});

test('history validates dates, defaults to a day and limits each table to newest 5000', () => {
    const s = sandbox();
    assert.ok(s.response(s.http('GET', pathFor('unknown')), 404).error);
    for (const query of [
        { from: '2026-02-30T00:00:00Z' }, { from: '123' }, { to: '' },
        { from: ['2026-12-01'] }, { from: '2026-12-10' }, { from: '2026-11-01' }
    ]) {
        assert.ok(s.response(s.http('GET', pathFor('heating'), undefined, query), 400).error);
    }
    assert.equal(s.calls.length, 0);
    const from = new Date(epoch - day).toISOString();
    const to = new Date(epoch).toISOString();
    for (const [table, collection] of [
        ['heating', 'hiding_events'], ['calibration', 'hiding_events'], ['weights', 'hiding_weights']
    ]) {
        const body = s.response(s.http('GET', pathFor(table)), 200);
        assert.deepEqual(body, { from, to, rows: [] });
        const call = s.calls.at(-1);
        assert.equal(call.collection, collection);
        const [pipeline] = call.payload;
        assert.equal(pipeline[0].$match.at.$gte.toISOString(), from);
        assert.equal(pipeline[0].$match.at.$lte.toISOString(), to);
        assert.deepEqual(plain(pipeline[1]), { $sort: { at: -1, _id: -1 } });
        assert.equal(pipeline[2].$limit, 5000);
    }
    assert.deepEqual(plain(s.calls[0].payload[0][0].$match.kind.$in), [
        'heater_mode', 'heater_reply', 'heater_reached', 'heating_session'
    ]);
    assert.equal(s.calls[1].payload[0][0].$match.kind, 'calibration');
    const fields = Object.keys(s.calls[1].payload[0][3].$project).filter(key => key !== '_id');
    assert.deepEqual(fields, ['t', 'c', 'reference_g', 'weight_before_g', 'ok', 'message', 'weight_after_g']);
    assert.deepEqual(Object.keys(s.calls[2].payload[0][3].$project), ['_id', 't', 'weight_g', 'id']);
    const explicitTo = '2026-12-01T00:00:00.000Z';
    assert.equal(s.response(s.http('GET', pathFor('heating'), undefined, { to: explicitTo }), 200).from,
        '2026-11-30T00:00:00.000Z');
});

test('climate pipeline uses MongoDB 4.4 expressions and raises the bucket before limiting', () => {
    const s = sandbox();
    function operators(value) {
        if (!value || typeof value !== 'object') return [];
        return Object.keys(value).filter(key => key.startsWith('$')).concat(Object.values(value).flatMap(operators));
    }
    const supported = new Set([
        '$match', '$gte', '$lte', '$group', '$let', '$subtract', '$mod', '$add', '$toLong',
        '$avg', '$sum', '$cond', '$eq', '$sort', '$limit', '$project', '$toDate', '$round'
    ]);
    for (const [span, request, effective] of [[day, undefined, 60], [31 * day, '60', 600], [day, '3600', 3600]]) {
        const from = new Date(epoch - span).toISOString();
        const query = { from, bucket: request };
        const body = s.response(s.http('GET', pathFor('climate'), undefined, query), 200);
        assert.deepEqual(body, { from, to: new Date(epoch).toISOString(), bucket: effective, rows: [] });
        const call = s.calls.at(-1);
        const [pipeline] = call.payload;
        assert.equal(call.collection, 'hiding_sensor_data');
        assert.equal(pipeline[0].$match.received_at.$gte.toISOString(), from);
        const group = pipeline[1].$group;
        assert.equal(group._id.$let.in.$subtract[1].$mod[1], effective * 1000);
        assert.deepEqual(plain(group.pad_on_pct), { $avg: { $cond: [{ $eq: ['$data.pad_on', true] }, 100, 0] } });
        assert.deepEqual(plain(pipeline[2]), { $sort: { _id: -1 } });
        assert.equal(pipeline[3].$limit, 5000);
        const projection = pipeline[4].$project;
        for (const name of ['air_c', 'humidity_pct', 'pad_c', 'weight_g', 'pad_on_pct']) {
            assert.deepEqual(plain(projection[name].$round), ['$' + name, 2]);
        }
        for (const operator of operators(pipeline)) assert.ok(supported.has(operator), operator);
    }
    assert.ok(s.response(s.http('GET', pathFor('climate'), undefined, { bucket: '30' }), 400).error);
});

test('database errors and timeouts send one HTTP response per query, including heater events', () => {
    const s = sandbox();
    s.read();
    for (const [method, path, body, operation] of [
        ['GET', pathFor('climate'), undefined, 'aggregate'],
        ['POST', weights, { weight_g: 10 }, 'bulkWrite'],
        ['POST', heater, { mode: 'off' }, 'insertOne']
    ]) {
        s.mock.error = operation;
        const failed = s.http(method, path, body);
        assert.ok(s.response(failed, 500).error);
        s.mock.error = null;

        s.mock.hold = operation;
        const timedOut = s.http(method, path, body);
        assert.equal(s.replies.filter(reply => reply.id === timedOut).length, 0);
        s.advance(7999);
        assert.equal(s.replies.filter(reply => reply.id === timedOut).length, 0);
        s.advance(1);
        s.mock.hold = null;
        s.release();
        assert.match(s.response(timedOut, 500).error, /timed out/);
        s.read();
    }
    assert.equal(s.replies.length, 6);
    const healthy = s.http('POST', heater, { mode: 'off' });
    assert.equal(s.response(healthy, 200).status, 'sending');
});

test('queued heater writes keep the correct HTTP correlation when completions arrive late', () => {
    const s = sandbox();
    s.read();
    s.mock.hold = 'insertOne';
    const first = s.http('POST', heater, { mode: 'off' });
    const second = s.http('POST', heater, { mode: 'until', target_c: 30 });
    s.mock.hold = null;
    s.release();
    assert.equal(s.response(first, 200).mode, 'off');
    assert.equal(s.response(second, 200).mode, 'until');
});

test('the heater off range is not shown as a warm-up target', () => {
    const merge = state => vm.runInNewContext(`(function () {${nodes.get('h4_gecko_ui_merge').func}\n})()`, {
        msg: { payload: state }, context: memory(), Date, Number, Object, Array, Math, Infinity
    }).payload.warmup;
    assert.equal(merge({ e: 'ConfigChanged', config: { heater_configured: true, heater_max_c: 5.5 } }), null);
    assert.equal(merge({ e: 'ConfigChanged', config: { heater_configured: true, heater_max_c: 30 } }).target, 30);
});
