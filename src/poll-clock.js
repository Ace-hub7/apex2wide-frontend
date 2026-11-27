import { useEffect, useState } from 'react';

export function pollClock(poll, now) {
  const state = poll.state ?? poll.status;
  if (!['open','scheduled'].includes(state)) return {status:state,remaining:0};
  const opens = Date.parse(poll.opens_at);
  const closes = Date.parse(poll.closes_at);
  if (!Number.isFinite(closes) || now >= closes) return {status:'closed',remaining:0};
  const scheduled = now < opens;
  return {status:scheduled?'scheduled':'open',remaining:Math.ceil(((scheduled?opens:closes)-now)/1000)};
}

export function usePollTime(active) {
  const [now,setNow] = useState(Date.now);
  useEffect(()=>{
    if (!active) return;
    const tick = ()=>setNow(Date.now());
    tick();
    const timer = setInterval(tick,1000);
    return ()=>clearInterval(timer);
  },[active]);
  return now;
}

export function pollTimeParts(remaining) {
  return [
    [Math.floor(remaining/86400),'Days'],[Math.floor(remaining/3600)%24,'Hrs'],
    [Math.floor(remaining/60)%60,'Min'],[remaining%60,'Sec'],
  ];
}

export function pollCountdown({status,remaining}) {
  if (status==='draft') return 'Opens after you start voting';
  if (status==='closed' || status==='published') return 'Voting ended';
  const [[days],[hours],[minutes],[seconds]] = pollTimeParts(remaining);
  const clock = [hours,minutes,seconds].map(value=>String(value).padStart(2,'0')).join(':');
  return (status==='scheduled'?'Opens in ':'Time remaining: ') + (days?days+'d ':'') + clock;
}
