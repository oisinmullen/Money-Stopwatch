(function(){
'use strict';
const TAX = {
  2026: {ded:{single:16100,married:32200,hoh:24150},ss:184500,limit:24500,caps:{single:[12400,50400,105700,201775,256225,640600],married:[24800,100800,211400,403550,512450,768700],hoh:[17700,67450,105700,201750,256200,640600]}},
  2027: {ded:{single:16600,married:33200,hoh:24925},ss:192300,limit:25500,caps:{single:[12800,52025,109125,208325,264550,661375],married:[25600,104050,218250,416650,529100,793650],hoh:[18250,69650,109100,208300,264550,661350]}}
};
function marginal(x,cuts,rates){let sum=0,lo=0;for(let i=0;i<rates.length;i++){const hi=cuts[i]??Infinity;sum+=Math.max(0,Math.min(x,hi)-lo)*rates[i];lo=hi;}return sum;}
const pos=x=>Math.max(0,x);
const step=(a,start,width,n)=>Math.min(n,pos(Math.ceil((a-start)/width)));
const CT={single:{ex:15000,start:30000,m:1,c:[56500,5000,25],d:[[105000,5000,25,10],[200000,5000,90,30],[500000,5000,50,9]],e:[18800,19300,19800,20300,20800,21300,21800,22300,25000,25500,26000,26500,31300,31800,32300,32800,33300,60000,60500,61000,61500,62000,62500,63000,63500,64000,64500,Infinity]},married:{ex:24000,start:48000,m:2,c:[100500,5000,50],d:[[210000,10000,50,10],[400000,10000,180,30],[1000000,10000,100,9]],e:[30000,30500,31000,31500,32000,32500,33000,33500,40000,40500,41000,41500,50000,50500,51000,51500,52000,96000,96500,97000,97500,98000,98500,99000,99500,100000,100500,Infinity]},hoh:{ex:19000,start:38000,m:1.6,c:[78500,4000,40],d:[[168000,8000,40,10],[320000,8000,140,30],[800000,8000,80,9]],e:[24000,24500,25000,25500,26000,26500,27000,27500,34000,34500,35000,35500,44000,44500,45000,45500,46000,74000,74500,75000,75500,76000,76500,77000,77500,78000,78500,Infinity]}};
const NY={single:{ded:8000,ends:[8500,11700,13900,80650,215400,1077550,5000000,25000000],base:{2026:[0,332,473,586,4191,12141,71198,449714,2509714],2027:[0,323,461,572,4110,11926,70983,449499,2509499]},begin:80650,recEnds:[215400,1077550,5000000,25000000],thresholds:[107650,215400,1077550,5000000],rec:{2026:[[0,567],[567,2047],[2614,30172],[32786,32500]],2027:[[0,568],[568,2261],[2829,30172],[33001,32500]]}},married:{ded:16050,ends:[17150,23600,27900,161550,323200,2155350,5000000,25000000],base:{2026:[0,669,953,1174,8391,17928,143430,417939,2477939],2027:[0,652,929,1146,8229,17605,143107,417616,2477616]},begin:27900,recEnds:[161550,323200,2155350,5000000,25000000],thresholds:[107650,161550,323200,2155350,5000000],rec:{2026:[[0,333],[333,807],[1140,3071],[4211,60350],[64561,32500]],2027:[[0,333],[333,808],[1141,3393],[4534,60350],[64884,32500]]}},hoh:{ded:11200,ends:[12800,17650,20900,107650,269300,1616450,5000000,25000000],base:{2026:[0,499,712,879,5564,15101,107381,433894,2493894],2027:[0,486,695,859,5457,14833,107113,433626,2493626]},begin:107650,recEnds:[269300,1616450,5000000,25000000],thresholds:[107650,269300,1616450,5000000],rec:{2026:[[0,787],[787,2559],[3346,45260],[48606,32500]],2027:[[0,787],[787,2827],[3614,45260],[48874,32500]]}}};
function specialState(name,a,s,y,fed,ss,mc,county,data){
  const j=s==='married',h=s==='hoh',is27=y==='2027',d=TAX[y].ded[s];
  let tax=0,extras=[];
  switch(name){
    case 'alabama':{
      const [base,drop,min,ex,m]=j?[8500,175,5000,3000,2]:h?[5200,135,2500,3000,1]:[3000,25,2500,1500,1];
      const sd=Math.max(min,base-drop*step(Math.round(a),25999,500,20));
      tax=marginal(pos(a-sd-ex-fed),[500*m,3000*m],[.02,.04,.05]);break;}
    case 'connecticut':{
      const x=CT[s],ex=pos(x.ex-1000*step(a,x.start,1000,x.ex/1000)),b=marginal(pos(a-ex),[10000,50000,100000,200000,250000,500000].map(v=>v*x.m),[.02,.045,.055,.06,.065,.069,.0699]),c=step(a,x.c[0],x.c[1],10)*x.c[2],d=x.d.reduce((v,[start,width,rate,n])=>v+step(a,start,width,n)*rate,0),p=[75,70,65,60,55,50,45,40,35,30,25,20,15,14,13,12,11,10,9,8,7,6,5,4,3,2,1,0];
      tax=(b+c+d)*(1-p[x.e.findIndex(cap=>a<=cap)]/100);break;}
    case 'delaware':{
      const t=pos(Math.round(a)-(j?6500:3250)),q=t>60000?t:Math.floor(t/50)*50+25;
      tax=pos(Math.round(marginal(q,[2000,5000,10000,20000,25000,60000],[0,.022,.039,.048,.052,.0555,.066]))-(j?220:110));break;}
    case 'arkansas':{
      if(a<50000)throw Error('This 2026 regular-table estimate is limited to adjusted gross income of $50,000 or more. Lower-income tax tables are not modeled.');
      const t=pos(Math.round(a)-(j?4940:2470)),credit=s==='single'?29:58;
      if(t<5600)tax=0;
      else if(t>=94701&&t<97601)tax=pos([3136,3150,3163,3177,3191,3204,3218,3232,3245,3259,3273,3287,3300,3314,3328,3341,3355,3369,3382,3396,3410,3424,3437,3451,3465,3478,3492,3506,3519][Math.floor((t-94701)/100)]-credit);
      else{const rows=[[100000,99999.99,3618,.037],[97601,97600.99,3533,.037],[80001,80000.99,2591,.037],[70000,69999.99,2221,.037],[60000,59999.99,1851,.037],[50000,49999.99,1481,.037],[40000,39999.99,1111,.037],[30000,29999.99,741,.037],[26400,26399.99,608,.037],[16000,15999.99,255,.034],[11200,11199.99,111,.03],[5600,5599.99,0,.02]];const [,lo,b,r]=rows.find(row=>t>=row[0]);tax=pos(b+(t-lo)*r-credit);}break;}
    case 'ohio':{
      const n=j?2:1,e=a<=40000?2400:a<=80000?2150:a<500000?1900:0,t=pos(a-n*e);
      tax=pos(t<=26050?0:332+.0275*(t-26050)-(t<30000?20*n:0));break;}
    case 'south-carolina':{
      const [ded,lo,hi]=j?[30000,80000,190000]:h?[22500,60000,142500]:[15000,40000,95000];
      const sd=a<=lo?ded:a>=hi?0:ded-10*Math.floor(ded*(a-lo)/(hi-lo)/10),t=pos(a-sd);
      tax=t<30000?.0199*t:.0521*t-966;break;}
    case 'rhode-island':{
      const sd=j?(is27?23150:22400):h?(is27?17350:16800):(is27?11550:11200),ex=is27?5400:5250,lo=is27?269550:261000,sz=is27?7700:7450;
      const remaining=pos(5-Math.max(0,Math.ceil((a-lo)/sz))),t=pos(a-(sd+ex*(j?2:1))*remaining/5);
      tax=marginal(t,[is27?84700:82050,is27?192550:186450],[.0375,.0475,.0599]);break;}
    case 'utah':{
      const p=j?37392:h?28045:18696;
      tax=a<=d?0:pos(.0445*a-pos(.06*d-.013*pos(a-p)));break;}
    case 'west-virginia':{
      const regular=a<=10000?0:marginal(a-(j?4000:2000),[10000,25000,40000,60000],[.0211,.0281,.0316,.0422,.0458]);
      tax=regular*Math.min(1,Math.ceil(pos(a-(j?21640:15960))/300)/10);break;}
    case 'wisconsin':{
      const sd=j?(a>159690?0:pos(25840-.19778*pos(a-29040))):(a>136453?0:h&&a<=58827?pos(18030-.22515*pos(a-20120)):pos(13960-.12*pos(a-20120)));
      tax=marginal(a-sd-(j?1400:700),j?[20150,69260,443630]:[15110,51950,332720],[.035,.044,.053,.0765]);break;}
    case 'vermont':{
      const sd=j?15700:h?11800:7850,t=pos(a-sd-(j?10800:5400));
      const cuts=j?[84700,204750,312050]:h?[68000,175500,284150]:[50750,122850,256300];
      const bases=j?[0,2837,10761,18916]:h?[0,2278,9373,17630]:[0,1700,6459,16601];
      const rates=[.0335,.066,.076,.0875];let n=0;while(n<3&&t>cuts[n])n++;
      tax=bases[n]+(t-(cuts[n-1]??0))*rates[n];if(a>150000)tax=Math.max(tax,.03*a);break;}
    case 'massachusetts':{
      const [ex,nts,lic]=j?[8800,16400,28700]:h?[6800,14400,25200]:[4400,8000,14000],regular=pos(a-Math.min(ss+mc,2000)-ex)*.05;
      tax=a<=nts?0:a<=lic?Math.min(regular,.10*(a-nts)):regular;break;}
    case 'missouri':{
      const frac=a<=25000?.35:a<=50000?.25:a<=100000?.15:a<=125000?.05:0;
      const t=pos(a-d-Math.min(j?10000:5000,fed*frac)-(h?1400:0));
      const cuts=is27?[1392,2784,4176,5568,6960,8352,9744]:[1348,2696,4044,5392,6740,8088,9436];
      const bases=is27?[0,0,28,63,105,154,210,273]:[0,0,27,61,101,148,202,263],rates=[0,.02,.025,.03,.035,.04,.045,.047];let n=cuts.findIndex(v=>t<=v);if(n<0)n=7;tax=bases[n]+(t-(n?cuts[n-1]:0))*rates[n];break;}
    case 'new-mexico':{
      const [start,rate,cap,m]=j?[30000,.1,55000,2]:h?[30000,.1,55000,1]:[20000,.15,36667,1];
      const ex=a<=cap?pos(2500-pos(a-start)*rate)*m:0;
      tax=marginal(pos(a-d-ex),j||h?[8000,25000,50000,100000,315000]:[5500,16500,33500,66500,210000],[.015,.032,.043,.047,.049,.059]);
      // Assumes covered employment and four quarters; the employee portion is $2.25 each quarter.
      extras.push({label:'NM covered-worker compensation fee',amount:9});break;}
    case 'new-york':{
      const x=NY[s],t=pos(a-x.ded),r=is27?[.038,.043,.0505,.053,.058,.0685,.0965,.103,.109]:[.039,.044,.0515,.054,.059,.0685,.0965,.103,.109];let n=x.ends.findIndex(v=>t<=v);if(n<0)n=x.ends.length;
      tax=x.base[y][n]+(t-(n?x.ends[n-1]:0))*r[n];const f=v=>Math.round(Math.min(1,pos((a-v)/50000))*10000)/10000;
      if(a>107650){if(t<=x.begin)tax+=pos(t*(j?r[3]:r[4])-tax)*f(107650);else{const k=x.recEnds.findIndex(v=>t<=v),[b,inc]=x.rec[y][k];tax+=b+inc*f(x.thresholds[k]);}}break;}
    case 'indiana':{
      const t=pos(a-(j?2000:1000));tax=t*(is27?.029:.0295);
      if(!data.counties||!Object.hasOwn(data.counties,county))throw Error('Select your Indiana county of residence on January 1.');
      extras.push({label:county+' County income tax',amount:t*data.counties[county]});break;}
    case 'maryland':{
      const exemptions=a<=(s==='single'?100000:150000)?3200:a<=(s==='single'?125000:175000)?1600:a<=(s==='single'?150000:200000)?800:0;
      const t=pos(a-(j||h?6850:3400)-exemptions*(j?2:1));
      tax=marginal(t,j||h?[1000,2000,3000,150000,175000,225000,300000,600000,1200000]:[1000,2000,3000,100000,125000,150000,250000,500000,1000000],[.02,.03,.04,.0475,.05,.0525,.055,.0575,.0625,.065]);
      const rates=data.counties;let local;
      if(Object.hasOwn(rates,county)&&typeof rates[county]==='number')local=t*rates[county];
      else if(county==='Anne Arundel')local=marginal(t,j||h?[75000,480000]:[50000,400000],[.027,.0294,.032]);
      else if(county==='Frederick'){const cuts=j||h?[25000,100000,250000]:[25000,50000,150000];local=t*[.0225,.0275,.0296,.032][t<=cuts[0]?0:t<=cuts[1]?1:t<=cuts[2]?2:3];}
      else if(county==='Montgomery'&&t<=50000)local=t*.027;
      else if(county==='Montgomery')throw Error('Montgomery County taxable income above $50,000 is not supported pending confirmation of the revised formula.');
      else throw Error('Select your Maryland county of residence.');
      extras.push({label:county+' local income tax',amount:local});break;}
    default:throw Error('The state tax model is not available.');
  }
  if(!Number.isFinite(tax)||tax<0)throw Error('State tax model unavailable for these inputs.');
  return {tax,extras};
}
function computePay(year,gross,freq,status,kPct,state,county='') {
  const tax=TAX[year];
  const st=state&&state.years&&state.years[year];
  if(!tax||!st||!Object.hasOwn(tax.ded,status)||![12,24,26,52].includes(freq)||!Number.isFinite(gross)||gross<=0||!Number.isFinite(kPct)||kPct<0||kPct>100) throw Error('Enter a valid gross pay, tax year, frequency, filing status and contribution percentage.');
  const annual=gross*freq;
  if(!Number.isFinite(annual)||annual>500000) throw Error('For this simplified model, annual gross pay must be at most $500,000.');
  const k=annual*kPct/100;
  if(k>tax.limit+1e-8) throw Error('Traditional 401(k) contributions must not exceed the $'+tax.limit.toLocaleString('en-US')+' regular annual limit. Adjust your percentage.');
  const taxable=Math.max(0,annual-k-tax.ded[status]); 
  const rates=[.10,.12,.22,.24,.32,.35,.37];
  const caps=[...tax.caps[status],Infinity];
  let fed=0,prev=0;
  for(let i=0;i<caps.length;i++){if(taxable<=prev)break;fed+=(Math.min(taxable,caps[i])-prev)*rates[i];prev=caps[i];}
  const ss=Math.min(annual,tax.ss)*.062;
  const mc=annual*.0145+Math.max(0,annual-(status==='married'?250000:200000))*.009;
  const agi=annual-k;
  if(st.maxAgi && agi>st.maxAgi) throw Error('This state estimate covers adjusted gross income up to $'+st.maxAgi.toLocaleString('en-US')+'. Above that amount additional tax rules may apply.');
  let stateTax=0;
  if (st.income) {
    const inc=st.income;
    const stateBase=inc.base==='gross'?annual:inc.base==='federalTaxable'?taxable:agi;
    const deduct=(inc.ded&&inc.ded[status]||0)+(inc.ex&&inc.ex[status]||0);
    const stateTaxable=Math.max(0,stateBase-deduct);
    const stateCaps=[...(Array.isArray(inc.caps)?inc.caps:inc.caps[status]),Infinity];
    const stateRates=Array.isArray(inc.rates)?inc.rates:inc.rates[status];
    let prev=0;
    for(let i=0;i<stateCaps.length;i++){if(stateTaxable<=prev)break;stateTax+=(Math.min(stateTaxable,stateCaps[i])-prev)*stateRates[i];prev=stateCaps[i];}
    if(inc.minAgi&&(inc.minInclusive?agi<=inc.minAgi[status]:agi<inc.minAgi[status])) stateTax=0;
    let credit=inc.credit&&inc.credit[status]||0;
    if(inc.exMaxAgi&&agi>inc.exMaxAgi[status]){
      // State personal exemptions are no longer allowed above filing-status threshold.
      const exactBase=Math.max(0,stateBase-(inc.ded&&inc.ded[status]||0));
      stateTax=0;prev=0;
      for(let i=0;i<stateCaps.length;i++){if(exactBase<=prev)break;stateTax+=(Math.min(exactBase,stateCaps[i])-prev)*stateRates[i];prev=stateCaps[i];}
    }
    stateTax=Math.max(0,stateTax-credit);
    if(inc.capFederal)stateTax=Math.min(stateTax,fed);
  }
  const statePayroll=(st.payroll||[]).map(item=>({label:item.label,amount:Math.min(item.base==='agi'?agi:annual,item.cap??Infinity)*item.rate}));
  if(st.special){const result=specialState(st.special,agi,status,String(year),fed,ss,mc,county,st);stateTax=result.tax;statePayroll.push(...result.extras);}
  const payrollTotal=statePayroll.reduce((sum,x)=>sum+x.amount,0);
  const totalDed=fed+ss+mc+k+stateTax+payrollTotal;
  if(totalDed>annual)throw Error('Deductions exceed gross pay. Reduce the contribution percentage.');
  return {annual,k,fed,ss,mc,stateTax,statePayroll,totalDed,netAnnual:annual-totalDed};
}

  if(typeof module!=='undefined'&&module.exports){module.exports={computePay,specialState};return;}
  const data=document.getElementById('paycheck-state-data');
  if(!data)return;
  const state=JSON.parse(data.textContent);
  const $=id=>document.getElementById(id);
  const fields=['tx-year','tx-gross','tx-freq','tx-status','tx-401k']; if($('tx-county'))fields.push('tx-county');
  const defaultYear=String(new Date().getFullYear())==='2027'&&state.years['2027']?'2027':Object.keys(state.years)[0];
  $('tx-year').value=defaultYear;
  function hide(){ $('tx-results').style.display='none'; $('tx-error').style.display='none'; $('tx-error').textContent=''; }
  function calculate(){
    hide();
    try{
      if(!$('tx-gross').value.trim()||!$('tx-401k').value.trim()) throw Error('Enter your gross pay and a contribution percentage (0 if none).');
      const year=$('tx-year').value, freq=Number($('tx-freq').value), status=$('tx-status').value;
      const a=computePay(year,Number($('tx-gross').value),freq,status,Number($('tx-401k').value),state,$('tx-county')?.value||'');
      const fmt=v=>MS.formatCurrency(v/freq,'USD'), neg=v=>v===0?fmt(0):'-'+fmt(v);
      $('tx-result-year').textContent=year;
      $('r-tx-gross').textContent=fmt(a.annual); $('r-tx-ded').textContent=neg(a.totalDed); $('r-tx-net').textContent=fmt(a.netAnnual);
      $('b-tx-gross').textContent=fmt(a.annual); $('b-tx-fed').textContent=neg(a.fed); $('b-tx-ss').textContent=neg(a.ss); $('b-tx-mc').textContent=neg(a.mc); $('b-tx-state').textContent=neg(a.stateTax);$('b-tx-net').textContent=fmt(a.netAnnual);
      const list=$('b-tx-payroll-rows'); list.replaceChildren();
      for(const entry of a.statePayroll){
        const row=document.createElement('div');row.className='breakdown-row deduction';
        const label=document.createElement('span');label.className='row-label';label.textContent=entry.label;
        const value=document.createElement('span');value.className='row-value';value.textContent=neg(entry.amount);
        row.append(label,value);list.append(row);
      }
      $('b-tx-401k-row').style.display=a.k>0?'flex':'none'; $('b-tx-401k').textContent=neg(a.k);
      $('tx-results').style.display='block';
    } catch(e){$('tx-error').textContent=e.message; $('tx-error').style.display='block';}
  }
  fields.forEach(id=>$(id).addEventListener('input',hide));
  $('btn-calc-tx').addEventListener('click',calculate);
  $('btn-reset-tx').addEventListener('click',()=>{ $('tx-year').value=defaultYear; $('tx-gross').value=''; $('tx-freq').value='12'; $('tx-status').value='single'; $('tx-401k').value='0'; if($('tx-county'))$('tx-county').value=''; hide(); });
})();
