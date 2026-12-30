// Shadowrocket · PingMe 签到结果。仅供本人设备使用。
// 只读取本次响应的状态，不修改返回内容。仅持久化设备本地日期。
(function () {
  "use strict";
  try {
    if (typeof $response === "undefined" || !$response) return;
    var status = $response.statusCode || $response.status || "";
    if (!/^(?:HTTP\/\S+\s+)?2\d\d(?:\s|$)/i.test(String(status))) return;
    var body = $response.body;
    if (typeof body !== "string" || !body || body.length > 65536) return;
    var result = JSON.parse(body);
    if (!result || (result.retcode !== 0 && result.retcode !== "0")) return;

    var now = new Date();
    var day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join("-");
    var key = "sr.pingme.v1.confirmed";
    if ($persistentStore.read(key) === day) return;
    if ($persistentStore.write(day, key) === false) return;
    $notification.post("PingMe", "今天的签到已记录", "签到接口已返回成功。");
  } catch (_) {
    // 异常或响应格式变化时不记录成功，也不输出原始内容。
  } finally {
    $done({});
  }
}());
