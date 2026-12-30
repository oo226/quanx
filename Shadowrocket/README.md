# Shadowrocket 日常分流

把 [主配置链接](https://raw.githubusercontent.com/oo226/quanx/main/Shadowrocket/Shadowrocket.conf) 复制到小火箭的「配置 → 右上角 ＋」，下载后点文件 → 使用配置。首页将「全局路由」选为「配置」，选一个可用节点并重新连接。保留原来的节点订阅。主配置无需证书，不含脚本。

## 默认线路

| 服务 | 默认行为 | 调整方式 |
| --- | --- | --- |
| Tesla | 中国及国际常用域名优先直连 | 内置 13 条域名后缀规则，优先于全球代理列表 |
| ChatGPT、Gemini 等 | AI 组跟随首页 | 可将 AI 单独选为美国节点等地区组 |
| YouTube、Telegram、Netflix 等 | 各自跟随首页 | 可分别选择地区 |
| 苹果服务、哔哩哔哩、PingMe | 直连 | 各组都可以切换到代理 |
| 广告过滤 | 拦截已知广告域名 | 出现误拦截时可暂将此组切到 DIRECT 测试，排查后切回 REJECT |
| 其他流量 | 国内规则和中国 IP 直连，其余走代理 | 按主配置的规则顺序匹配 |

点当前配置旁的 ⓘ → 代理分组。地区组按节点名称匹配，在组内测速，名称不匹配或组为空时保留 PROXY。若直连域名解析失败，本配置不会自动改用代理。广告过滤仅覆盖部分域名，无法保证去掉视频内嵌或同域广告。

在「配置 → 测试规则」分别输入 `owner-api.vn.cloud.tesla.cn`、`auth.tesla.com`、`chatgpt.com` 和 `ad.doubleclick.net`，预期为 DIRECT、DIRECT、AI 和广告过滤。已有模块可能覆盖主配置。域名规则无法识别整个 App 使用的所有第三方服务。

## 可选的 PingMe 模块

在「配置 → 模块 → 右上角 ＋」粘贴 [模块链接](https://raw.githubusercontent.com/oo226/quanx/main/Shadowrocket/PingMe.module)，下载并启用。

- 每天按设备时间 08:30 提醒一次。需要允许小火箭通知，定时任务取决于小火箭是否在运行。请在 PingMe 内手动签到。
- 只用提醒时保持 HTTPS 解密关闭。若当前配置已开启解密，启用本模块会新增 `api.pingmeapp.net` 解密范围。该主机上的其他通信也可能被代理查看。仅在信任设备和证书配置时使用该功能。
- 当小火箭能读取签到响应时，结果脚本仅在 HTTP 2xx 且业务码为 0 时记录设备当天的日期。已记录的当天不再提醒。若没有记录到，提醒可能照常出现，请以 App 内结果为准。
- 两个脚本只存本地日期，不读取登录参数，不发起网络请求，也不代签或领取视频奖励。每台设备共用同一份日期记录。模块脚本固定到特定提交版本，避免跟随分支自动替换。
- 需要停用时关闭模块，主配置仍能独立使用。如果系统或应用拒绝解密，直接关闭模块即可。

## 规则来源

分组思路参考 [Johnshall 懒人配置](https://github.com/Johnshall/Shadowrocket-ADBlock-Rules-Forever) 和 [LOWERTOP 使用说明](https://github.com/LOWERTOP/Shadowrocket)。分流列表来自 [SynlenceRule](https://github.com/SynlenceLab/SynlenceRule)。广告域名来自 [AdvertisingLite](https://github.com/blackmatrix7/ios_rule_script/tree/master/rule/Shadowrocket/AdvertisingLite)，特斯拉域名参考 [Tesla 列表](https://github.com/blackmatrix7/ios_rule_script/tree/master/rule/Shadowrocket/Tesla) 并补充 `tesla.cn`。远程规则内容由各上游维护。更新规则可在小火箭中重新编译配置。
