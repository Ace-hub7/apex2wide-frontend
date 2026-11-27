import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, CalendarDays, CarFront, ChevronDown, Clock3, Flag, Grid2X2, List, ListFilter, RefreshCw, Search, Trophy, UsersRound } from 'lucide-react';
import { api, CheckeredFlagIcon, dateTime, Empty, Pill, pretty, PublicFooter, PublicHeader } from './shared.jsx';
import './styles.css';
import './league.css';
import './home.js';
import { FunRaceStandings, lapMilliseconds } from './fun-races.jsx';
import { FunRaceRecord } from './record-book.jsx';
import { communityLinks } from './site-links.js';
import { PitWallClassIcon } from './class-icons.jsx';
import { completedRaces, dateLabel, DriverDirectory, emptyLeague, eventLabel, Homepage, RacePodium, resultGroups, StandingsPanel, Statistics, TrackPhoto } from './league.jsx';

import {PaddockShell,pageLink,slug,view} from './paddock-shell.jsx';
import {Schedule,MediaCoverage} from './paddock-racing.jsx';
import pages from '../motorsport-static/pages.json';

const route = view ? slug : location.pathname.split('/').filter(Boolean)[0] || 'races';
const page = ['home','cars','races','results','news','championship','drivers','statistics','media','fun-races'].includes(route) ? route : 'home';
const isRacingPage = page === 'races';
const content = {
  'fun-races': {label:'APEX2WIDE / COMMUNITY RACING',title:'Fun Races',description:'Casual race nights, practice sessions, and special events from league 15552. A separate grid, with its own stories, winners, and results.'},
  cars: { label:'THE APEX2WIDE GARAGE', title:<>Find your class.<br/><span>Make it your race.</span></>, description:'From championship competition to Porsche Cup race nights. Explore the cars that bring our community to the grid.' },
  races: { label:'THE APEX2WIDE RACE CALENDAR', title:<>One community.<br/><span>Every kind of race.</span></>, description:'Championship rounds and race nights for the fun of it. Pick a challenge, check the details, and meet us on the grid.' },
  results: { label:'OFFICIAL RESULTS & PAST EVENTS', title:<>The Record <span>Book</span></>, description:'Published championship and Fun Race results.' },
  news: { label:'STORIES FROM THE GRID', title:<>From the track.<br/><span>From the paddock.</span></>, description:'Race reports, league announcements, and the people behind Apex2Wide Motorsport.' },
  championship: { label:'THE CHAMPIONSHIP', title:<>Every point.<br/><span>Every position.</span></>, description:'The official title fight. Explore published seasons, driver starts, race wins, and championship standings.' },
  drivers: { label:'THE PEOPLE ON THE GRID', title:<>Shared passion.<br/><span>Individual drive.</span></>, description:'Meet the drivers on the Apex2Wide Motorsport roster.' },
  statistics: { label:'STATISTICS & RECORDS', title:<>Earned on track.<br/><span>Recorded here.</span></>, description:'Championship race records, calculated from official published results. Every number has a race behind it.' },
  media: { label:'THE APEX2WIDE PADDOCK', title:<>Watch the racing.<br/><span>Join the story.</span></>, description:'Race coverage on YouTube, news from the league, and the community that makes it happen.' },
}[page];

function ResultTable({ event, results }) {
  const isFunRace = event.kind === 'fun';
  if (!results.length) return <p className="subtle">{isFunRace ? 'Fun-race results are awaiting confirmation.' : 'Official results are awaiting confirmation.'}</p>;
  return resultGroups(results).map(([group, rows]) => {
    const timed = rows.filter(row => !['dns', 'dsq'].includes(row.status));
    const fastest = Math.min(...timed.map(row => lapMilliseconds(row.lap_time)));
    return <div key={group}>
      {event.results_category !== 'overall' && <h3 className="subtle">{pretty(event.results_category)}: {group}</h3>}
      <div className="panel table-panel"><div className="table-scroll" role="region" aria-label={group + ' finishing order'} tabIndex={0}>
        <table><thead><tr>
          <th scope="col">Pos</th><th scope="col">Driver</th><th scope="col">Car no.</th><th scope="col">Car</th><th scope="col">Class</th>
          <th scope="col">Start</th><th scope="col">Interval</th><th scope="col">Avg lap</th><th scope="col">Best lap</th><th scope="col">Finish</th>
          {isFunRace ? <><th scope="col">Laps</th><th scope="col">Incidents</th></> : <th scope="col">Points</th>}
        </tr></thead><tbody>{rows.map(row => {
          const isFastest = Number.isFinite(fastest) && !['dns', 'dsq'].includes(row.status) && lapMilliseconds(row.lap_time) === fastest;
          return <tr key={row.id}>
            <td><span className={'position' + (row.status === 'finished' && row.position <= 3 ? ' podium-' + row.position : '')}>{row.position}</span></td>
            <td><strong>{row.driver_name}</strong>{row.notes && <small className="cell-small">{row.notes}</small>}</td>
            <td>{row.car_number || '—'}</td>
            <td>{row.car_name || event.car_name || event.source_car || '—'}</td>
            <td>{row.source_class || event.class_name || '—'}</td>
            <td>{row.starting_position ?? '—'}</td>
            <td className="mono race-interval">{row.gap || '—'}</td>
            <td className="mono">{row.average_lap_time || '—'}</td>
            <td className="mono">{row.lap_time || '—'}{isFastest && <small className="cell-small classification-fastest">Fastest lap</small>}</td>
            <td>{pretty(row.status)}</td>
            {isFunRace ? <><td>{row.laps_completed ?? '—'}</td><td>{row.incidents ?? '—'}</td></> : <td><span className="classification-points">{row.points}</span></td>}
          </tr>;
        })}</tbody></table>
      </div></div>
    </div>;
  });
}
function groupResultsByEvent(results) {
  const groups = new Map();
  for (const result of results) {
    if (!groups.has(result.event_id)) groups.set(result.event_id, []);
    groups.get(result.event_id).push(result);
  }
  return groups;
}

function RaceArchive({ data }) {
  const params = new URLSearchParams(location.search);
  const [search, setSearch] = useState('');
  const [season, setSeason] = useState('');
  const [classId, setClassId] = useState(params.get('class') || '');
  const [type, setType] = useState(params.get('type') === 'fun' ? 'fun' : '');
  const [order, setOrder] = useState('newest');
  const [listView, setListView] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState({ season, classId, type });
  const races = completedRaces(data);
  const championships = new Map(data.championships.map(row => [row.id, row]));
  const seasonFor = event => championships.get(event.championship_id)?.season;
  const seasons = [...new Set(races.map(seasonFor).filter(Boolean).map(String))].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  const classes = [...new Map(races.filter(event => event.class_id).map(event => [event.class_id, event.class_name]))];
  const resultsByEvent = groupResultsByEvent(data.results);
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = races.filter(event => {
    if ((filters.type && filters.type !== event.kind) || (filters.season && filters.season !== String(seasonFor(event))) || (filters.classId && filters.classId !== event.class_id)) return false;
    if (!terms.length) return true;
    const drivers = (resultsByEvent.get(event.id) || []).flatMap(row => [row.driver_name, row.car_name]);
    const text = [event.title, event.track, eventLabel(event), event.class_name, event.car_name, seasonFor(event), championships.get(event.championship_id)?.name, ...drivers].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
  if (order === 'oldest') filtered.reverse();
  const classifications = filtered.flatMap(event => resultsByEvent.get(event.id) || []);
  const stats = [
    [CheckeredFlagIcon, 'Completed races', filtered.length],
    [Trophy, 'Championship seasons', new Set(filtered.map(event => event.championship_id).filter(Boolean)).size],
    [UsersRound, 'Drivers', new Set(classifications.map(row => row.driver_id)).size],
    [Trophy, 'Different winners', new Set(classifications.filter(row => row.position === 1 && row.status === 'finished').map(row => row.driver_id)).size],
  ];

  return <section className="race-archive" aria-label="The Record Book">
    <div className="archive-stats">{stats.map(([Icon, label, value]) => <div key={label}>
      <Icon size={24} aria-hidden="true"/><span>{label}<strong>{value}</strong></span>
    </div>)}</div>
    <div className="archive-workspace">
    <form className="archive-controls" onSubmit={event => {
      event.preventDefault();
      setFilters({ season, classId, type });
      if (filtersOpen) event.currentTarget.querySelector('.archive-filter-toggle')?.focus();
      setFiltersOpen(false);
    }}>
      <h2><ListFilter size={22} aria-hidden="true"/>Filter results</h2>
      <label className="archive-search"><span>Search races</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Track, event, or driver"/></label>
      <button className="league-button archive-filter-toggle" type="button" aria-controls="archive-filter-options" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
        <ListFilter size={16} aria-hidden="true"/>Filters{[filters.season, filters.classId, filters.type].filter(Boolean).length ? ' (active)' : ''}
      </button>
      <div id="archive-filter-options" className={filtersOpen ? 'is-open' : undefined}>
      {seasons.length > 0 && type !== 'fun' && <label><span><CalendarDays size={16} aria-hidden="true"/>Season</span><select value={season} onChange={event => setSeason(event.target.value)}>
        <option value="">All seasons</option>{seasons.map(value => <option key={value}>{value}</option>)}
      </select></label>}
      <label><span><CheckeredFlagIcon size={16}/>Event type</span><select value={type} onChange={event => { setType(event.target.value); if (event.target.value === 'fun') setSeason(''); }}>
        <option value="">All events</option><option value="championship">Championship</option><option value="fun">Fun races</option>
      </select></label>
      <label><span><CarFront size={16} aria-hidden="true"/>Car class</span><select value={classId} onChange={event => setClassId(event.target.value)}>
        <option value="">All car classes</option>{classes.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <button className="league-button primary" type="submit"><Search size={16} aria-hidden="true"/>Apply filters</button>
      <button className="league-button" type="button" onClick={() => {
        setSearch(''); setSeason(''); setClassId(''); setType(''); setFilters({ season: '', classId: '', type: '' });
      }}><RefreshCw size={16} aria-hidden="true"/>Clear filters</button>
      </div>
    </form>
    <div className="archive-feed">
      <div className="archive-feed-tools">
        <div className="archive-view-picker" role="group" aria-label="Archive view">
          <button type="button" className="league-button" aria-pressed={!listView} onClick={() => setListView(false)}><Grid2X2 size={16} aria-hidden="true"/>Cards</button>
          <button type="button" className="league-button" aria-pressed={listView} onClick={() => setListView(true)}><List size={16} aria-hidden="true"/>List</button>
        </div>
        <label><span>Sort by</span><select value={order} onChange={event => setOrder(event.target.value)}>
        <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
        </select></label>
      </div>
    <p className="archive-count" role="status">{filtered.length} {filtered.length === 1 ? 'race' : 'races'}</p>
    {filtered.length ? <div className={'archive-grid' + (listView ? ' archive-list-view' : '')}>{filtered.map(event => {
      const results = resultsByEvent.get(event.id) || [];
      if (event.kind === 'fun') return <FunRaceRecord key={event.id} event={event} results={results} showPhoto={!listView}/>;
      return <article className="league-panel archive-race" id={event.id} key={event.id}>
        <TrackPhoto track={event.track}/>
        <div className="archive-race-heading"><span className="archive-event-badge">{event.round ? 'Round ' + event.round : eventLabel(event)}</span>
          <span className="archive-car-class">{event.class_name}</span>
          <h2>{event.title}</h2>{event.track !== event.title && <p>{event.track}</p>}
          <time dateTime={event.starts_at}>{dateLabel(event.starts_at)}</time>
        </div>
        <div className="archive-podium"><RacePodium results={results}/></div>
        <details className="archive-classification">
          <summary><List size={16} aria-hidden="true"/>Race results<ChevronDown size={16} aria-hidden="true"/></summary>
          <div className="archive-classification-body">
            <ResultTable event={event} results={results}/>
          </div>
        </details>
      </article>;
    })}</div> : <div className="league-panel"><Empty title="No races match this selection." description={races.length ? 'Try a different search or filter.' : 'Completed races appear after publication.'}/></div>}
    </div></div>
  </section>;
}

function PublicApp(){
  const [fragment,setFragment] = useState(location.hash);
  useEffect(()=>{
    const update=()=>setFragment(location.hash);
    window.addEventListener('hashchange',update);
    return ()=>window.removeEventListener('hashchange',update);
  },[]);
  const[data,setData]=useState(null);const[error,setError]=useState('');const[loading,setLoading]=useState(true);const[filter,setFilter]=useState(()=>isRacingPage&&new URLSearchParams(location.search).get('type')==='fun'?'fun':'all');const[classFilter,setClassFilter]=useState(new URLSearchParams(location.search).get('class')||'');
  async function load(){setLoading(true);setError('');try{setData({ ...emptyLeague, ...await api('/api/public') });}catch(err){setError(err.message);}finally{setLoading(false);}}
  useEffect(()=>{if(page!=='media') load();},[]);
  useEffect(()=>{
    if (!data || !fragment) return;
    let id;
    try { id=decodeURIComponent(fragment.slice(1)); } catch { return; }
    const target=document.getElementById(id);
    const details=target?.querySelector('details');
    if (details) details.open=true;
    target?.scrollIntoView({block:'start'});
  },[data,fragment]);
  function renderContent(){
    if(page==='media')return <MediaCoverage/>;
    if(loading)return <div className="public-loading" role="status" aria-label="Loading racing data"><div className="skeleton"/><div className="skeleton"/></div>;
    if(error)return <div className="panel public-data-error" role="alert"><h2>The paddock is temporarily unavailable.</h2><p>{error}</p><button className="button" onClick={load}><RefreshCw size={15}/>Try again</button></div>;
    if(page==='championship')return <div className="league-subpage-data"><StandingsPanel data={data}/></div>;
    if(page==='drivers')return <div className="league-subpage-data"><DriverDirectory data={data}/></div>;
    if(page==='statistics')return <div className="league-subpage-data"><Statistics data={data}/></div>;
    if(page==='cars'){
      const rows=data.classes.filter(c=>filter==='all'||c.category===filter);
      return <><div className="public-hero-bottom"><div className="public-filter class-filters" aria-label="Filter car classes">{[['all','All classes'],['gt3','GT3'],['porsche_cup','Porsche Cup'],['prototype','Prototypes'],['other','Other']].map(([key,label])=><button key={key} className={filter===key?'selected':''} aria-pressed={filter===key} onClick={()=>setFilter(key)}><PitWallClassIcon category={key}/><span>{label}</span></button>)}</div><span>{data.classes.length} classes</span></div>{rows.length?<div className="public-grid">{rows.map(c=><article className="panel class-card" key={c.id}><div className="class-card-top"><span className="class-card-badge"><PitWallClassIcon category={c.category} width={56} height={45}/></span><Pill tone={c.category==='gt3'?'blue':'purple'}>{c.category==='gt3'?'Championship & community':'Community racing'}</Pill></div><div className="eyebrow">{pretty(c.category)} / iRACING</div><h2>{c.name}</h2><p>{c.description}</p><ul className="car-list">{data.cars.filter(car=>car.class_id===c.id).map(car=><li key={car.id}><CarFront size={15}/>{car.name}<span>{car.manufacturer}</span></li>)}</ul>{!data.cars.some(car=>car.class_id===c.id)&&<p className="subtle">Cars are announced with each event.</p>}<div className="class-card-footer"><span>{data.cars.filter(car=>car.class_id===c.id).length} selectable cars</span><a className="text-button" href={pageLink('races')+'?class='+encodeURIComponent(c.id)}>Find events<ArrowRight size={15}/></a></div></article>)}</div>:<div className="panel"><Empty title="More classes are on the way." description="The team owner is preparing the next additions to the garage."/></div>}</>;
    }
    if(page==='results')return <RaceArchive key={fragment} data={data}/>;
    if(page==='fun-races') return <><Schedule data={data} funOnly/><details className="season-detail"><summary>Fun race standings</summary>
      <FunRaceStandings events={data.events.filter(e=>e.kind==='fun')} results={data.results} roster={data.drivers}/></details></>;
    if(isRacingPage) return <Schedule data={data}/>;
    return <><div className="public-hero-bottom"><div className="public-filter" aria-label="Filter news">{[['all','All stories'],['championship','Championship'],['fun_races','Fun races'],['team','The team'],['announcement','Announcements']].map(([key,label])=><button key={key} className={filter===key?'selected':''} aria-pressed={filter===key} onClick={()=>setFilter(key)}>{label}</button>)}</div><span>THE LATEST FROM APEX2WIDE</span></div>{data.news.some(n=>filter==='all'||n.category===filter)?<div className="news-grid">{data.news.filter(n=>filter==='all'||n.category===filter).map(n=><article key={n.id} id={n.id} className="panel news-article"><div className="eyebrow">{pretty(n.category)}<span>/</span>{dateTime(n.published_at)}</div><h2>{n.title}</h2>{n.excerpt&&<p className="news-excerpt">{n.excerpt}</p>}<div className="article-body">{n.body}</div></article>)}</div>:<div className="panel"><Empty title="Every team has a story." description="Our next chapter is on its way. Team news and race reports appear here when published."/></div>}</>;
  }
  if (pages.some(item=>item.slug===page)) return <PaddockShell page={page}>{renderContent()}</PaddockShell>;
  if (page === 'home') return <div className="league-site league-site-home"><PublicHeader/><Homepage data={data || emptyLeague} loading={loading} error={error} onRetry={load}/><PublicFooter/></div>;
  return <div className="league-site"><PublicHeader/><div className="public-shell"><main><section className={page === 'results' ? 'public-hero archive-hero' : 'public-hero'}><div className="eyebrow"><span className="blue-line"/>{content.label}</div><h1>{content.title}</h1><p>{content.description}</p></section>{renderContent()}</main></div><PublicFooter/></div>;
}
createRoot(document.getElementById('root')).render(<PublicApp/>);
