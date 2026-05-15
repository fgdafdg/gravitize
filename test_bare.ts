import http from 'http';

const query = JSON.stringify({
  remote: new URL("https://example.com"),
  headers: {
    "User-Agent": "Mozilla/5.0",
  },
  method: "GET"
});

const req = http.request({
  port: 3000,
  host: 'localhost',
  path: '/bare/v3/',
  method: 'GET',
  headers: {
    'x-bare-url': 'https://example.com'
  }
});

req.on('response', res => {
  console.log('Bare Status:', res.statusCode);
  console.log('Bare Headers:', res.headers);
  let data = '';
  res.on('data', c => data+=c);
  res.on('end', () => console.log('Data details:', data));
});
req.end();
