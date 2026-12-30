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

## PingMe 自动签到

复制 [PingMe-SignIn.module](https://raw.githubusercontent.com/oo226/quanx/main/Shadowrocket/PingMe-SignIn.module) 的链接，在小火箭「配置 → 模块 → 右上角 ＋」下载并启用。已安装的用户更新同名模块即可。无需更换主配置或开启 HTTPS 解密。

- 每天按设备时间从 00:30 到 22:30，每两小时检查一次。只在小火箭运行时执行。签到成功后记录本机日期，当天后续执行静默跳过。
- 先查签到资格、余额和视频任务状态。服务器明确表示不可签到时不提交。临时不可签到时后续仍会检查，避免漏掉当天任务。网络失败、业务失败和成功分别处理。
- 签到成功后再次查询余额。通知中的变化是两次余额查询的差额，可能包含同时发生的其他收支。复查失败不会撤销当天的成功记录。
- 按本机单账号设计，沿用原有小火箭脚本的本地参数。模块不会采集登录信息，也不会从其他客户端自动迁移数据。若提示缺少参数，本轮不会访问 PingMe。请勿把个人参数发到聊天、日志或公开仓库。
- 本版参考[怎么肥事的 Quantumult X 版 1.0.1](https://github.com/ZenmoFeiShi/Qx/blob/d737ac8c3f3311cdd3d74e3b25aed5ee1ea0da53/pingme.js) 的任务状态和余额展示方式，基于本仓库已有脚本适配。没有设置邀请码。视频需要在 PingMe 内实际观看，定时脚本不会代播或请求发放视频奖励。

## 可选的视频奖励统计

[PingMe-VideoStats.module](https://raw.githubusercontent.com/oo226/quanx/main/Shadowrocket/PingMe-VideoStats.module) 独立于签到模块，关闭它不影响签到。只需查看视频任务是否可用时，不必安装。

启用此模块需要 HTTPS 解密。如果当前配置已开启解密，启用模块会把 `api.pingmeapp.net` 加入解密范围。该主机上的其他通信也可能对代理可见。只在信任本机代理和证书时使用。若 App 不支持解密或出现连接异常，请停用此模块。

脚本只读取匹配的视频奖励响应。确认成功且金额为正时，显示本次金额、今天在本机记录的笔数和合计。只保存本地日期、笔数和合计，不发请求，不改写响应。漏收、重复响应或在同一设备切换账号都会影响统计，以 PingMe 账单为准。

## 规则来源

分组思路参考 [Johnshall 懒人配置](https://github.com/Johnshall/Shadowrocket-ADBlock-Rules-Forever) 和 [LOWERTOP 使用说明](https://github.com/LOWERTOP/Shadowrocket)。分流列表来自 [SynlenceRule](https://github.com/SynlenceLab/SynlenceRule)。广告域名来自 [AdvertisingLite](https://github.com/blackmatrix7/ios_rule_script/tree/master/rule/Shadowrocket/AdvertisingLite)，特斯拉域名参考 [Tesla 列表](https://github.com/blackmatrix7/ios_rule_script/tree/master/rule/Shadowrocket/Tesla) 并补充 `tesla.cn`。远程规则内容由各上游维护。更新规则可在小火箭中重新编译配置。
