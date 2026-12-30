(function(){
'use strict';
const TAX = {
  2026: {ded:{single:16100,married:32200,hoh:24150},ss:184500,limit:24500,caps:{single:[12400,50400,105700,201775,256225,640600],married:[24800,100800,211400,403550,512450,768700],hoh:[17700,67450,105700,201750,256200,640600]}},
  2027: {ded:{single:16600,married:33200,hoh:24925},ss:192300,limit:25500,caps:{single:[12800,52025,109125,208325,264550,661375],married:[25600,104050,218250,416650,529100,793650],hoh:[18250,69650,109100,208300,264550,661350]}}
};
function computePay(year,gross,freq,status,kPct,state) {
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
  const payrollTotal=statePayroll.reduce((sum,x)=>sum+x.amount,0);
  const totalDed=fed+ss+mc+k+stateTax+payrollTotal;
  if(totalDed>annual)throw Error('Deductions exceed gross pay. Reduce the contribution percentage.');
  return {annual,k,fed,ss,mc,stateTax,statePayroll,totalDed,netAnnual:annual-totalDed};
}

  if(typeof module!=='undefined'&&module.exports){module.exports={computePay};return;}
  const data=document.getElementById('paycheck-state-data');
  if(!data)return;
  const state=JSON.parse(data.textContent);
  const $=id=>document.getElementById(id);
  const fields=['tx-year','tx-gross','tx-freq','tx-status','tx-401k'];
  const defaultYear=String(new Date().getFullYear())==='2027'&&state.years['2027']?'2027':Object.keys(state.years)[0];
  $('tx-year').value=defaultYear;
  function hide(){ $('tx-results').style.display='none'; $('tx-error').style.display='none'; $('tx-error').textContent=''; }
  function calculate(){
    hide();
    try{
      if(!$('tx-gross').value.trim()||!$('tx-401k').value.trim()) throw Error('Enter your gross pay and a contribution percentage (0 if none).');
      const year=$('tx-year').value, freq=Number($('tx-freq').value), status=$('tx-status').value;
      const a=computePay(year,Number($('tx-gross').value),freq,status,Number($('tx-401k').value),state);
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
  $('btn-reset-tx').addEventListener('click',()=>{ $('tx-year').value=defaultYear; $('tx-gross').value=''; $('tx-freq').value='12'; $('tx-status').value='single'; $('tx-401k').value='0'; hide(); });
})();
