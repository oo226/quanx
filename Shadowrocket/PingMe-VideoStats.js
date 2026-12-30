// Shadowrocket · 只读统计本机 PingMe 视频奖励回执。仅限本人设备。
// 不发起请求，不读取请求内容，不改写响应。只保存日期、计数和金额合计。
(function () {
    'use strict';
    const key = 'oo226.pingme.sr.videoReceipts.v1';
    try {
        if (typeof $response === 'undefined' || !$response) return;
        const status = String($response.statusCode || $response.status || '');
        if (!/^(?:HTTP\/\S+\s+)?2\d\d(?:\s|$)/i.test(status)) return;
        const body = $response.body;
        if (typeof body !== 'string' || !body || body.length > 65536) return;
        const data = JSON.parse(body);
        if (!data || (data.retcode !== 0 && data.retcode !== '0') || !data.result) return;
        const result = data.result;
        const value = result.bonus == null ? result.videobonus : result.bonus;
        if (typeof value !== 'number' && typeof value !== 'string') return;
        if (!/^\d+(?:\.\d{1,6})?$/.test(String(value))) return;
        const units = Math.round(Number(value) * 1000000);
        if (!Number.isSafeInteger(units) || units <= 0) return;

        const now = new Date();
        const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
        let prev;
        try { prev = JSON.parse($persistentStore.read(key) || 'null'); } catch (_) {}
        if (!prev || prev.day !== day || !Number.isSafeInteger(prev.count) || prev.count < 0 ||
            !Number.isSafeInteger(prev.units) || prev.units < 0) {
            prev = {day: day, count: 0, units: 0};
        }
        const total = {day: day, count: prev.count + 1, units: prev.units + units};
        if (!Number.isSafeInteger(total.units) || !Number.isSafeInteger(total.count)) return;
        const saved = $persistentStore.write(JSON.stringify(total), key) !== false;
        const sum = saved ? '本机今天记录 ' + total.count + ' 笔，共 ' + total.units / 1000000 + ' Coins' : '本次记录未保存';
        $notification.post('PingMe 视频奖励', '本次 +' + units / 1000000 + ' Coins', sum);
    } catch (_) {
        // 无法核实奖励金额时不计入，也不输出原始响应。
    } finally {
        $done({});
    }
}());
