'use strict';
/* Uji fungsi murni Nusa Terminal. Halaman utama dimuat di iframe; fungsi diambil dari window.__nt.fn. */
const out=document.getElementById('out'),res=[];
const near=(a,b,e)=>Math.abs(a-b)<=(e||1e-9);
function t(name,fn){try{const r=fn();res.push([name,r===true,r===true?'':String(r)])}catch(e){res.push([name,false,e.message])}}
document.getElementById('app').addEventListener('load',function(){
 const w=this.contentWindow,go=()=>{if(!w.__nt||!w.__nt.fn)return setTimeout(go,100);run(w.__nt.fn)};go()});
function run(f){
 t('esc meng-escape karakter HTML',()=>f.esc('<a href="x">&\'')==='&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
 t('esc null → string kosong',()=>f.esc(null)==='');
 t('sma(3)',()=>{const r=f.sma([1,2,3,4,5],3);return isNaN(r[1])&&r[2]===2&&r[4]===4||r.join()});
 t('sma tahan NaN',()=>{const r=f.sma([1,NaN,3,4,5,6],2);return isNaN(r[1])&&isNaN(r[2])&&r[3]===3.5&&r[5]===5.5||r.join()});
 t('ema(3) mulai dari SMA lalu k=0,5',()=>{const r=f.ema([2,4,6,8],3);return r[2]===4&&r[3]===6||r.join()});
 t('rsi naik terus = 100',()=>{const r=f.rsi([1,2,3,4,5,6,7,8],3);return r[7]===100||r.join()});
 t('rsi naik-turun seimbang ≈ 50',()=>{const x=[];for(let i=0;i<40;i++)x.push(i%2?11:10);const r=f.rsi(x,14);return near(r[39],50,3)&&near(r[38],50,3)||r[38]+' '+r[39]});
 t('stdev konstan = 0',()=>f.stdev([5,5,5,5],3)[3]===0);
 t('parseIv 15m native',()=>{const v=f.parseIv('15m');return v.kind==='time'&&v.base==='15m'&&v.agg===1});
 t('parseIv 45s → basis 15s? (1s×45)',()=>{const v=f.parseIv('45s');return v.kind==='time'&&v.sec===45&&v.base==='1s'&&v.agg===45||JSON.stringify(v)});
 t('parseIv 10h → basis 2h ×5',()=>{const v=f.parseIv('10h');return v.base==='2h'&&v.agg===5||JSON.stringify(v)});
 t('parseIv 2M bulan',()=>{const v=f.parseIv('2M');return v.months===2&&v.base==='1M'||JSON.stringify(v)});
 t('parseIv 250T tick',()=>{const v=f.parseIv('250T');return v.kind==='tick'&&v.n===250});
 t('parseIv R0.5% rentang persen',()=>{const v=f.parseIv('R0.5%');return v.kind==='range'&&v.size===0.5&&v.pct});
 t('parseIv tidak valid → null',()=>f.parseIv('abc')===null&&f.parseIv('0m')===null&&f.parseIv('5T')===null);
 t('aggregate 1m → 2m (kustom)',()=>{const b=[];for(let i=0;i<10;i++)b.push({t:i*60,o:i,h:i+1,l:i-1,c:i+.5,v:1,bv:.5});
  const a=f.aggregate(b,f.parseIv('2m'));return a.length===5&&a[0].o===0&&a[0].c===1.5&&a[0].h===2&&a[0].l===-1&&a[0].v===2&&a[1].t===120||JSON.stringify(a)});
 t('aggregate interval native tidak mengubah bar',()=>{const b=[{t:0,o:1,h:2,l:0,c:1,v:1,bv:0}];const a=f.aggregate(b,f.parseIv('5m'));return a.length===1&&a[0]!==b[0]&&a[0].c===1});
 t('bucketOf minggu mulai Senin (UTC)',()=>{const iv=f.parseIv('1w');const iv2=f.parseIv('2w');const mon=Date.UTC(2026,11,7)/1000;return f.bucketOf(mon+3600,iv2)%604800===345600%604800||'x'});
 t('tickBuilder 3 tick per bar',()=>{const tb=f.tickBuilder(3);[1,2,3,4,5,6,7].forEach((p,i)=>tb.feed(100+i,p,1,i%2===0));return tb.bars.length===3&&tb.bars[0].o===1&&tb.bars[0].c===3&&tb.bars[0].bv===2||JSON.stringify(tb.bars)});
 t('rangeBuilder rentang 1',()=>{const rb=f.rangeBuilder(1);[10,10.5,11.6,12.8].forEach((p,i)=>rb.feed(100+i,p,1,true));return rb.bars.length>=2&&rb.bars.every(b=>b.h-b.l<=1+1e-9)||JSON.stringify(rb.bars)});
 t('parseSym BTC',()=>{const s=f.parseSym('btc');return s.label==='BTCUSDT'&&!s.b});
 t('parseSym spread BTC/ETH',()=>{const s=f.parseSym('BTC/ETH');return s.a==='BTCUSDT'&&s.b==='ETHUSDT'&&s.op==='/'});
 t('parseSym tolak karakter aneh',()=>f.parseSym('<script>')===null);
 t('parseCh ID kanal & tautan video',()=>f.parseCh('UCIALMKvObZNtJ6AmdCLP7Lg')==='c:UCIALMKvObZNtJ6AmdCLP7Lg'&&f.parseCh('https://youtu.be/dQw4w9WgXcQ')==='v:dQw4w9WgXcQ'&&f.parseCh('javascript:alert(1)')===null);
 t('okUrl hanya http/https',()=>f.okUrl('https://a.b/c')==='https://a.b/c'&&f.okUrl('javascript:alert(1)')===''&&f.okUrl('data:text/html,x')==='');
 t('parseFeed RSS 2.0',()=>{const x='<?xml version="1.0"?><rss><channel><item><title>Judul &lt;b&gt;tebal&lt;/b&gt;</title><link>https://contoh.id/a</link><pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate><description>&lt;img src=x onerror=alert(1)&gt;Isi</description></item></channel></rss>';
  const r=f.parseFeed(x);return r.length===1&&r[0].title==='Judul tebal'&&r[0].link==='https://contoh.id/a'&&r[0].desc==='Isi'||JSON.stringify(r)});
 t('parseFeed Atom',()=>{const x='<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>A</title><link rel="alternate" href="https://x.y/1"/><updated>2026-12-07T00:00:00Z</updated></entry></feed>';const r=f.parseFeed(x);return r[0].link==='https://x.y/1'||JSON.stringify(r)});
 t('parseFeed tolak non-RSS',()=>{try{f.parseFeed('<html><body>bukan</body></html>');return 'tidak melempar'}catch(e){return true}});
 const fail=res.filter(r=>!r[1]);
 out.innerHTML='<b class="'+(fail.length?'no':'ok')+'">'+(res.length-fail.length)+'/'+res.length+' lulus</b><br>'+res.map(r=>'<span class="'+(r[1]?'ok':'no')+'">'+(r[1]?'✓':'✗')+'</span> '+r[0].replace(/</g,'&lt;')+(r[2]?' — '+r[2].replace(/</g,'&lt;'):'')).join('<br>');
 window.__unit={pass:res.length-fail.length,total:res.length,fail:fail.map(r=>r[0]+': '+r[2])};
}
