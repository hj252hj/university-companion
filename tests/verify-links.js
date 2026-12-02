/* 真实系统浏览器点验：Node 原生 WebSocket + CDP，不依赖 agent-browser 会话。
   用法：先启动系统 Chrome：chrome --remote-debugging-port=9222 --user-data-dir=<临时目录>
   然后 node tests/verify-links.js */
const targets = [
  ['src-fund', 'http://www.shanxi.gov.cn/zfxxgk/zfxxgkzl/zc/xzgfxwj/bmgfxwj1/szfzcbm_76475/sczt_76483/202310/t20231031_9417424.shtml'],
  ['src-cet', 'https://cet-kw.neea.cn/Home/CommonProblem'],
  ['src-ntce', 'https://www.ahzsks.cn/jslks/8610.htm']
];
function send(ws, id, method, params) { return new Promise(resolve => { const h = e => { const j = JSON.parse(e.data); if (j.id === id) { ws.removeEventListener('message', h); resolve(j.result); } }; ws.addEventListener('message', h); ws.send(JSON.stringify({ id, method, params })); }); }
async function main() {
  const list = await (await fetch('http://localhost:9222/json/list')).json();
  const results = [];
  for (const [id, url] of targets) {
    const created = await (await fetch('http://localhost:9222/json/new?' + encodeURIComponent(url), { method: 'PUT' })).json();
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise(r => { ws.onopen = r; });
    await new Promise(r => setTimeout(r, 8000));
    const title = await send(ws, 1, 'Runtime.evaluate', { expression: 'document.title', returnByValue: true });
    const body = await send(ws, 2, 'Runtime.evaluate', { expression: 'document.body ? document.body.textContent.replace(/\\s+/g," ").slice(0,500) : ""', returnByValue: true });
    results.push({ id, url, title: title.result.value, body: body.result.value });
    await send(ws, 3, 'Page.close', {});
    ws.close();
  }
  console.log(JSON.stringify(results, null, 2));
}
main().catch(e => { console.error(e.message); process.exit(1); });