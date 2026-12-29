// Time to a readable first screen on a slow phone: 1.6 Mbps, 150 ms delay, processor slowed 4 times.
//   node scripts/speed.mjs http://address/i-want-ur-pod/
import { openChrome, sleep } from './chrome.mjs';
const b = await openChrome({ width: 390, height: 844, mobile: true });
await b.cmd('Network.setCacheDisabled', { cacheDisabled: true });
await b.cmd('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
await b.cmd('Emulation.setCPUThrottlingRate', { rate: 4 });
for (const path of ['', 'explore']) {
  await b.cmd('Page.navigate', { url: process.argv[2] + path }); await sleep(300);
  await b.until(`Object.keys(document.querySelector('[role=button],[role=link]')||{}).some(k=>k.startsWith('__react'))`, 30000);
  const usable = await b.js('Math.round(performance.now())'); await b.until(`document.readyState==='complete'`, 30000); await sleep(500);
  console.log(`/${path}`, 'first text', await b.js(`Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime)`), 'ms; responds to taps', usable, 'ms; downloaded', await b.js(`Math.round(performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin)).reduce((n,e)=>n+e.transferSize,0)/1024)`), 'KB');
}
await b.close(); process.exit(0);
