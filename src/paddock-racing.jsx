import React, { useState } from 'react';
import { dateTime, pretty } from './shared.jsx';
import { pageLink } from './paddock-shell.jsx';

export function Schedule({data, funOnly=false}) {
  const params = new URLSearchParams(location.search);
  const [kind,setKind] = useState(funOnly?'fun':params.get('type') || '');
  const [classId,setClassId] = useState(params.get('class') || '');
  const events = data.events.filter(event=>
    event.status==='scheduled' && Date.parse(event.starts_at)>=Date.now() &&
    (!kind || event.kind===kind) && (!classId || event.class_id===classId)
  ).sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));
  return <>
    <div className="schedule-filters">
      {!funOnly && <label>Event type<select value={kind} onChange={e=>setKind(e.target.value)}>
        <option value="">All events</option><option value="championship">Championship</option><option value="fun">Fun races</option>
      </select></label>}
      <label>Car class<select value={classId} onChange={e=>setClassId(e.target.value)}>
        <option value="">All classes</option>{data.classes.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
      </select></label>
    </div>
    <div className="feature-grid">
      {events.map(event=><article className="feature-panel" key={event.id} id={event.id}>
        <time dateTime={event.starts_at}>{dateTime(event.starts_at)}</time><h2>{event.title}</h2>
        <p>{[event.track,event.class_name,event.duration_minutes && event.duration_minutes+' min'].filter(Boolean).join(' · ')}</p>
        <details><summary>Race details</summary><p>{[event.car_name || event.source_car,pretty(event.format)].filter(Boolean).join(' · ')}</p><p>{event.session_info || event.description || 'Further session details are pending.'}</p>{event.registered_participants?.length > 0 && <p>Registered drivers: {event.registered_participants.join(', ')}</p>}</details>
      </article>)}
      {!events.length && <article className="feature-panel"><h2>No upcoming races</h2><p>No published event matches this selection.</p></article>}
      {funOnly && <article className="feature-panel"><h2>Race night</h2><p>Meet the grid on Discord for session announcements. Community race results are recorded separately from championship points.</p><a href={pageLink('results')+'?type=fun'}>Fun race classifications →</a></article>}
    </div></>;
}

export function MediaCoverage() {
  return <div className="feature-grid"><article className="feature-panel"><h2>From the cockpit</h2>
    <p>Watch Apex2Wide hotlaps and race coverage on the team’s YouTube channel.</p></article>
    <article className="feature-panel"><h2>Official iRacing news</h2><p>Read simulator updates, series announcements and race reports directly from iRacing.</p></article></div>;
}
