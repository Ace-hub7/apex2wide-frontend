import React from 'react';
import { CalendarDays, ChevronDown, Clock3, Flag, Trophy, UsersRound } from 'lucide-react';
import { dateTime, Pill, pretty } from './shared.jsx';
import { resultGroups } from './league.jsx';
import { lapMilliseconds } from './fun-races.jsx';

function DriverDetails({event, row, recordBook, quickest}) {
  const fields = [
    ['Car number', row.car_number], ['Car', row.car_name || event.car_name || event.source_car],
    ['Class', row.source_class || event.class_name], ['Start', row.starting_position],
    ['Average lap', row.average_lap_time], ['Finish', pretty(row.status)],
    ['Laps', row.laps_completed], ['Incidents', row.incidents], ['Notes', row.notes],
    ...(recordBook ? [['Best lap',row.lap_time,quickest?'fun-best-lap fun-fastest-lap':'fun-best-lap'],['Gap',row.gap,'fun-gap']] : []),
  ].filter(([,value])=>value != null && value !== '');
  return <details className="fun-driver-details">
    <summary aria-label={'Driver details for ' + row.driver_name}>Details</summary>
    <dl>{fields.map(([label,value,tone])=><div key={label} className={tone && 'record-mobile-timing'}>
      <dt>{label}</dt><dd className={tone}>{value}</dd>
    </div>)}</dl>
  </details>;
}

const eligible = row => !['dns','dsq'].includes(row.status);
export function fastestRaceLap(results) {
  return results.reduce((best,row)=>eligible(row)?Math.min(best,lapMilliseconds(row.lap_time)):best,Infinity);
}
export function FunRaceClassification({event, results, recordBook = false}) {
  if (!results.length) return <p className="race-note">Fun-race results are awaiting confirmation.</p>;
  const fastest = fastestRaceLap(results);
  return resultGroups(results).map(([group,rows])=><div className={'fun-classification' + (recordBook?' record-classification':'')} key={group}>
    {event.results_category !== 'overall' && <h4>{pretty(event.results_category)} · {group}</h4>}
    <table aria-label={group + ' finishing order'}>
      <thead><tr>
        <th scope="col">Pos</th><th scope="col">Driver</th>
        <th scope="col" className="fun-car-column">Car no.</th><th scope="col" className="fun-car-column fun-car-class">Car / Class</th>
        <th scope="col" className="fun-timing">Best lap</th><th scope="col" className="fun-timing">Gap</th>
      </tr></thead>
      <tbody>{rows.map(row=>{
        const quickest = Number.isFinite(fastest) && eligible(row) && lapMilliseconds(row.lap_time)===fastest;
        return <tr key={row.id}>
          <td><span className="fun-classification-position" data-podium={row.status==='finished' && row.position<=3 ? row.position : undefined}>{row.position}</span></td>
          <td><strong>{row.driver_name}</strong><DriverDetails event={event} row={row} recordBook={recordBook} quickest={quickest}/></td>
          <td className="fun-car-column">{row.car_number || '—'}</td>
          <td className="fun-car-column fun-car-class">
            {row.car_name || event.car_name || event.source_car || row.source_class || event.class_name || '—'}
          </td>
          <td className={'fun-timing fun-best-lap'+(quickest?' fun-fastest-lap':'')}>{row.lap_time || '—'}</td>
          <td className="fun-timing fun-gap">{row.gap || '—'}</td>
        </tr>;
      })}</tbody>
    </table>
  </div>);
}

export function FunRaceResultCard({event,results}) {
  const date = new Date(event.starts_at);
  const completed = event.status === 'completed';
  const entrants = event.registered_participants || [];
  return <article className="league-panel fun-result-card" id={event.id}>
    <header className="fun-result-header">
      <time className="date-block" dateTime={event.starts_at} aria-label={dateTime(event.starts_at)}>
        <span>{date.toLocaleDateString(undefined,{month:'short'})}</span><strong>{date.getDate()}</strong>
      </time>
      <div>
        <h3>{event.title}</h3>
        <ul className="fun-result-meta">
          <li><Flag size={14} aria-hidden="true"/>{event.track}</li>
          <li>{event.class_name}</li>
          <li><Clock3 size={14} aria-hidden="true"/>{pretty(event.format)} · {event.duration_minutes} min</li>
        </ul>
      </div>
      <Pill tone={completed?'green':event.status==='cancelled'?'red':'blue'}>{pretty(event.status)}</Pill>
    </header>
    <details className="fun-event-disclosure">
      <summary>{completed?'View race results':'View event details'}<ChevronDown size={16} aria-hidden="true"/></summary>
      <div className="fun-result-content">
        {completed && <section className="fun-classification-panel" aria-label="Fun Race Classification">
          <h4 className="fun-classification-heading"><Trophy size={18} aria-hidden="true"/>Fun Race Classification</h4>
          <FunRaceClassification event={event} results={results}/>
          {results.length>0 && <ul className="fun-classification-summary">
            <li><UsersRound size={16} aria-hidden="true"/>{new Set(results.filter(row=>row.status!=='dns').map(row=>row.driver_id)).size} drivers</li>
            <li><Clock3 size={16} aria-hidden="true"/>{event.duration_minutes} min</li>
          </ul>}
        </section>}
        <section className="fun-event-information" aria-label="Event details">
          <h4>Event details</h4>
          <ul className="fun-result-meta">
            <li><CalendarDays size={14} aria-hidden="true"/>{dateTime(event.starts_at)}</li>
            {event.car_name || event.source_car ? <li>{event.car_name || event.source_car}</li> : null}
            <li>{pretty(event.results_category)} classification</li>
          </ul>
          {event.description && <p>{event.description}</p>}
          {event.session_info && <><h4>Session information</h4><p>{event.session_info}</p></>}
          {entrants.length>0 && <><h4>Entry list ({entrants.length})</h4><p>{entrants.join(' · ')}</p></>}
          {event.status==='scheduled' && !entrants.length && <p>Registered participants are not available for this session.</p>}
          <p>Fun-race results stay separate from championship standings.</p>
        </section>
      </div>
    </details>
  </article>;
}
