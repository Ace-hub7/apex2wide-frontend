import React, { useEffect, useState } from 'react';
import { ChevronDown, Trophy } from 'lucide-react';
import { api, dateTime, pretty } from './shared.jsx';
import { pollClock, pollCountdown, usePollTime } from './poll-clock.js';

import { communityEndpoint, communityPage, communityVotingHost, PollSummary } from './community-polls.jsx';

export const lapMilliseconds = value => {
  const match=/^(\d+):([0-5]\d)\.(\d{3})$/.exec(value || '');
  return match ? Number(match[1])*60000+Number(match[2])*1000+Number(match[3]) : Infinity;
};
export function funRaceSummary(events,results) {
  const ids=new Set(events.filter(e=>e.kind==='fun'&&e.status==='completed').map(e=>e.id));
  const rows=results.filter(r=>ids.has(r.event_id)&&r.status!=='dns');
  return {events:ids.size,drivers:new Set(rows.map(r=>r.driver_id)).size,laps:rows.reduce((sum,r)=>sum+(r.laps_completed || 0),0)};
}
export function FunRaceVotingPreview() {
  return <section className="league-panel fun-voting-preview" aria-labelledby="fun-voting-title">
    <div>
      <h2 id="fun-voting-title">Vote for the next Fun Race</h2>
      <p>Help choose the next racing class. Select up to two classes and see the results live.</p>
    </div>
    <div className="fun-voting-action">
      <a href="/class-voting/" className="league-button primary">Cast Your Vote</a>
    </div>
  </section>;
}
export function HomeVoting() {
  const [overview,setOverview]=useState(null);
  const [community,setCommunity]=useState(null);
  const now=usePollTime(overview?.polls.some(poll=>poll.state==='open'));
  useEffect(()=>{
    const controller=new AbortController();
    api('/api/class-voting/overview',{signal:controller.signal}).then(setOverview).catch(()=>{});
    if (communityVotingHost) api(communityEndpoint,{signal:controller.signal}).then(setCommunity).catch(()=>{});
    return ()=>controller.abort();
  },[]);
  if (!communityVotingHost && !overview?.polls.length) return null;
  const official=overview?.polls || [];
  const active=communityVotingHost?official.filter(poll=>pollClock(poll,now).status==='open'):official;
  const memberPolls=community?.polls.filter(poll=>poll.open).slice(0,3) || [];
  return <section className="league-panel home-voting" aria-labelledby="home-voting-title">
    <h2 id="home-voting-title">{communityVotingHost?'Community Voting':'Fun Race voting'}</h2>
    {communityVotingHost && <>
      <p>Help decide what's next on the track.</p>
      <div className="community-actions">
        <a className="league-button primary" href={communityPage}>Vote Now</a>
        {community?.signedIn && <a className="league-button" href={communityPage+'&create=1'}>Create Poll</a>}
      </div>
      {!active.length && !memberPolls.length && <p>No active polls right now.</p>}
    </>}
    {active.map(poll=>{
      const clock=pollClock(poll,now);
      return <div key={poll.id} className="home-voting-poll">
      <div><h3>{poll.title}</h3>{communityVotingHost && <PollSummary poll={poll}/>}<p>{poll.kind==='track'?'Track selection':'Class selection'} · {pretty(clock.status)}</p>
        <p className="poll-clock">{pollCountdown(clock)}</p></div>
      <a className="league-button" href={'/class-voting/'+(poll.kind==='track'?'?kind=track':'')}>
        {poll.kind==='track'?'View track vote':'View class vote'}
      </a>
    </div>;})}
    {memberPolls.map(poll=><div key={poll.id} className="home-voting-poll">
      <div><h3>{poll.title}</h3><PollSummary poll={poll}/></div>
      <a className="league-button" href={communityPage+'#poll-'+poll.id}>View community poll</a>
    </div>)}
    {official.some(poll=>poll.kind==='class') && <div className="home-voting-classes">
      <h3>Custom classes and verified aliases</h3>
      <p>Choose “G — Other / Custom Class” on the class ballot to vote for a catalog car or verified alias.</p>
      {!!overview.customClasses.length && <ul>{overview.customClasses.map(({name})=><li key={name}>{name}</li>)}</ul>}
      {!!overview.aliases.length && <dl>{overview.aliases.map(({alias,name})=><div key={alias}><dt>{alias}</dt><dd>{name}</dd></div>)}</dl>}
    </div>}
  </section>;
}
const percentage = (count, starts) => starts ? new Intl.NumberFormat(undefined, {
  style: 'percent', maximumFractionDigits: 1,
}).format(count / starts) : '—';

function DriverStanding({ driver, rank }) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = 'fun-standing-' + driver.id;
  return <>
    <tr>
      <td><span className="fun-standing-rank" data-rank={rank}>{rank}</span></td>
      <th scope="row">
        <button type="button" className="fun-standing-toggle" aria-expanded={expanded} aria-controls={detailsId} onClick={()=>setExpanded(value=>!value)}>
          <span>{driver.name}{driver.carNumber && <small>#{driver.carNumber}</small>}</span>
          <ChevronDown size={15} aria-hidden="true"/>
        </button>
      </th>
      <td className={driver.wins ? 'fun-standing-wins' : undefined}>{driver.wins}</td>
      <td>{driver.podiums}</td><td>{driver.starts}</td>
      <td className="fun-standing-best">{driver.bestFinish ?? '—'}</td>
    </tr>
    <tr id={detailsId} className="fun-standing-detail-row" hidden={!expanded}>
      <td colSpan={6}>
        <dl className="fun-standing-metrics">
          <div><dt>Win rate</dt><dd>{percentage(driver.wins,driver.starts)}</dd></div>
          <div><dt>Podium rate</dt><dd>{percentage(driver.podiums,driver.starts)}</dd></div>
          {driver.bestFinish != null && <div><dt>Best finish</dt><dd>P{driver.bestFinish}</dd></div>}
          <div><dt>Total starts</dt><dd>{driver.starts}</dd></div>
        </dl>
        <h3>Fun Race history</h3>
        <ul className="fun-standing-history">{driver.history.map(({event,result})=><li key={result.id}>
          <div><strong>{event.title}</strong><time dateTime={event.starts_at}>{dateTime(event.starts_at)}</time></div>
          <span>{result.status==='finished' ? 'P'+result.position : pretty(result.status)}{result.car_number && <> · #{result.car_number}</>}</span>
        </li>)}</ul>
      </td>
    </tr>
  </>;
}

export function FunRaceStandings({ events, results, roster }) {
  const races = new Map(events.filter(event =>
    event.kind === 'fun' && event.status === 'completed' && !['practice', 'time_trial'].includes(event.format)
  ).map(event => [event.id, event]));
  const rosterNumbers = new Map((roster || []).map(driver=>[driver.id,driver.racing_number]));
  const drivers = new Map();
  for (const result of results) {
    const event = races.get(result.event_id);
    if (!event || result.status === 'dns') continue;
    const driver = drivers.get(result.driver_id) || { id: result.driver_id, name: result.driver_name, starts: 0, wins: 0, podiums: 0, bestFinish: null, history: [] };
    driver.starts++;
    driver.history.push({event,result});
    if (result.status === 'finished') {
      if (result.position === 1) driver.wins++;
      if (result.position <= 3) driver.podiums++;
      if (Number.isInteger(result.position) && result.position > 0) driver.bestFinish = Math.min(driver.bestFinish ?? Infinity, result.position);
    }
    drivers.set(driver.id, driver);
  }
  const standings = [...drivers.values()].sort((a, b) =>
    b.wins - a.wins || b.podiums - a.podiums || b.starts - a.starts || a.name.localeCompare(b.name));
  for (const driver of standings) {
    driver.history.sort((a,b)=>Date.parse(b.event.starts_at)-Date.parse(a.event.starts_at));
    const numbers = new Set(driver.history.map(({result})=>result.car_number).filter(Boolean));
    driver.carNumber = numbers.size === 1 ? [...numbers][0] : numbers.size === 0 ? rosterNumbers.get(driver.id) : null;
  }

  return <section className="league-panel standings-panel fun-standings" aria-labelledby="fun-standings-title">
    <div className="league-panel-heading"><h2 id="fun-standings-title"><Trophy size={20} aria-hidden="true"/>Fun Race Standings</h2></div>
    {standings.length ? <>
      <div className="fun-standings-table" role="region" aria-label="Fun Race standings table">
        <table>
          <thead><tr><th scope="col">Rank</th><th scope="col">Driver</th><th scope="col">Wins</th><th scope="col">Podiums</th><th scope="col">Starts</th><th scope="col" className="fun-standing-best">Best finish</th></tr></thead>
          <tbody>{standings.map((driver,index)=><DriverStanding key={driver.id} driver={driver} rank={index+1}/>)}</tbody>
        </table>
      </div>
      <p className="league-panel-foot">Ranked by wins, podiums, then starts. Practice and time trials are excluded.</p>
    </> : <p className="race-note">Standings appear when a completed Fun Race has published results.</p>}
  </section>;
}
export function FunRaceHighlights({event,results}) {
  const podium=results.filter(r=>r.status==='finished'&&r.position<=3).sort((a,b)=>a.position-b.position);
  const fastest=results.filter(r=>!['dns','dsq'].includes(r.status)&&Number.isFinite(lapMilliseconds(r.lap_time))).sort((a,b)=>lapMilliseconds(a.lap_time)-lapMilliseconds(b.lap_time));
  const leaders=fastest.filter(r=>lapMilliseconds(r.lap_time)===lapMilliseconds(fastest[0]?.lap_time));
  if(!podium.length&&!leaders.length)return null;
  return <div className="fun-highlights" aria-label="Fun race highlights">{podium.map(r=><div key={r.id}><span className="eyebrow">{r.position===1?(event.format==='practice'?'SESSION LEADER':'WINNER'):`P${r.position} / PODIUM`}{event.results_category!=='overall'?` · ${r.result_group}`:''}</span><strong>{r.driver_name}</strong></div>)}{leaders.length>0&&<div><span className="eyebrow">FASTEST LAP</span><strong>{leaders[0].lap_time}</strong><small>{leaders.map(r=>r.driver_name).join(' · ')}</small></div>}</div>;
}
