'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),{computePay,specialState}=require(path.join(root,'js/paycheck-estimator.js'));
const near=(actual,expected,tolerance=.012)=>assert.ok(Math.abs(actual-expected)<=tolerance,JSON.stringify({actual,expected}));
const dirs=fs.readdirSync(path.join(root,'paycheck-calculator')).filter(x=>x.endsWith('.html')&&x!=='index.html');assert.equal(dirs.length,50);
let active=0, y26=0,y27=0,cases=0;
const states={};
for(const f of dirs){const src=fs.readFileSync(path.join(root,'paycheck-calculator',f),'utf8');const config=src.match(/<script type="application\/json" id="paycheck-state-data">([\s\S]*?)<\/script>/);if(!config)continue;const c=JSON.parse(config[1]);states[f.slice(0,-5)]=c;active++;if(c.years['2026'])y26++;if(c.years['2027'])y27++;
 for(const y of Object.keys(c.years))for(const status of ['single','married','hoh'])for(const g of [1000,5000,8000])for(const k of [0,6]){
  if(c.state==='Arkansas'&&g*12*(1-k/100)<50000)continue;
  const county=c.state==='Indiana'?'Marion':c.state==='Maryland'?'Baltimore County':'';
  const a=computePay(y,g,12,status,k,c,county);assert.ok(Number.isFinite(a.netAnnual)&&a.netAnnual>=0&&a.netAnnual<=a.annual);near(a.netAnnual+a.totalDed,a.annual);cases++;
 }
}
assert.equal(active,48);assert.equal(y26,47);assert.equal(y27,38);assert.equal(Object.keys(states.indiana.years[2027].counties).length,92);assert.equal(Object.keys(states.maryland.years[2027].counties).length,24);
const shots=[
['texas','2026',5000,0,50390],['texas','2027',5000,0,50458],['california','2027',5000,0,48044.92],['alaska','2027',5000,10,44908],['new-jersey','2026',5000,0,48180.35],['new-jersey','2027',5000,0,48205.55],['colorado','2027',5000,0,48502.2],['pennsylvania','2027',5000,10,43294],['new-york','2027',5000,0,50458-2591.3-271.2],
];
for(const [state,year,g,k,n] of shots){near(computePay(year,g,12,'single',k,states[state]).netAnnual,n);cases++}
for(const [slug,y,a,s,expected,fed=0,ss=0,mc=0] of [
['alabama','2026',25999,'single',984.95,1000],['alabama','2026',26000,'single',986.25,1000],['alabama','2026',44200,'married',1638.50,1830],
['connecticut','2026',30000,'single',361.25],['connecticut','2026',31000,'single',437.75],['connecticut','2027',60000,'married',1494],['connecticut','2027',205000,'single',11665],
['delaware','2026',40000,'single',1545],['arkansas','2026',97171,'single',3107],['arkansas','2026',100071,'single',3504.00037],
['ohio','2026',28450,'single',0],['ohio','2026',28451,'single',312.0275],['ohio','2026',70200,'single',1487],['south-carolina','2026',60000,'single',1662.445],['south-carolina','2026',94999,'single',3982.9269],
['rhode-island','2026',261001,'single',11713.1959],['rhode-island','2027',269551,'married',11284.6009],['utah','2026',50000,'single',1665.95],['west-virginia','2026',50000,'single',1444.10],['west-virginia','2026',15960,'single',0],['wisconsin','2026',50000,'married',1002.4906272],['vermont','2026',50000,'single',1231.125],['massachusetts','2026',10000,'single',200,0,765],['massachusetts','2027',60000,'single',2680,0,3720,870],
['missouri','2026',60000,'single',1847.558,5000],['new-mexico','2026',30000,'single',319.30],['new-mexico','2027',40000,'married',57],['new-york','2026',125000,'single',6532.399],['new-york','2027',150000,'hoh',7930.289]
]){near(specialState(slug,a,s,y,fed,ss,mc,'',{}).tax,expected);cases++}
const ind=computePay('2027',5000,12,'single',0,states.indiana,'Marion');near(ind.stateTax,1711);near(ind.statePayroll[0].amount,1191.8);
const md=computePay('2027',5000,12,'single',0,states.maryland,'Baltimore County');near(md.stateTax,2484);near(md.statePayroll.reduce((a,v)=>a+v.amount,0),1978.8);
assert.throws(()=>computePay('2027',5000,12,'single',0,states.indiana,''));
assert.throws(()=>computePay('2027',5000,12,'single',0,states.maryland,'Montgomery'));
assert.throws(()=>computePay('2026',1000,12,'single',0,states.arkansas));
assert.throws(()=>computePay('2027',5000,12,'single',0,states.ohio));
console.log('Pass: '+cases+' numeric scenarios + year/county/scope validation; 50 routes / 48 active, 47 2026 and 38 2027.');
