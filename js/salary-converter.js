(function(){'use strict';
function salaryConvert(mode,value,hours,weeks){
  if(mode!=='annual'&&mode!=='hourly')throw Error('Choose a conversion direction.');
  if(!Number.isFinite(value)||value<=0||value>100000000)throw Error('Enter a pay amount greater than zero and no more than 100 million.');
  if(!Number.isFinite(hours)||hours<=0||hours>168)throw Error('Enter weekly paid hours greater than 0 and no more than 168.');
  if(!Number.isFinite(weeks)||weeks<1||weeks>52)throw Error('Enter between 1 and 52 paid weeks per year.');
  const paidHours=hours*weeks, annual=mode==='annual'?value:value*paidHours, hourly=mode==='hourly'?value:value/paidHours;
  if(!Number.isFinite(annual)||!Number.isFinite(hourly)||annual>100000000||hourly>100000000)throw Error('That result exceeds this calculator’s supported pay range.');
  return {annual,hourly,monthly:annual/12,weekly:annual/weeks,biweekly:annual/weeks*2,minute:hourly/60,paidHours};
}

if(typeof module!=='undefined'&&module.exports){module.exports={salaryConvert};return;}
const $=id=>document.getElementById(id);
const form=$('convert-form'),mode=$('convert-mode'),amount=$('convert-amount'),hours=$('convert-hours'),weeks=$('convert-weeks'),currency=$('convert-currency');
const results=$('convert-results'),err=$('convert-error');
function hide(){results.hidden=true;err.hidden=true;err.textContent='';}
function updateLabel(){const annual=mode.value==='annual';$('convert-amount-label').textContent=annual?'Gross annual pay':'Gross hourly rate';amount.placeholder=annual?'e.g. 60000':'e.g. 25';}
function calculate(){
  hide();
  try{
    if(!amount.value.trim()||!hours.value.trim()||!weeks.value.trim())throw Error('Enter pay, paid hours per week and paid weeks per year.');
    const x=salaryConvert(mode.value,Number(amount.value),Number(hours.value),Number(weeks.value));
    const fmt=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:currency.value,maximumFractionDigits:2}).format(n);
    for(const k of ['annual','hourly','monthly','weekly','biweekly','minute']) $('conv-'+k).textContent=fmt(x[k]);
    $('conv-paid-hours').textContent=new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(x.paidHours);
    $('conv-assumption').textContent=hours.value+' paid hours per week × '+weeks.value+' paid weeks per year';
    results.hidden=false;
  }catch(e){err.textContent=e.message;err.hidden=false;}
}
form.addEventListener('submit',e=>{e.preventDefault();calculate();});
mode.addEventListener('change',()=>{hide();updateLabel();amount.value='';});
[amount,hours,weeks,currency].forEach(input=>input.addEventListener('input',hide));
$('convert-reset').addEventListener('click',()=>{mode.value='annual';amount.value='60000';hours.value='40';weeks.value='52';currency.value='USD';updateLabel();calculate();});
document.querySelectorAll('[data-example-mode]').forEach(btn=>btn.addEventListener('click',()=>{mode.value=btn.dataset.exampleMode;amount.value=btn.dataset.examplePay;hours.value='40';weeks.value='52';currency.value='USD';updateLabel();calculate();form.scrollIntoView({block:'start'});}));
updateLabel();calculate();
})();