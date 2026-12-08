// Opening the history page or clicking the editor Inject requests one frame.
const latestRequest = msg.topic === "thermal-history-latest";
const timestampInject = !msg.topic && typeof msg.payload === "number";

if (latestRequest || timestampInject) {
    const deviceId = String(msg.payload?.device_id || "sd5531-thermal-01").trim();
    msg.payload = [
        { device_id: deviceId },
        { sort: { received_at: -1, _id: -1 }, limit: 1 }
    ];
    node.status({ fill: "blue", shape: "dot", text: "已发出查询：最近一帧" });
    return msg;
}

const request = msg.payload;

// Only accept requests from the history player
if (
    msg.topic !== "thermal-history-query" ||
    !request ||
    typeof request !== "object"
) {
    return null;
}

const start = new Date(request.start);
const end = new Date(request.end);
const deviceId = String(request.device_id || "").trim();

if (
    !deviceId ||
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    end <= start
) {
    node.warn("Invalid thermal history query");
    return null;
}

const MAX_FRAMES = 500;

const query = {
    device_id: deviceId,
    received_at: {
        $gte: start,
        $lt: end
    }
};

const options = {
    sort: {
        received_at: 1,
        frame_id: 1
    },
    projection: {
        _id: 0,
        device_id: 1,
        received_at: 1,
        frame_id: 1,
        width: 1,
        height: 1,
        pixels: 1
    },
    limit: MAX_FRAMES
};

msg.payload = [query, options];

node.status({ fill: "blue", shape: "dot", text: "已发出查询：所选时段" });
return msg;
