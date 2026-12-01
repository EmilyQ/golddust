'use strict';

/**
 * 隐藏窗口 printToPDF；由 API 子进程调用，30s 强退兜底，禁止常驻 GUI。
 * 用法: electron scripts/export-note-pdf.js <htmlPath> <outPdfPath> <docTitle>
 */

const fs = require('fs');
const path = require('path');
const { app, BrowserWindow } = require('electron');

const htmlPath = path.resolve(process.argv[2] || '');
const outPath = path.resolve(process.argv[3] || '');
const docTitle = String(process.argv[4] || '文档')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

function fail(msg, code) {
  console.error('[export-note-pdf]', msg);
  if (app && app.exit) app.exit(code || 1);
  else process.exit(code || 1);
}

const watchdog = setTimeout(() => fail('timeout 30s', 2), 30000);
watchdog.unref();

if (!htmlPath || !outPath || !fs.existsSync(htmlPath)) {
  fail('missing html input', 1);
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: 900,
    height: 1200,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  try {
    await win.loadFile(htmlPath);
    await new Promise((r) => setTimeout(r, 120));
    const pdf = await win.webContents.printToPDF({
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: `<div></div>
<style>*{margin:0;padding:0;font-family:-apple-system,sans-serif}</style>
<div style="width:100%;font-size:9px;color:#646a73;text-align:center;padding:0 40px;">
  ${docTitle}
</div>`,
      footerTemplate:
        '<div style="width:100%;font-size:8px;color:#8f959e;text-align:center;"><span class="pageNumber"></span> / <span class="totalPages"></span></div>',
      margins: { marginType: 'default' },
    });
    fs.writeFileSync(outPath, pdf);
    clearTimeout(watchdog);
    await win.destroy();
    app.exit(0);
  } catch (err) {
    clearTimeout(watchdog);
    try {
      win.destroy();
    } catch {
      /* ignore */
    }
    fail(err.message || String(err), 1);
  }
});

app.on('window-all-closed', () => {
  clearTimeout(watchdog);
  app.exit(0);
});