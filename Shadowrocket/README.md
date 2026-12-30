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

## PingMe 自动签到（可选）

复制 [PingMe-SignIn.module](https://raw.githubusercontent.com/oo226/quanx/main/Shadowrocket/PingMe-SignIn.module) 的链接，在小火箭「配置 → 模块 → 右上角 ＋」中下载并启用。使用已有配置即可，不需要替换主配置或开启 HTTPS 解密。

- 模块运行 [PingMe.js](./PingMe.js)，沿用本仓库原签到脚本的本地参数格式。需要当前设备的小火箭里已存有本人有效的签到参数。模块不会获取登录信息，也不会从 Egern 或 Surge 自动迁移数据。提示缺少参数时没有发出签到请求。不要将账号数据写入公开仓库或发到聊天中。
- 按设备本地时间每天从 00:30 到 22:30，每两小时检查一次，共 12 次。尚未签到成功时会尝试签到，记录成功后当天剩余时段会静默跳过。按单账号设计，日期记录保存在本机。请确保小火箭在计划时间运行。
- 仅执行签到。只有 HTTP 成功且接口返回成功码才会记录成功。网络或业务失败时显示错误，不显示原始请求、账号或响应内容。
- 模块引用固定版本的脚本。原来的 Egern、Surge 配置保持不变，请避免让多个客户端同时执行同一账号的任务。若曾装过旧提醒版，请在设备上停用它。

## 规则来源

分组思路参考 [Johnshall 懒人配置](https://github.com/Johnshall/Shadowrocket-ADBlock-Rules-Forever) 和 [LOWERTOP 使用说明](https://github.com/LOWERTOP/Shadowrocket)。分流列表来自 [SynlenceRule](https://github.com/SynlenceLab/SynlenceRule)。广告域名来自 [AdvertisingLite](https://github.com/blackmatrix7/ios_rule_script/tree/master/rule/Shadowrocket/AdvertisingLite)，特斯拉域名参考 [Tesla 列表](https://github.com/blackmatrix7/ios_rule_script/tree/master/rule/Shadowrocket/Tesla) 并补充 `tesla.cn`。远程规则内容由各上游维护。更新规则可在小火箭中重新编译配置。
