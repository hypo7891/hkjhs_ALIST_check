const http = require('http');
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'db.json');
const HTML_FILE = path.join(__dirname, '長官版輔導看板.html');

http.createServer((req, res) => {
  // 允許跨網域請求 (CORS)，讓 1campus 網頁能把資料傳進來
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');

  const url = new URL(req.url, 'http://localhost:8888');

  if (url.pathname === '/update') {
    const c = url.searchParams.get('c');
    const t = url.searchParams.get('t');
    const f = url.searchParams.get('f');
    const cr = url.searchParams.get('cr');

    if (c && t && f && cr) {
      const now = new Date();
      const timeStr = now.toLocaleDateString('zh-TW') + ' ' + now.toLocaleTimeString('zh-TW', { hour12: false });

      // 1. 讀取並更新本地 JSON 資料庫 (避免重啟伺服器資料遺失)
      let data = {};
      if (fs.existsSync(DATA_FILE)) {
        try { data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')); } catch(e) {}
      }
      data[c] = { time: timeStr, t, f, cr };
      fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');

      // 2. 自動產出最新版超美 HTML 給長官看
      let tableHtml = '';
      Object.keys(data).sort().forEach(cls => {
        let d = data[cls];
        let color = parseFloat(d.cr) >= 100 ? '#10b981' : '#f59e0b';
        tableHtml += `<tr style="border-bottom: 1px solid #334155;">
          <td style="padding: 15px;">${d.time}</td>
          <td style="padding: 15px; color:#38bdf8; font-weight:bold">${cls}</td>
          <td style="padding: 15px; color:#ef4444">${d.t}</td>
          <td style="padding: 15px; color:#10b981">${d.f}</td>
          <td style="padding: 15px; color:${color}; font-weight:bold">${d.cr}%</td>
        </tr>`;
      });

      const htmlContent = `
<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>輔導完成度看板</title>
<style>
  body { font-family: system-ui, sans-serif; background: #0f172a; color: #f8fafc; margin: 0; padding: 20px; }
  .container { max-width: 900px; margin: 20px auto; background: #1e293b; padding: 30px; border-radius: 12px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
  h1 { text-align: center; color: #38bdf8; font-size: 24px; }
  table { width: 100%; border-collapse: collapse; text-align: center; margin-top:20px; font-size: 16px; }
  th { background: #0f172a; color: #94a3b8; padding: 15px; white-space: nowrap; }
  @media (max-width: 600px) { table { font-size: 14px; } th, td { padding: 10px 5px; } }
</style></head>
<body><div class="container">
  <h1>📊 各班輔導完成度監測看板 (本機自動產生版)</h1>
  <p style="text-align:center; color:#94a3b8; font-size:14px;">（最新即時資料）檔案位置：${HTML_FILE}</p>
  <table><tr><th>最後更新時間</th><th>班級</th><th>應填</th><th>已填</th><th>完成率</th></tr>
  ${tableHtml}
  </table>
</div></body></html>`;

      fs.writeFileSync(HTML_FILE, htmlContent, 'utf-8');
      console.log(`✅ 已更新班級：${c} (${cr}%) => ${HTML_FILE}`);
      res.end('OK');
    } else {
      res.end('Missing parameters');
    }
  } else {
    res.end('Server is running! Ready to receive data.');
  }
}).listen(8888, () => {
  console.log(`
=========================================
 🟢 本機資料接收伺服器已啟動！
-----------------------------------------
 服務持續監聽中，請勿關閉此視窗或終端機。
 您的資料將會被自動彙整寫入並產生：
 📄 ${HTML_FILE}
=========================================
  `);
});
