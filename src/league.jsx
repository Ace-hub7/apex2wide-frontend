import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, BarChart3, CalendarDays, CarFront, Clock3, Flag, Gauge, Info, Newspaper, Play, RefreshCw, Trophy, Users, Vote } from 'lucide-react';
import { CheckeredFlagIcon, DiscordIcon, Empty, pretty } from './shared.jsx';
import { communityLinks } from './site-links.js';
import { HomeVoting, lapMilliseconds } from './fun-races.jsx';

export const emptyLeague = { championships: [], standings: [], events: [], results: [], classes: [], cars: [], news: [] };
const upcomingEvents = data => data.events.filter(event => event.status === 'scheduled' && new Date(event.starts_at) >= new Date()).sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
const external = { target: '_blank', rel: 'noopener noreferrer' };
export const dateLabel = value => new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
const timeLabel = value => new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date(value));
const trackImages = {
  'watkins glen': 'watkins-glen', sebring: 'sebring', 'road america': 'road-america',
  'laguna seca': 'laguna-seca', 'sonoma raceway': 'sonoma', interlagos: 'interlagos',
};

export function TrackPhoto({ track }) {
  const key = Object.keys(trackImages).find(name => track?.toLowerCase().includes(name));
  return <div className="track-photo" aria-hidden="true">{key
    ? <img src={'/racing/' + trackImages[key] + '.jpg'} alt="" loading="lazy" decoding="async"/>
    : <Flag size={28}/>}</div>;
}

export const completedRaces = data => data.events.filter(event => event.status === 'completed').sort((a, b) => new Date(b.starts_at) - new Date(a.starts_at));
export const eventLabel = event => event.kind === 'fun' ? 'Fun race' : event.round ? 'Championship · Round ' + event.round : 'Championship';
export const classificationLink = event => '/results/#' + encodeURIComponent(event.id);

export function resultGroups(results) {
  const groups = new Map();
  for (const result of results) {
    const group = result.result_group || 'Overall';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(result);
  }
  return [...groups].map(([group, rows]) => [group, rows.sort((a, b) => a.position - b.position)]);
}

export function RacePodium({ results }) {
  const groups = resultGroups(results);
  return groups.length ? groups.map(([group, rows]) => <div className="race-podium" key={group}>
    {group !== 'Overall' && <strong>{group}</strong>}
    <ol>{rows.filter(row => row.position <= 3 && row.status === 'finished').map(row => <li key={row.id}>
      <span className={'league-position podium-' + row.position}>{row.position}</span>
      <strong>{row.driver_name}</strong><span className="mono">{row.gap || '—'}</span>
    </li>)}</ol>
    {!rows.some(row => row.position <= 3 && row.status === 'finished') && <p className="race-note">No classified podium finishers.</p>}
  </div>) : <p className="race-note">Classification pending.</p>;
}

function fastestLapCounts(data, championship) {
  const counts = new Map();
  const resultsByEvent = new Map();
  for (const result of data.results) {
    if (!resultsByEvent.has(result.event_id)) resultsByEvent.set(result.event_id, []);
    resultsByEvent.get(result.event_id).push(result);
  }
  for (const event of data.events) {
    if (event.kind !== 'championship' || event.status !== 'completed' || event.championship_id !== championship?.id) continue;
    const timed = (resultsByEvent.get(event.id) || []).filter(row => !['dns', 'dsq'].includes(row.status) && Number.isFinite(lapMilliseconds(row.lap_time)));
    const fastest = Math.min(...timed.map(row => lapMilliseconds(row.lap_time)));
    for (const row of timed) {
      if (lapMilliseconds(row.lap_time) === fastest) counts.set(row.driver_id, (counts.get(row.driver_id) || 0) + 1);
    }
  }
  return counts;
}

export function LeagueDataState({ loading, error, onRetry, children }) {
  if (loading) return <div className="league-loading" role="status" aria-label="Loading racing data"><div className="skeleton"/><div className="skeleton"/><span>Loading official league data…</span></div>;
  if (error) return <div className="league-data-error" role="alert"><Info size={22}/><div><h3>Live racing data is temporarily unavailable.</h3><button className="league-button outline" onClick={onRetry}><RefreshCw size={16}/>Try again</button></div></div>;
  return children;
}

export function StandingsPanel({ data, compact = false }) {
  const [selected, setSelected] = useState(new URLSearchParams(location.search).get('season') || '');
  const championship = data.championships.find(c => c.id === selected) || data.championships[0];
  const standings = data.standings.filter(row => row.championship_id === championship?.id);
  const rows = compact ? standings.slice(0, 10) : standings;
  const fastest = fastestLapCounts(data, championship);
  return <section className="league-panel standings-panel" id="standings" aria-label="Championship standings">
    <div className="league-panel-heading"><h2><Trophy size={20}/>Championship standings</h2></div>
    <div className="standings-season">{data.championships.length > 1 ? <label><span className="sr-only">Select championship</span><select value={championship?.id || ''} onChange={e => setSelected(e.target.value)}>{data.championships.map(c => <option value={c.id} key={c.id}>{c.name} · {c.season}</option>)}</select></label> : <span>{championship ? championship.name + ' · ' + championship.season : 'Official season to be announced'}</span>}</div>
    <div className="league-table-scroll"><table><thead><tr>
      <th scope="col" aria-label="Position">#</th><th scope="col">Driver</th><th scope="col" aria-label="Points">Pts</th>{!compact && <><th scope="col">Starts</th><th scope="col">Wins</th><th scope="col" aria-label="Podiums">Pod</th><th scope="col" aria-label="Fastest laps">FL</th></>}
    </tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={row.id || row.driver_id}>
      <td><span className={'league-position' + (index === 0 ? ' first' : '')}>{index + 1}</span></td>
      <td><strong>{row.name}</strong>{!compact && row.team && <small>{row.team}</small>}</td>
      <td className="league-points">{row.points}</td>{!compact && <><td>{row.starts}</td><td>{row.wins}</td><td>{row.podiums ?? '—'}</td><td>{fastest.get(row.driver_id) || 0}</td></>}
    </tr>) : <tr><td colSpan={compact ? 3 : 7} className="table-empty">No championship results published yet.</td></tr>}</tbody></table></div>
    <div className="league-panel-foot">{compact ? <a href={'/championship/' + (championship ? '?season=' + encodeURIComponent(championship.id) : '')}>Full standings</a> : <span>Fastest laps are based on published lap times. Fun races have separate classifications.</span>}</div>
  </section>;
}

function QuickLinks() {
  const links = [
    ['Championship', '/championship/', Trophy], ['Race calendar', '/races/', CalendarDays],
    ['Race archive', '/results/', CheckeredFlagIcon], ['Fun Races', '/fun-races/', Flag],
    ['Cars and classes', '/cars/', CarFront], ['Drivers', '/drivers/', Users], ['Statistics', '/statistics/', BarChart3],
    ['Poll', '/admin/#class-voting', Vote],
  ];
  return <nav className="league-shortcuts" aria-label="League shortcuts">{links.map(([label, href, Icon]) =>
    <a href={href} key={href}><Icon size={21} aria-hidden="true"/><span>{label}</span></a>
  )}</nav>;
}

export function CommunityCards() {
  const cards = [
    { title: 'JOIN THE GRID', text: 'All drivers welcome — from rookies to experienced racers.', action: 'Get Started', href: communityLinks.discord, Icon: Users },
    { title: 'WATCH & FOLLOW', text: 'Race highlights, hotlaps, and league coverage on YouTube.', action: 'Watch Now', href: communityLinks.youtube, Icon: Play },
  ];
  return <div className="community-cards">{cards.map(({ title, text, action, href, Icon }) => <article className="league-panel community-card" key={title}><h3><Icon size={24}/>{title}</h3><p>{text}</p><a className="league-button outline" href={href} {...external}>{action}</a></article>)}</div>;
}

function LatestResults({ data, event }) {
  return <section className="league-panel latest-results" id="results">
    <div className="league-panel-heading"><h2><Flag size={20}/>Latest race result</h2></div>
    {event ? <><div className="latest-race-meta"><TrackPhoto track={event.track}/><div><span className="league-eyebrow">{eventLabel(event)}</span><h3>{event.track}</h3><time dateTime={event.starts_at}>{dateLabel(event.starts_at)}</time></div></div>
      <RacePodium results={data.results.filter(result => result.event_id === event.id)}/>
    </> : <p className="race-note">No completed races have been published.</p>}
    <div className="league-panel-foot"><a href={event ? classificationLink(event) : '/results/'}>{event ? 'Full classification' : 'Race archive'}</a></div>
  </section>;
}

function PreviousRaces({ data, races }) {
  return <section className="league-panel previous-races"><div className="league-panel-heading"><h2><Clock3 size={20}/>Previous races</h2><a className="league-text-link" href="/results/">View full archive</a></div>
    {races.length ? <div className="previous-race-list">{races.map(event => {
      const winners = resultGroups(data.results.filter(result => result.event_id === event.id))
        .flatMap(([group, rows]) => rows.filter(row => row.status === 'finished' && row.position === 1)
          .map(row => group === 'Overall' ? row.driver_name : group + ': ' + row.driver_name));
      return <article className="previous-race" key={event.id}><TrackPhoto track={event.track}/><div>
        <span className="league-eyebrow">{eventLabel(event)}</span><h3>{event.track}</h3>
        <time dateTime={event.starts_at}>{dateLabel(event.starts_at)}</time>
        <p>{winners.length ? 'Winner: ' + winners.join(' · ') : 'Winner pending'}</p>
        <a className="league-text-link" href={classificationLink(event)}>View results</a>
      </div></article>;
    })}</div> : <p className="race-note">Completed races will appear here when published.</p>}
  </section>;
}

function LeagueNews({ news }) {
  return <section className="league-panel paddock-news"><div className="league-panel-heading"><h2><Newspaper size={20}/>League news</h2><a className="league-text-link" href="/news/">All news</a></div>
    {news.length ? [...news].sort((a,b) => Date.parse(b.published_at) - Date.parse(a.published_at)).slice(0, 1).map(story => <a className="news-preview" key={story.id} href={'/news/#' + encodeURIComponent(story.id)}><img src="/racing/bmw-m4-gt3-small.jpg" alt="" loading="lazy"/><h3>{story.title}</h3>{story.excerpt && <p>{story.excerpt}</p>}<time dateTime={story.published_at}>{dateLabel(story.published_at)}</time></a>)
      : <p className="race-note">League updates will appear here when published.</p>}
  </section>;
}

export function Homepage({ data, loading, error, onRetry }) {
  const races = completedRaces(data);
  const next = upcomingEvents(data)[0];
  const featured = next || races[0];
  return <main id="home" className="league-home">
    <div className="site-container a2w-front-grid">
    <section className="league-hero">
      <picture className="hero-racing-photo">
        <img
          src="/racing/laguna-seca-home-1280.webp"
          srcSet="/racing/laguna-seca-home-720.webp 720w, /racing/laguna-seca-home-1280.webp 1280w, /racing/laguna-seca-home-1920.webp 1920w, /racing/laguna-seca-home-3840.webp 3840w"
          sizes="(max-width: 700px) 100vw, (max-width: 1050px) 85vw, min(65vw, 1100px)"
          width="1920"
          height="1080"
          alt="A red BMW GT3 leads blue prototypes and a green GT car through Laguna Seca"
          fetchPriority="high"
        />
      </picture>
      <div className="site-container hero-copy">
        <div className="league-eyebrow"><span className="racing-slashes" aria-hidden="true"/>{next ? "Next race · " + eventLabel(next) : featured ? "Latest race · " + eventLabel(featured) : "Apex2Wide Motorsport · iRacing League"}</div>
        <h1>{featured ? featured.track : <>BUILT TO RACE.<br/>DRIVEN <span>TOGETHER.</span></>}</h1>
        <p>{featured && [featured.title !== featured.track && featured.title, dateLabel(featured.starts_at), timeLabel(featured.starts_at)].filter(Boolean).join(" · ")}</p>
        {!next && !loading && !error && <p>Next race date to be announced.</p>}
        <div className="hero-buttons">
          <a className="league-button primary" href={next ? "/races/#" + encodeURIComponent(next.id) : featured ? classificationLink(featured) : "/races/"}><CalendarDays size={19}/>{next ? "Event details" : featured ? "View result" : "Race calendar"}</a>
          <a className="league-button outline discord-action" href={communityLinks.discord} {...external}><DiscordIcon size={20}/>Join Our Discord</a>
        </div>
      </div>
    </section>
    {featured && <section className="a2w-event-strip" aria-label="Featured race information">
      <div><CalendarDays size={20}/><span>Race date<strong>{dateLabel(featured.starts_at)}</strong></span></div>
      <div><CarFront size={20}/><span>Class<strong>{featured.class_name || '—'}</strong></span></div>
      <div><Flag size={20}/><span>Format<strong>{featured.format ? pretty(featured.format) : '—'}</strong></span></div>
      <div><Clock3 size={20}/><span>Duration<strong>{featured.duration_minutes != null ? featured.duration_minutes + ' min' : '—'}</strong></span></div>
    </section>}<div className="a2w-front-standings"><LeagueDataState loading={loading} error={error} onRetry={onRetry}><StandingsPanel data={data} compact/></LeagueDataState></div>
    {!loading && !error && <div className="dashboard-reports">
      <LatestResults data={data} event={races[0]}/>
      <LeagueNews news={data.news}/>
    </div>}
    <nav className="a2w-bottom-links" aria-label="Explore the league">
      <a href="/championship/"><Flag/><span><strong>Racing</strong>Championships and standings</span><ArrowRight size={18}/></a>
      <a href="/drivers/"><Users/><span><strong>Drivers</strong>Meet the grid</span><ArrowRight size={18}/></a>
      <a href="/races/"><CalendarDays/><span><strong>Calendar</strong>Race dates and event details</span><ArrowRight size={18}/></a>
    </nav>
    </div>
    <div className="site-container home-racing-content">
    <nav className="a2w-feature-links" aria-label="Community racing">
      <a href="/class-voting/"><Vote size={30}/><span><strong>Vote</strong>Vote on upcoming cars and tracks</span><ArrowRight size={20}/></a>
      <a href="/fun-races/"><Flag size={30}/><span><strong>Fun Races</strong>Join our community race events</span><ArrowRight size={20}/></a>
    </nav>
      <QuickLinks/>
      <HomeVoting/>
      {!loading && !error && <div><PreviousRaces data={data} races={races.slice(0, 3)}/></div>}
      {!loading && !error && <section id="drivers" className="home-desktop-roster" aria-labelledby="home-drivers-heading">
        <div className="section-caption"><h2 id="home-drivers-heading">Drivers</h2><a className="league-text-link" href="/drivers/">Driver directory<ArrowRight size={16}/></a></div>
        <DriverDirectory data={data} nameHeading="h3"/>
      </section>}
      <section id="community" aria-label="The Apex2Wide community"><CommunityCards/></section>
      <p className="hero-photo-credit">Race Archive banner adapted from <a href="https://commons.wikimedia.org/wiki/File:PMR_BMW_1_WGI25_10.jpg" {...external}>SmackJam’s Watkins Glen photo</a>
        {' '}under <a href="https://creativecommons.org/licenses/by-sa/4.0/" {...external}>CC BY-SA 4.0</a>.
      </p>
    </div>
  </main>;
}

export function DriverDirectory({ data, nameHeading: NameHeading = 'h2' }) {
  const [search, setSearch] = useState('');
  const drivers = new Map();
  for (const row of data.standings) if (!drivers.has(row.driver_id)) drivers.set(row.driver_id, { id: row.driver_id, name: row.name, team: row.team, racing_number: row.racing_number, car: row.car_name });
  for (const result of data.results) if (!drivers.has(result.driver_id)) drivers.set(result.driver_id, { id: result.driver_id, name: result.driver_name });
  for (const driver of data.drivers ?? []) drivers.set(driver.id, { ...drivers.get(driver.id), ...driver });
  const rows = [...drivers.values()].sort((a, b) => a.name.localeCompare(b.name)).filter(d => `${d.name} ${d.team || ''} ${d.racing_number || ''}`.toLowerCase().includes(search.toLowerCase()));
  return <><div className="directory-toolbar"><span>{drivers.size} {drivers.size === 1 ? 'driver' : 'drivers'} on the roster</span><label className="driver-search"><span className="sr-only">Search drivers</span><input type="search" placeholder="Search name, team or number" value={search} onChange={e => setSearch(e.target.value)}/></label></div>{rows.length ? <div className="driver-grid">{rows.map(driver => <article className="league-panel driver-card" key={driver.id}><span className="driver-number">{driver.racing_number ? '#' + driver.racing_number : <Users size={29}/>}</span><span className="league-eyebrow">APEX2WIDE / DRIVER</span><NameHeading>{driver.name}</NameHeading><p>{driver.team || 'Independent driver'}</p>{driver.car && <span className="driver-car"><CarFront size={16}/>{driver.car}</span>}</article>)}</div> : <div className="league-panel"><Empty title={search ? 'No matching drivers.' : 'The grid is taking shape.'} description={search ? 'Try another name, team, or racing number.' : 'Drivers will appear here when they are added to the roster.'}/></div>}</>;
}

export function Statistics({ data }) {
  const events = data.events.filter(e => e.kind === 'championship' && e.status === 'completed');
  const eventIds = new Set(events.map(e => e.id));
  const results = data.results.filter(r => eventIds.has(r.event_id) && r.status !== 'dns');
  const drivers = new Map();
  for (const result of results) {
    const row = drivers.get(result.driver_id) || { id: result.driver_id, name: result.driver_name, starts: 0, wins: 0, podiums: 0 };
    row.starts++; if (result.status === 'finished') { if (result.position === 1) row.wins++; if (result.position <= 3) row.podiums++; }
    drivers.set(row.id, row);
  }
  const records = [['Most wins', 'wins', Trophy], ['Most podiums', 'podiums', BarChart3], ['Most starts', 'starts', Flag]];
  return <><p className="stats-scope">Calculated from completed, published championship classifications. Fun races and unpublished records are excluded.</p><div className="league-stat-grid">{[[data.championships.length, 'Published championships'], [events.length, 'Completed championship races'], [drivers.size, 'Championship race starters']].map(([value, label]) => <article className="league-panel league-stat" key={label}><strong>{value}</strong><span>{label}</span></article>)}</div><div className="league-records">{records.map(([label, key, Icon]) => {
    const ranked = [...drivers.values()].sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name));
    const leaders = ranked.filter(row => row[key] > 0 && row[key] === ranked[0]?.[key]);
    return <section className="league-panel record-card" key={key}><div className="league-panel-heading"><h2><Icon size={21}/>{label}</h2></div>{leaders.length ? <div className="record-value"><strong>{leaders[0][key]}</strong><p>{leaders.map(row => row.name).join(' · ')}</p>{leaders.length > 1 && <small>Joint record holders</small>}</div> : <div className="record-value"><strong>—</strong><p>Awaiting official classifications.</p></div>}</section>;
  })}</div></>;
}

export function MediaHub({ data }) {
  return <><CommunityCards/><div className="section-caption media-heading"><h2>Latest league stories.</h2><a className="league-text-link" href="/news/">All News<ArrowRight size={16}/></a></div>{data.news.length ? <div className="media-news-grid">{data.news.map(story => <a className="league-panel news-preview" href={'/news/#' + story.id} key={story.id}><span className="league-eyebrow">{pretty(story.category)}</span><img src="/racing/bmw-m4-gt3-small.jpg" alt="" loading="lazy"/><h3>{story.title}</h3><p>{story.excerpt || 'Read the latest from Apex2Wide Motorsport.'}</p><span className="league-text-link">Read Story<ArrowRight size={15}/></span></a>)}</div> : <div className="league-panel"><Empty title="Stories from the grid." description="League news appears here when published. Visit YouTube for race coverage and highlights." action={<a className="league-button outline" href={communityLinks.youtube} {...external}><Play size={18}/>Watch on YouTube</a>}/></div>}</>;
}
