/*
PingMe · Shadowrocket 定时签到
@Author：怎么肥事 https://github.com/ZenmoFeiShi/Qx
@modify 奶思做了修改，理论支持 Qx,Loon,Surge,Egern,ShadowRocket,青龙
@date 2026-04-17 14:00:00

移植自本仓库 .github/workflows/PingMe.js @ 01717690dc55
参考作者的 QX 1.0.1 功能，适配签到资格、视频任务状态和余额对账。
只向原服务查询状态和提交签到，保留原脚本的本地数据格式和请求构造逻辑。
需在当前小火箭环境中已有本人有效的签到参数。无需 HTTPS 解密。
*/
(function () {
    "use strict";
const ckKey = 'pingme_capture_v3';
const SECRET = '0fOiukQq7jXZV2GRi9LGlO';

    const successKey = 'oo226.pingme.sr.lastSuccessDay';
    const date = new Date();
    const day = [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
    let finished = false;

    function finish(title, message) {
        if (finished) return;
        finished = true;
        try {
            if (title) $notification.post('PingMe 签到', title, message || '');
        } catch (_) {
            // 通知不可用时也要正常结束脚本。
        } finally {
            $done();
        }
    }

    function isRecord(value) {
        return value !== null && typeof value === 'object' && !Array.isArray(value);
    }

    // 仅允许读取任务状态和提交日签。不在后台领取视频奖励。
    function fetchApi(path, capture) {
        if (path !== 'queryBalanceAndBonus' && path !== 'checkIn') {
            throw new Error('未知任务');
        }
        const headers = buildHeaders(capture);
        const options = {url: buildUrl(path, capture), headers: headers};
        options.timeout = 12;
        options['auto-redirect'] = false;
        return new Promise(function (resolve) {
            function fail(message) { resolve({ok: false, message: message}); }
            try {
                $httpClient.get(options, function (error, response, data) {
                    if (error || !response) return fail('网络连接失败');
                    const status = String(response.statusCode || response.status || '');
                    if (!/^(?:HTTP\/\S+\s+)?2\d\d(?:\s|$)/i.test(status)) return fail('服务请求失败');
                    try {
                        const body = data == null ? response.body : data;
                        const reply = typeof body === 'string' ? JSON.parse(body) : body;
                        if (!isRecord(reply)) return fail('返回内容无效');
                        if (reply.retcode !== 0 && reply.retcode !== '0') {
                            const code = String(reply.retcode);
                            return fail(/^-?\d{1,8}$/.test(code) ? '服务返回码 ' + code : '未确认成功');
                        }
                        resolve({ok: true, result: isRecord(reply.result) ? reply.result : {}});
                    } catch (_) { fail('未能解析服务响应'); }
                });
            } catch (_) { fail('请求未完成'); }
        });
    }

    function coins(value) {
        if (typeof value === 'string' && !/^\d+(?:\.\d+)?$/.test(value)) return null;
        if (typeof value !== 'string' && typeof value !== 'number') return null;
        const n = Number(value);
        return Number.isFinite(n) && n >= 0 && n < 1e10 ? n : null;
    }

    function amount(n) { return String(Number(n.toFixed(6))); }
    function flag(value) {
        if (value === true || value === 1 || value === '1' || value === 'true') return true;
        if (value === false || value === 0 || value === '0' || value === 'false') return false;
        return null;
    }

    function videoStatus(info) {
        const ready = flag(info.isallowvideobonus);
        if (ready === false) return '视频任务暂不可用';
        if (ready !== true) return '视频任务状态未知';
        const reward = coins(info.videobonus);
        return '视频任务可用' + (reward === null ? '' : '，每次 ' + amount(reward) + ' Coins');
    }

    function summary(before, after) {
        const lines = [];
        const b = coins(before.balance);
        const a = after ? coins(after.balance) : null;
        if (a !== null && b !== null) {
            const d = Number((a - b).toFixed(6));
            lines.push('余额 ' + amount(b) + ' → ' + amount(a) + ' Coins（' + (d > 0 ? '+' : '') + amount(d) + '）');
        } else if (a !== null) {
            lines.push('最新余额 ' + amount(a) + ' Coins');
        } else if (b !== null) {
            lines.push('查询时余额 ' + amount(b) + ' Coins');
        }
        const task = after && flag(after.isallowvideobonus) !== null ? after : before;
        lines.push(videoStatus(task));
        return lines;
    }

    async function run(capture) {
        const state = await fetchApi('queryBalanceAndBonus', capture);
        if (!state.ok) return finish('未能查询任务', state.message + '，本轮未提交签到。');
        const before = state.result;
        const allowed = flag(before.isallowcheckin);
        if (allowed === false) {
            // 暂不可签和今天已签都可能是 false，不把它当成一次成功。
            const key = 'oo226.pingme.sr.heldDay';
            if ($persistentStore.read(key) === day) return finish();
            try { $persistentStore.write(day, key); } catch (_) {}
            return finish('当前不可签到', summary(before, null).join('\n'));
        }
        // 旧版响应可能不带授权标志。仅在有有效余额或明确可签时继续。
        if (allowed !== true && (before.isallowcheckin !== undefined || coins(before.balance) === null)) {
            return finish('无法确认任务状态', '本轮未提交签到。');
        }
        const signed = await fetchApi('checkIn', capture);
        if (!signed.ok) {
            return finish('未确认签到成功', [signed.message].concat(summary(before, null)).join('\n'));
        }
        // 成功记录先于余额复查，以免复查超时触发重复签到。
        let saved = false;
        try { saved = $persistentStore.write(day, successKey) !== false; } catch (_) {}
        let check;
        try { check = await fetchApi('queryBalanceAndBonus', capture); } catch (_) {}
        const lines = summary(before, check && check.ok ? check.result : null);
        const credit = [signed.result.bonus, signed.result.checkinbonus].map(coins).find(n => n !== null);
        if (credit !== undefined) lines.unshift('本次签到奖励 ' + amount(credit) + ' Coins');
        if (!check || !check.ok || coins(check.result.balance) === null) lines.push('最新余额暂未确认');
        if (!saved) lines.push('未能保存签到日期');
        finish('签到成功', lines.join('\n'));
    }

    function startTasks() {
        if ($persistentStore.read(successKey) === day) return finish();
        const raw = $persistentStore.read(ckKey);
        if (!raw) return finish('缺少签到参数', '当前小火箭没有原脚本所需的本地数据，未发起请求。');
        let capture;
        try {
            capture = JSON.parse(raw);
        } catch (_) {
            return finish('本地数据格式错误', '未发起请求。');
        }
        if (!isRecord(capture) || !isRecord(capture.paramsRaw) ||
            !Object.keys(capture.paramsRaw).length || !isRecord(capture.headers)) {
            return finish('本地数据不完整', '未发起请求。');
        }
        run(capture).catch(function () {
            finish('未完成', '未能确认本次结果，请查看 App。');
        });
    }

    try {
        startTasks();
    } catch (_) {
        finish('运行失败', '请确认小火箭脚本环境和本地数据可用。');
    }

// 原脚本的请求构造函数
function MD5(string) {
    function RotateLeft(lValue, iShiftBits) { return (lValue << iShiftBits) | (lValue >>> (32 - iShiftBits)); }
    function AddUnsigned(lX, lY) {
        const lX4 = lX & 0x40000000, lY4 = lY & 0x40000000, lX8 = lX & 0x80000000, lY8 = lY & 0x80000000;
        const lResult = (lX & 0x3FFFFFFF) + (lY & 0x3FFFFFFF);
        if (lX4 & lY4) return lResult ^ 0x80000000 ^ lX8 ^ lY8;
        if (lX4 | lY4) return (lResult & 0x40000000) ? (lResult ^ 0xC0000000 ^ lX8 ^ lY8) : (lResult ^ 0x40000000 ^ lX8 ^ lY8);
        return lResult ^ lX8 ^ lY8;
    }
    function F(x, y, z) { return (x & y) | ((~x) & z); }
    function G(x, y, z) { return (x & z) | (y & (~z)); }
    function H(x, y, z) { return x ^ y ^ z; }
    function I(x, y, z) { return y ^ (x | (~z)); }
    function FF(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(F(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
    function GG(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(G(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
    function HH(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(H(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
    function II(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(I(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
    function ConvertToWordArray(str) {
        const lMessageLength = str.length;
        const lNumberOfWords_temp1 = lMessageLength + 8;
        const lNumberOfWords_temp2 = (lNumberOfWords_temp1 - (lNumberOfWords_temp1 % 64)) / 64;
        const lNumberOfWords = (lNumberOfWords_temp2 + 1) * 16;
        const lWordArray = Array(lNumberOfWords - 1).fill(0);
        let lBytePosition = 0, lByteCount = 0;
        while (lByteCount < lMessageLength) {
            const lWordCount = (lByteCount - (lByteCount % 4)) / 4;
            lBytePosition = (lByteCount % 4) * 8;
            lWordArray[lWordCount] |= str.charCodeAt(lByteCount) << lBytePosition;
            lByteCount++;
        }
        const lWordCount = (lByteCount - (lByteCount % 4)) / 4;
        lBytePosition = (lByteCount % 4) * 8;
        lWordArray[lWordCount] |= 0x80 << lBytePosition;
        lWordArray[lNumberOfWords - 2] = lMessageLength << 3;
        lWordArray[lNumberOfWords - 1] = lMessageLength >>> 29;
        return lWordArray;
    }
    function WordToHex(lValue) {
        let WordToHexValue = '';
        for (let lCount = 0; lCount <= 3; lCount++) {
            const lByte = (lValue >>> (lCount * 8)) & 255;
            const WordToHexValue_temp = '0' + lByte.toString(16);
            WordToHexValue += WordToHexValue_temp.substr(WordToHexValue_temp.length - 2, 2);
        }
        return WordToHexValue;
    }
    const x = ConvertToWordArray(string);
    let a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476;
    const S11 = 7, S12 = 12, S13 = 17, S14 = 22, S21 = 5, S22 = 9, S23 = 14, S24 = 20;
    const S31 = 4, S32 = 11, S33 = 16, S34 = 23, S41 = 6, S42 = 10, S43 = 15, S44 = 21;
    for (let k = 0; k < x.length; k += 16) {
        const AA = a, BB = b, CC = c, DD = d;
        a = FF(a,b,c,d,x[k+0],S11,0xD76AA478); d = FF(d,a,b,c,x[k+1],S12,0xE8C7B756); c = FF(c,d,a,b,x[k+2],S13,0x242070DB); b = FF(b,c,d,a,x[k+3],S14,0xC1BDCEEE);
        a = FF(a,b,c,d,x[k+4],S11,0xF57C0FAF); d = FF(d,a,b,c,x[k+5],S12,0x4787C62A); c = FF(c,d,a,b,x[k+6],S13,0xA8304613); b = FF(b,c,d,a,x[k+7],S14,0xFD469501);
        a = FF(a,b,c,d,x[k+8],S11,0x698098D8); d = FF(d,a,b,c,x[k+9],S12,0x8B44F7AF); c = FF(c,d,a,b,x[k+10],S13,0xFFFF5BB1); b = FF(b,c,d,a,x[k+11],S14,0x895CD7BE);
        a = FF(a,b,c,d,x[k+12],S11,0x6B901122); d = FF(d,a,b,c,x[k+13],S12,0xFD987193); c = FF(c,d,a,b,x[k+14],S13,0xA679438E); b = FF(b,c,d,a,x[k+15],S14,0x49B40821);
        a = GG(a,b,c,d,x[k+1],S21,0xF61E2562); d = GG(d,a,b,c,x[k+6],S22,0xC040B340); c = GG(c,d,a,b,x[k+11],S23,0x265E5A51); b = GG(b,c,d,a,x[k+0],S24,0xE9B6C7AA);
        a = GG(a,b,c,d,x[k+5],S21,0xD62F105D); d = GG(d,a,b,c,x[k+10],S22,0x02441453); c = GG(c,d,a,b,x[k+15],S23,0xD8A1E681); b = GG(b,c,d,a,x[k+4],S24,0xE7D3FBC8);
        a = GG(a,b,c,d,x[k+9],S21,0x21E1CDE6); d = GG(d,a,b,c,x[k+14],S22,0xC33707D6); c = GG(c,d,a,b,x[k+3],S23,0xF4D50D87); b = GG(b,c,d,a,x[k+8],S24,0x455A14ED);
        a = GG(a,b,c,d,x[k+13],S21,0xA9E3E905); d = GG(d,a,b,c,x[k+2],S22,0xFCEFA3F8); c = GG(c,d,a,b,x[k+7],S23,0x676F02D9); b = GG(b,c,d,a,x[k+12],S24,0x8D2A4C8A);
        a = HH(a,b,c,d,x[k+5],S31,0xFFFA3942); d = HH(d,a,b,c,x[k+8],S32,0x8771F681); c = HH(c,d,a,b,x[k+11],S33,0x6D9D6122); b = HH(b,c,d,a,x[k+14],S34,0xFDE5380C);
        a = HH(a,b,c,d,x[k+1],S31,0xA4BEEA44); d = HH(d,a,b,c,x[k+4],S32,0x4BDECFA9); c = HH(c,d,a,b,x[k+7],S33,0xF6BB4B60); b = HH(b,c,d,a,x[k+10],S34,0xBEBFBC70);
        a = HH(a,b,c,d,x[k+13],S31,0x289B7EC6); d = HH(d,a,b,c,x[k+0],S32,0xEAA127FA); c = HH(c,d,a,b,x[k+3],S33,0xD4EF3085); b = HH(b,c,d,a,x[k+6],S34,0x04881D05);
        a = HH(a,b,c,d,x[k+9],S31,0xD9D4D039); d = HH(d,a,b,c,x[k+12],S32,0xE6DB99E5); c = HH(c,d,a,b,x[k+15],S33,0x1FA27CF8); b = HH(b,c,d,a,x[k+2],S34,0xC4AC5665);
        a = II(a,b,c,d,x[k+0],S41,0xF4292244); d = II(d,a,b,c,x[k+7],S42,0x432AFF97); c = II(c,d,a,b,x[k+14],S43,0xAB9423A7); b = II(b,c,d,a,x[k+5],S44,0xFC93A039);
        a = II(a,b,c,d,x[k+12],S41,0x655B59C3); d = II(d,a,b,c,x[k+3],S42,0x8F0CCC92); c = II(c,d,a,b,x[k+10],S43,0xFFEFF47D); b = II(b,c,d,a,x[k+1],S44,0x85845DD1);
        a = II(a,b,c,d,x[k+8],S41,0x6FA87E4F); d = II(d,a,b,c,x[k+15],S42,0xFE2CE6E0); c = II(c,d,a,b,x[k+6],S43,0xA3014314); b = II(b,c,d,a,x[k+13],S44,0x4E0811A1);
        a = II(a,b,c,d,x[k+4],S41,0xF7537E82); d = II(d,a,b,c,x[k+11],S42,0xBD3AF235); c = II(c,d,a,b,x[k+2],S43,0x2AD7D2BB); b = II(b,c,d,a,x[k+9],S44,0xEB86D391);
        a = AddUnsigned(a,AA); b = AddUnsigned(b,BB); c = AddUnsigned(c,CC); d = AddUnsigned(d,DD);
    }
    return (WordToHex(a) + WordToHex(b) + WordToHex(c) + WordToHex(d)).toLowerCase();
}

function getUTCSignDate() {
    const now = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${now.getUTCFullYear()}-${pad(now.getUTCMonth()+1)}-${pad(now.getUTCDate())} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())}`;
}

function buildSignedParamsRaw(capture) {
    const params = {};
    Object.keys(capture.paramsRaw || {}).forEach(k => {
        if (k !== 'sign' && k !== 'signDate') params[k] = capture.paramsRaw[k];
    });
    params.signDate = getUTCSignDate();
    const signBase = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
    params.sign = MD5(signBase + SECRET);
    return params;
}

function buildUrl(path, capture) {
    const params = buildSignedParamsRaw(capture);
    const qs = Object.keys(params).map(k => `${k}=${encodeURIComponent(params[k])}`).join('&');
    return `https://api.pingmeapp.net/app/${path}?${qs}`;
}

function cloneHeaders(headers) {
    const out = {};
    Object.keys(headers || {}).forEach(k => out[k] = headers[k]);
    return out;
}

function buildHeaders(capture) {
    const headers = cloneHeaders(capture.headers || {});
    delete headers['Content-Length']; delete headers['content-length'];
    delete headers[':authority']; delete headers[':method']; delete headers[':path']; delete headers[':scheme'];
    headers['Host'] = 'api.pingmeapp.net';
    headers['Accept'] = headers['Accept'] || 'application/json';
    return headers;
}
}());
