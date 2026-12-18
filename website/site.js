'use strict';
const $=id=>document.getElementById(id);
const usd=n=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:2});
const names=['Essential','Signature','Complete'];
const details=['Core designs','Adds a prototype and handoff','Adds build and launch support'];
let choice=1,fees=[];
function update(){
  const h=Number($('hours').value),r=Number($('rate').value),percent=Number($('deposit').value);
  fees=[1,1.45,2.15].map(m=>Math.ceil(Math.round(h*r*m*100)/100));
  $('hval').textContent=h+' h';$('rval').textContent=usd(r);$('fee').textContent=usd(fees[0]);
  $('options').innerHTML=fees.map((fee,i)=>`<button class="tier" data-option="${i}" aria-pressed="${choice===i}"><span>${names[i]}<small>${details[i]}</small></span><b>${usd(fee)}</b></button>`).join('');
  const selected=fees[choice],portion=selected*percent;
  $('chosen').textContent=names[choice];
  $('selected').textContent=usd(selected);
  $('pct').textContent=percent+'%';
  $('due').textContent=usd(portion/100);
  $('remaining').textContent=usd((selected*100-portion)/100);
}
function show(index){
  ['quote','proposal','invoice'].forEach((id,i)=>{$(id).hidden=i!==index;});
  document.querySelectorAll('.tabs button').forEach((el,i)=>el.setAttribute('aria-pressed',String(index===i)));
}
$('demo').addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.hasAttribute('data-option')){
    choice=Number(button.dataset.option);update();$('options').children[choice].focus({preventScroll:true});
  }else if(button.hasAttribute('data-step')){
    const next=Number(button.dataset.step);show(next);
    if(button.classList.contains('demoBtn')) document.querySelectorAll('.tabs button')[next].focus({preventScroll:true});
  }
});
$('demo').addEventListener('input',update);
function target(){
  const income=Number($('income').value),week=Number($('week').value);
  const rate=Math.ceil((income/.75+6000)*1.1/(46*week));
  $('inc').textContent=usd(income);$('wk').textContent=week+' h';$('target').textContent=usd(rate)+'/hr';return rate;
}
function start(){show(0);$('demo').scrollIntoView({block:'center'});$('hours').focus({preventScroll:true});}
$('calculator').addEventListener('input',target);
$('apply').addEventListener('click',()=>{const rate=target();$('rate').max=Math.max(400,rate);$('rate').value=rate;update();start();});
$('try').addEventListener('click',e=>{e.preventDefault();start();});
target();update();

const cfg=window.STUDIOKIT_CONFIG||{};
function ready(value){
  try{
    const url=new URL(value);
    return url.protocol==='https:' && !/(^|\.)(yourstore\.lemonsqueezy\.com|yourdomain\.com|example\.(com|org|net)|localhost)$/.test(url.hostname);
  }catch{return false;}
}
for(const [id,url] of [['buySoloBtn',cfg.checkoutSoloUrl],['buyAgencyBtn',cfg.checkoutAgencyUrl]]){
  const button=$(id);
  if(ready(url)){button.href=url;continue;}
  button.textContent=button.dataset.plan+' · Coming soon';
  button.addEventListener('click',()=>{
    $('preview').textContent=button.dataset.plan+' checkout is not open yet. Try the free kit below in the meantime.';
  });
}
if(cfg.supportEmail && !cfg.supportEmail.includes('yourdomain.com') && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cfg.supportEmail)){
  $('support').hidden=false;$('support').href='mailto:'+cfg.supportEmail;
}
if(ready(cfg.leadWebhookUrl)){
  $('leadForm').hidden=false;
  $('leadForm').addEventListener('submit',async e=>{
    e.preventDefault();
    const button=e.target.querySelector('button');button.disabled=true;$('leadStatus').textContent='Subscribing…';
    try{
      const response=await fetch(cfg.leadWebhookUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:$('leadEmail').value.trim(),source:'storefront',consent:true}),signal:AbortSignal.timeout(10000)});
      if(!response.ok) throw Error();
      $('leadStatus').textContent='Thanks for subscribing.';e.target.reset();
    }catch{$('leadStatus').textContent='We could not confirm signup. The free kit above is still available.';}
    finally{button.disabled=false;}
  });
}
