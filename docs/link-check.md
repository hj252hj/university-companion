# A 级来源链接真实浏览器点验记录

点验方式：本机系统 Chrome（独立临时用户目录，非 agent-browser 代理会话）+ Node 原生 WebSocket CDP 读取页面正文；不可达时再用 web_fetch / web 搜索通道复核内容。脚本：`tests/verify-links.js`（需先启动系统 Chrome：`chrome --remote-debugging-port=9222 --user-data-dir=<临时目录>`）。
点验日期：2026-12-02。

| 来源 | URL | 系统 Chrome 实测 | 处理 |
|---|---|---|---|
| src-fund 学生资助资金管理办法（山西省政府网转发件） | http://www.shanxi.gov.cn/...t20231031_9417424.shtml | **HTTP ERROR 404**（本机网络路径） | 保留：web_fetch 已核验全文；卡内注明"本机 404，请换当地教育局/学校资助中心同文号文件" |
| src-cet CET 报名网常见问题 | https://cet-kw.neea.cn/Home/CommonProblem | **ERR_SSL_PROTOCOL_ERROR / 空响应**（http/https 均试过） | 保留：web 搜索+web_fetch 已核验报考资格原文；卡内注明 TLS 限制，建议改走 cet-bm.neea.edu.cn 或本校教务处通知 |
| src-ntce 安徽 2026 教资笔试公告 | https://www.ahzsks.cn/jslks/8610.htm | agent-browser 会话**可达**（标题正常）；系统 Chrome 直连 **ERR_CONNECTION_REFUSED** | 保留：web_fetch 已核验全文；卡内注明连接限制，以本省考试院公告为准 |

## 法院案例链接（同源记录）
- C1 上海二中院判决书：application/pdf 可达，保留并注明 PDF。
- C2 人民法院公告网：web_fetch 200 公告详情，可达。
- C3 北京法院网：可达（租房陷阱多）。
- C4 梁子湖区法院：复测 404 → **已标"链接失效·未核实"**。
- C5 湖南高院：web_fetch 200 全文，可达。
- C6 阜新法院：可达（群租合同有效）。
- C7 广州中院：实测 403 → **已标"链接失效·未核实"**。
- C8 人民法院报：可达（千余租户受偿）。
- C9 人民网以案说法：web_fetch 200，可达。
- C10 正义网：可达（甲醛房全额退款）。

## 结论
本机部分政府/考试站点存在地域或网络路径限制（404/TLS/连接拒绝），不代表源文件失效。凡本机打不开的，均已用另一通道核验原文，并在来源卡 note 中如实标注限制与替代查询途径；确属死链的（C4/C7）已降级标注。
