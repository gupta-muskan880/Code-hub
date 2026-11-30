const https = require('https');
const data = JSON.stringify({ compiler: 'cpython-3.13.18', code: 'print("hello from wandbox")' });
const options = { hostname: 'wandbox.org', path: '/api/compile.json', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': data.length }, timeout: 15000 };
const req = https.request(options, res => { let body = ''; res.on('data', c => body += c); res.on('end', () => { console.log('STATUS:', res.statusCode); console.log('BODY:', body); }); });
req.on('error', e => console.log('ERR:', e.message));
req.on('timeout', () => { req.destroy(); console.log('TIMEOUT'); });
req.write(data); req.end();
