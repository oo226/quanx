// Shadowrocket · 设备本地时间，每天最多一次。不向外发请求。
(function () {
  "use strict";
  try {
    var now = new Date();
    var day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join("-");
    var sent = "sr.pingme.v1.reminded";
    if ($persistentStore.read("sr.pingme.v1.confirmed") === day ||
        $persistentStore.read(sent) === day) return;
    $notification.post("PingMe", "每日签到", "请打开 PingMe 完成签到。已签到可忽略。");
    $persistentStore.write(day, sent);
  } catch (_) {
    // 不影响其他分流和请求。
  } finally {
    $done();
  }
}());
