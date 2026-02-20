const https = require('https');
const url = 'https://launch-mint-v1.raydium.io/get/list?platformId=B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo&sort=lastTrade&size=5';

https.get(url, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
        console.log(JSON.stringify(JSON.parse(data), null, 2));
    });
}).on('error', (err) => {
    console.error('Error:', err.message);
});
