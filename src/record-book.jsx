import React, { useState } from 'react';
import { CalendarDays, CarFront, ChevronDown, Clock3, Flag, Info, List, Timer, Trophy, UsersRound } from 'lucide-react';
import { dateTime, Pill, pretty } from './shared.jsx';
import { resultGroups, TrackPhoto } from './league.jsx';
import { lapMilliseconds } from './fun-races.jsx';
import { fastestRaceLap, FunRaceClassification } from './fun-race-results.jsx';

function RecordPodium({results}) {
  const groups = resultGroups(results).map(([group,rows])=>[group,rows.filter(row=>row.status==='finished' && row.position>=1 && row.position<=3)]).filter(([,rows])=>rows.length);
  if (!groups.length) return null;
  return <section className="record-panel record-podium">
    <h3>Podium finishers</h3>
    {groups.map(([group,rows])=><div key={group}>
      {group!=='Overall' && <h4>{group}</h4>}
      <ol>{rows.map(row=><li key={row.id}>
        <span data-podium={row.position}><Trophy size={14} aria-hidden="true"/>P{row.position}</span>
        <strong>{row.driver_name}</strong>
      </li>)}</ol>
    </div>)}
  </section>;
}
function RaceSummary({event,results}) {
  const drivers = new Set(results.filter(row=>row.status!=='dns').map(row=>row.driver_id)).size;
  const entries = [
    [UsersRound,'Drivers',results.length ? drivers : null],
    [Clock3,'Race length',event.duration_minutes != null ? event.duration_minutes+' min' : null],
    [CarFront,'Car / Class',event.car_name || event.source_car || event.class_name],
    [Flag,'Track',event.track],
  ].filter(([, ,value])=>value != null && value!=='');
  return <section className="record-panel record-summary">
    <h3>Race summary</h3>
    <dl>{entries.map(([Icon,label,value])=><div key={label}>
      <dt><Icon size={15} aria-hidden="true"/>{label}</dt><dd>{value}</dd>
    </div>)}</dl>
  </section>;
}
function FastestLap({results}) {
  const quickest = fastestRaceLap(results);
  if (!Number.isFinite(quickest)) return null;
  const leaders = results.filter(row=>!['dns','dsq'].includes(row.status) && lapMilliseconds(row.lap_time)===quickest);
  return <section className="record-panel record-fastest">
    <h3><Timer size={16} aria-hidden="true"/>Fastest lap</h3>
    <strong className="fun-best-lap fun-fastest-lap">{leaders[0].lap_time}</strong>
    <span>{leaders.map(row=>row.driver_name).join(' · ')}</span>
  </section>;
}
export function FunRaceRecord({event,results,showPhoto}) {
  const [view,setView]=useState('results');
  const date=new Date(event.starts_at);
  const entrants=event.registered_participants || [];
  const views=[[Trophy,'results','Race Results'],[Info,'details','Event Details']];
  if(entrants.length) views.push([UsersRound,'entries','Entry List']);
  return <article id={event.id} className="league-panel archive-race record-race">
    <header className="record-race-header">
      <div className="record-race-title">
        <time className="date-block" dateTime={event.starts_at} aria-label={dateTime(event.starts_at)}>
          <span>{date.toLocaleDateString(undefined,{month:'short'})}</span><strong>{date.getDate()}</strong>
        </time>
        <div>
          <p className="eyebrow">Fun race · No championship points</p>
          <h2>{event.title}</h2>
          {event.class_name && <span className="archive-event-badge">{event.class_name}</span>}
        </div>
      </div>
      {showPhoto && <TrackPhoto track={event.track}/>}
      <ul className="record-event-meta">
        {event.track && <li><Flag size={15} aria-hidden="true"/>{event.track}</li>}
        {event.format && <li><List size={15} aria-hidden="true"/>{pretty(event.format)}</li>}
        {event.duration_minutes!=null && <li><Clock3 size={15} aria-hidden="true"/>{event.duration_minutes} min</li>}
        {(event.car_name || event.source_car) && <li><CarFront size={15} aria-hidden="true"/>{event.car_name || event.source_car}</li>}
        <li><Pill tone="green">{pretty(event.status)}</Pill></li>
      </ul>
    </header>
    <details className="record-disclosure">
      <summary><List size={16} aria-hidden="true"/>View race record<ChevronDown size={16} aria-hidden="true"/></summary>
      <div className="record-content">
        <div className="record-views" role="group" aria-label="Race record views">
          {views.map(([Icon,key,label])=><button key={key} type="button" className={'league-button' + (view===key?' primary':'')} aria-pressed={view===key} onClick={()=>setView(key)}><Icon size={16} aria-hidden="true"/>{label}</button>)}
        </div>
        {view==='results' && <div className="record-workspace">
          <div className="record-sidebar"><RaceSummary event={event} results={results}/><RecordPodium results={results}/></div>
          <div className="record-main">
            <section className="record-panel">
              <h3>Race results</h3><p className="record-finishing-label">Finishing order</p>
              <FunRaceClassification event={event} results={results} recordBook/>
            </section>
            <FastestLap results={results}/>
          </div>
        </div>}
        {view==='details' && <section className="record-panel record-details">
          <h3>Event details</h3>
          <p><CalendarDays size={15} aria-hidden="true"/>{dateTime(event.starts_at)}</p>
          {event.description && <p>{event.description}</p>}
          {event.session_info && <><h4>Session information</h4><p>{event.session_info}</p></>}
        </section>}
        {view==='entries' && <section className="record-panel record-details"><h3>Entry list</h3><ul>{entrants.map((name,index)=><li key={index}>{name}</li>)}</ul></section>}
        <p className="record-note"><Info size={15} aria-hidden="true"/>Fun Race results stay separate from championship standings.</p>
      </div>
    </details>
  </article>;
}
