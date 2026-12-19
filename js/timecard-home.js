(() => {
  'use strict';
  const el = (sel) => document.querySelector(sel);
  const form = el('.setup'), card = el('.ticket'), rate = el('#rate'), currency = el('#currency'), hours = el('#hours');
  const primary = el('#primary'), engine = el('.engage'), reset = el('.reset'), mode = el('.mode');
  const earnings = el('#earnings'), elapsed = el('#elapsed'), stamp = el('#stamp'), error = el('#error'), ruler = el('.minute-rule');
  let annual = false, phase = 'ready', pay = null, saved = 0, startedAt = 0, frame = null;
  const rateDraft = {hourly:'', annual:''};
  const formatter = () => new Intl.NumberFormat('en-US',{style:'currency',currency:currency.value,currencyDisplay:'narrowSymbol'});
  const clock = () => performance.now();
  const stats = el('#stats-card');
  function showStats() {
    const hour = pay.perHour;
    const values = [hour / 3600, hour / 60, hour, hour * 8, pay.weekly, pay.annual];
    ['sec','min','hr','day','wk','yr'].forEach((unit, i) => {
      el('#stat-' + unit).textContent = pay.fmt.format(values[i]);
    });
    stats.style.display = 'block';
  }

  const toTime = (sec) => [Math.floor(sec / 3600),Math.floor(sec / 60) % 60,sec % 60].map(n => String(n).padStart(2, '0')).join(':');
  const current = () => saved + (phase === 'running' ? Math.max(0,clock() - startedAt) : 0);
  function render() {
    const ms = current(), seconds = Math.floor(ms / 1000);
    const price = (pay?.fmt ?? formatter()).format((pay?.perHour ?? 0) * ms / 3600000);
    if (earnings.textContent !== price) {
      earnings.textContent = price;
      earnings.style.setProperty('--price-chars', String(Array.from(price).length));
    }
    const time = toTime(seconds);
    if (elapsed.textContent !== time) {
      elapsed.textContent = time;
      elapsed.dateTime = 'PT' + seconds + 'S';
    }
    const mark = String(seconds % 60);
    if (ruler.style.getPropertyValue('--second') !== mark) ruler.style.setProperty('--second',mark);
  }
  function schedule() {
    if (frame !== null) clearInterval(frame);
    frame = phase === 'running' ? setInterval(render, 60) : null;
  }
  function motion(node, name) {
    node.classList.remove(name);
    void node.offsetWidth;
    node.classList.add(name);
  }
  function controls(animate = false) {
    const locked = phase !== 'ready';
    for (const field of [rate,currency,hours]) field.disabled = locked;
    mode.hidden = locked;
    el('.lock').hidden = !locked;
    reset.disabled = !locked;
    engine.dataset.state = phase;
    primary.textContent = phase === 'running' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Start timer';
    const label = phase === 'running' ? 'CLOCKED IN' : phase === 'paused' ? 'PAUSED' : 'READY';
    if (stamp.textContent !== label) stamp.textContent = label;
    if (animate) motion(stamp, 'ink');
    render();
    schedule();
  }
  function fail(field, message) {
    field.setAttribute('aria-invalid','true'); error.textContent=message; error.hidden=false; field.focus();
  }
  function clearError() { error.hidden=true; [rate,hours].forEach(field=>field.removeAttribute('aria-invalid')); }
  const readAmount = () => {
    const input = rate.value.trim();
    const text = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(input) ? input.replaceAll(',','') : input.replace(',','.');
    return /^\d{1,9}(\.\d{0,2})?$|^\.\d{1,2}$/.test(text) ? Number(text) : NaN;
  };
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (phase === 'running') {
      saved = current(); phase = 'paused'; controls(true); return;
    }
    if (phase === 'ready') {
      clearError();
      const amount=readAmount(), weekly=hours.valueAsNumber;
      if (!Number.isFinite(amount) || amount <= 0) return fail(rate,'Enter a rate greater than zero.');
      if (annual && (!Number.isFinite(weekly) || weekly < 1 || weekly > 168)) return fail(hours,'Enter between 1 and 168 hours.');
      const perHour = annual ? amount / (weekly * 52) : amount;
      pay = {perHour, weekly:annual ? amount / 52 : perHour * 40,
        annual:annual ? amount : perHour * 40 * 52, fmt:formatter()};
      showStats();
      motion(card,'feed-in');
    }
    startedAt=clock(); phase='running'; controls(true);
  });
  reset.addEventListener('click',()=>{
    phase='ready'; saved=0; startedAt=0; pay=null; stats.style.display='none'; clearError(); controls();
    engine.focus();
  });
  mode.addEventListener('click',()=>{
    rateDraft[annual?'annual':'hourly']=rate.value;
    annual=!annual; rate.value=rateDraft[annual?'annual':'hourly']; mode.setAttribute('aria-pressed',String(annual));
    el('#rate-label').textContent=annual?'Annual salary':'Hourly rate';
    rate.placeholder=annual?'52000':'25.00';
    el('#unit').textContent=annual?'/ yr':'/ hr';
    mode.textContent=annual?'Use hourly rate':'Use annual salary';
    el('.hours-row').hidden=!annual; clearError();
  });
  document.getElementById('home-budgeting-bundle').addEventListener('click', function () {
    if (typeof window.gtag === 'function') {
      window.gtag('event', 'select_content', {
        content_type: 'guide_bundle_link',
        item_id: 'budgeting_bundle'
      });
    }
  });
  currency.addEventListener('change',render);
  [rate,hours].forEach(field=>field.addEventListener('input',clearError));
  controls();
})();
