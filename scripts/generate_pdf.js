const fs = require('fs');
const path = require('path');
const puppeteer = require(path.join(process.cwd(), 'web/node_modules/puppeteer-core'));

async function generatePDF() {
  const mdContent = fs.readFileSync('QA_REPORT.md', 'utf8');

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>FASOO QA Audit Report - Post Fix Update</title>
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      margin: 30px 40px;
      color: #0A1068;
      background: #ffffff;
      line-height: 1.6;
    }
    h1 { color: #070CA6; border-bottom: 3px solid #CCFF00; padding-bottom: 8px; font-size: 24px; margin-top: 10px; }
    h2 { color: #0A1068; border-bottom: 2px solid #ECE4F9; padding-bottom: 6px; margin-top: 28px; font-size: 18px; }
    h3 { color: #0204BD; margin-top: 20px; font-size: 15px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 7px 10px; text-align: left; }
    th { background: #0A1068; color: #ffffff; font-weight: bold; }
    tr:nth-child(even) { background: #f8fafc; }
    code { background: #f1f5f9; padding: 2px 5px; border-radius: 4px; font-family: monospace; font-size: 11px; color: #0f172a; }
    pre { background: #0A1068; color: #f8fafc; padding: 10px; border-radius: 8px; font-size: 11px; overflow-x: auto; }
    hr { border: none; border-top: 1px solid #e2e8f0; margin: 24px 0; }
    strong { color: #0A1068; }
  </style>
</head>
<body>
  <div id="content"></div>
  <script>
    const markdown = ${JSON.stringify(mdContent)};
    document.getElementById('content').innerHTML = marked.parse(markdown);
  </script>
</body>
</html>`;

  fs.writeFileSync('temp_report.html', html);

  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox']
  });

  const page = await browser.newPage();
  await page.goto('file:///' + path.resolve('temp_report.html').replace(/\\/g, '/'), { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 800));

  await page.pdf({
    path: 'UPDATED_QA_REPORT.pdf',
    format: 'A4',
    margin: { top: '15mm', right: '12mm', bottom: '15mm', left: '12mm' },
    printBackground: true
  });

  await browser.close();
  try { fs.unlinkSync('temp_report.html'); } catch {}
  console.log('Successfully generated UPDATED_QA_REPORT.pdf');
}

generatePDF().catch(err => {
  console.error('Error generating PDF:', err);
});
