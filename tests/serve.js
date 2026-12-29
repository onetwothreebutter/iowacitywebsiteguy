// Tiny static server so the tests load the site the same way a browser would.
const http = require('http');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const types = { '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
// Same exact-path redirects Vercel applies from vercel.json.
const { redirects } = require('../vercel.json');
const port = Number(process.env.PORT || 4173);
http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  const redirect = redirects.find((r) => r.source === p);
  if (redirect) { res.writeHead(redirect.permanent ? 308 : 307, { location: redirect.destination }); return res.end(); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, path.normalize(p));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}).listen(port, () => console.log(`Serving ${root} on http://localhost:${port}`));
