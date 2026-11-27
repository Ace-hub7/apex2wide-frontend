import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BarChart3, CalendarDays, Check, CircleHelp, Trash2, Vote } from 'lucide-react';
import { api, DiscordIcon } from './shared.jsx';
import { pollClock, pollTimeParts, usePollTime } from './poll-clock.js';
import { CommunityPolls, communityVotingHost } from './community-polls.jsx';
import './styles.css';
import './league.css';
import './class-voting.css';

import {PaddockShell,pageLink} from './paddock-shell.jsx';

const endpoint = '/api/class-voting';
const communityPoll = communityVotingHost && new URLSearchParams(location.search).get('kind')==='community';
const trackPoll = new URLSearchParams(location.search).get('kind')==='track';
const pollQuery = new URLSearchParams();
if (trackPoll) pollQuery.set('kind','track');
const linkedPoll = new URLSearchParams(location.search).get('poll');
if (linkedPoll) pollQuery.set('poll',linkedPoll);
const query = pollQuery.size ? '?'+pollQuery : '';
const optionName = trackPoll ? 'track' : 'class';
const blank = () => [{slot:1,letter:''},{slot:2,letter:''}];
const formatTime = (value,zone) => new Intl.DateTimeFormat('en-US',{
  timeZone:zone,weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short',
}).format(new Date(value));

function PanelTitle({icon:Icon,children}) {
  return <h2 className="vote-panel-title"><Icon size={22} aria-hidden="true"/>{children}</h2>;
}
function VotingDeadline({poll,clock}) {
  const scheduled=clock.status==='scheduled';
  const target=scheduled?poll.opens_at:poll.closes_at;
  const running=scheduled || clock.status==='open';
  return <section className="league-panel vote-deadline">
    <div><PanelTitle icon={CalendarDays}>{scheduled?'Voting opens':running?'Voting ends':'Voting ended'}</PanelTitle>
      {(running || poll.state==='open') && <time dateTime={target}>{formatTime(target,poll.zone)}</time>}</div>
    {running && <div className="vote-countdown"><strong>{scheduled?'Time until voting opens':'Time remaining'}</strong><div>{pollTimeParts(clock.remaining).map(([value,label])=>
      <span key={label}><b>{String(value).padStart(2,'0')}</b>{label}</span>)}</div></div>}
  </section>;
}
function Results({data}) {
  return <section className="league-panel vote-results">
    <header><PanelTitle icon={BarChart3}>{['closed','published'].includes(data.poll.status)?'Final results':'Live results'}</PanelTitle>
      <span>{data.participants} / 50 members · {data.selections} selections</span></header>
    <p className="vote-denominator">Percentages are based on all active selections.</p>
    <ol className="vote-ranking">{data.ranking.map(({key,letter,name,votes})=>{
      const percent = data.selections ? Math.round(100 * votes / data.selections) : 0;
      return <li key={key}><span className="vote-class">{!trackPoll && <b>{letter}</b>}<strong>{name}</strong></span>
        <progress value={percent} max={100} aria-label={name + ' share of active selections'}/>
        <span className="vote-total">{percent}% ({votes})</span></li>;
    })}</ol>
  </section>;
}
function DiscordMember({data,onChange}) {
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function signOut() {
    setBusy(true);
    try {
      await api(endpoint+'/logout',{method:'POST',body:'{}'});
      await onChange(await api(endpoint+query));
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <>
    {!data.signedIn && (data.signInAvailable ? <>
      <a className="league-button primary" href={endpoint+'/login'+query}><DiscordIcon/>Sign in with Discord</a>
      <details className="vote-sign-in-help">
        <summary>Use a passkey or QR code</summary>
        <p>On Discord’s sign-in screen, choose <strong>Sign in with Passkey</strong> if offered. You can use a saved Discord passkey on iPhone, Android, or a compatible PC. If your PC offers a nearby-device option, follow its prompt to use your phone’s passkey.</p>
        <p>If Discord shows a QR code on your PC, scan it with the signed-in Discord app on your phone and approve the login there. Then authorize Apex2Wide in your PC browser.</p>
      </details>
    </> : <p>Member sign-in is awaiting configuration.</p>)}
    {data.signedIn && <>
      <p>{data.discordUsername ? <>Signed in as <strong>{data.discordUsername}</strong></> : 'Signed in with Discord'}</p>
      <button type="button" className="league-button" disabled={busy} onClick={signOut}>Sign out</button>
    </>}
    {message && <p role="alert">{message}</p>}
  </>;
}
function VoteForm({data,onChange}) {
  const [draft,setDraft] = useState(blank);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const {poll,ballot} = data;
  const editable = poll.status==='open' && data.signedIn;
  useEffect(()=>{
    setDraft(blank().map(item=>{
      const saved=ballot.selections.find(selection=>selection.slot===item.slot);
      if (!saved || trackPoll) return saved || item;
      const legacy=['D','E'].includes(saved.key);
      return {...saved,letter:legacy?'legacy':saved.letter,savedKey:saved.key,
        carId:saved.key?.startsWith('car:')?saved.key.slice(4):''};
    }));
  },[poll.id,ballot.revision,data.signedIn]);
  function update(slot,changes) {
    setDraft(items=>items.map(item=>item.slot===slot ? {...item,...changes} : item));
  }
  async function save(slot) {
    setBusy(true);
    setMessage('');
    try {
      const input = {pollId:poll.id,revision:ballot.revision};
      if (!slot) input.selections = draft.filter(item=>trackPoll?item.key:item.letter).map(({slot,letter,key,savedKey,carId,alias})=>{
        if (trackPoll) return {slot,trackKey:key};
        if (savedKey) return {slot,savedKey};
        return letter==='G'?{slot,letter,carId:carId || undefined,alias:alias || undefined}:{slot,letter};
      });
      const next = await api(endpoint+(slot?'/remove-'+slot:'/ballot')+query,{method:'POST',body:JSON.stringify(input)});
      onChange(next);
      setMessage(slot?'Selection removed.':'Ballot saved.');
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <section className="league-panel vote-form">
    <PanelTitle icon={Vote}>Cast your vote</PanelTitle>
    <DiscordMember data={data} onChange={onChange}/>
    {poll.status==='scheduled' && <p>Voting opens {formatTime(poll.opens_at,poll.zone)}.</p>}
    <form onSubmit={event=>{event.preventDefault();save();}}>
      <fieldset disabled={!editable || busy}>
        {draft.map(({slot,letter,name,key,carId,alias,savedKey})=><div className="vote-field" key={slot}>
          <label htmlFor={'vote-class-'+slot}>Pick {trackPoll?'Track':'Class'} #{slot}{slot===2 && ' (Optional)'}</label>
          <select id={'vote-class-'+slot} value={trackPoll?key || '':letter} onChange={event=>update(slot,trackPoll?{key:event.target.value}:{letter:event.target.value,savedKey:undefined,carId:'',alias:''})}>
            <option value="">{slot===1?'Select your first '+optionName:'Select your second '+optionName+' (optional)'}</option>
            {data.options.map(option=><option value={option.key || option.letter} key={option.key || option.letter}>{trackPoll?option.name:option.letter+' — '+option.name}</option>)}
            {letter==='legacy' && <option value="legacy">{name} (saved selection)</option>}
          </select>
          {!trackPoll && letter==='G' && <div className="vote-custom">
            <p>Choose one catalog car or verified alias.</p>
            <label>iRacing car
              <select value={carId || ''} onChange={event=>update(slot,{carId:event.target.value,alias:'',savedKey:undefined})}>
                <option value="">Choose a car</option>
                {(data.cars || []).map(car=><option key={car.id} value={car.id}>{car.name} · {car.class_name}</option>)}
              </select>
            </label>
            <label>Verified alias
              <select disabled={!data.aliases?.length} value={alias || ''} onChange={event=>update(slot,{alias:event.target.value,carId:'',savedKey:undefined})}>
                <option value="">{data.aliases?.length?'Choose an alias':'No verified aliases yet'}</option>
                {(data.aliases || []).map(option=><option key={option.alias} value={option.alias}>{option.alias.slice(7)} · {option.name}</option>)}
              </select>
            </label>
            {savedKey && !carId && <p>Current choice: {name}</p>}
          </div>}
        </div>)}
      </fieldset>
      <section className="vote-current"><h3>Your current votes</h3>
        {ballot.selections.length ? <ul>{ballot.selections.map(item=><li key={item.slot}>
          <span className="vote-class">{!trackPoll && <b>{item.letter}</b>}{item.name}</span>
          <button type="button" className="league-button" disabled={!editable || busy} aria-label={'Remove '+item.name} onClick={()=>save(item.slot)}><Trash2 size={17}/></button>
        </li>)}</ul> : <p>No saved selections.</p>}
      </section>
      <button className="league-button vote-submit" disabled={!editable || busy || !draft.some(item=>trackPoll?item.key:item.letter) || (!trackPoll && draft.some(item=>item.letter==='G' && !item.carId && !item.alias && !item.savedKey))}><Check size={18}/>{ballot.selections.length?'Update Vote':'Submit Vote'}</button>
      <p role="status">{message}</p>
    </form>
  </section>;
}
function ClassVoting() {
  const [data,setData] = useState(null);
  const [error,setError] = useState('');
  const poll = data?.poll;
  const now = usePollTime(['open','scheduled'].includes(poll?.state ?? poll?.status));
  const clock = poll && pollClock(poll,now);
  const current = poll ? {...data,poll:{...poll,status:clock.status}} : data;
  useEffect(()=>{
    if (communityPoll) return;
    let active=true;
    let busy=false;
    async function refresh() {
      if (document.hidden || busy) return;
      busy=true;
      try {
        const next = await api(endpoint+query);
        if (active) {
          setData(current=>current?.poll?.id===next.poll?.id && current?.poll?.revision>next.poll?.revision ? current : next);
          setError('');
        }
      } catch (error) { if (active) setError(error.message); }
      finally { busy=false; }
    }
    refresh();
    const timer=setInterval(refresh,20000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh);};
  },[]);
  return <PaddockShell page="class-voting"><div className={'vote-page'+(communityPoll?' community-vote-page':'')}>
      <nav className="vote-poll-links" aria-label="Fun Race polls">
        <a className="league-button" href={pageLink('class-voting')} aria-current={!trackPoll && !communityPoll?'page':undefined}>Class selection</a>
        <a className="league-button" href={pageLink('class-voting')+'?kind=track'} aria-current={trackPoll?'page':undefined}>Track selection</a>
        {communityVotingHost && <a className="league-button" href={pageLink('class-voting')+'?kind=community'} aria-current={communityPoll?'page':undefined}>Community Polls</a>}
      </nav>
      {communityPoll && <CommunityPolls memberControls={(data,refresh)=><DiscordMember data={data} onChange={refresh}/>}/>}
      {error && <p role="alert">{error}</p>}
      {!communityPoll && !data && !error && <p role="status">Loading class voting…</p>}
      {data && !data.poll && <section className="league-panel vote-form">
        <PanelTitle icon={Vote}>Discord member access</PanelTitle>
        <p>No {optionName} vote is scheduled yet.</p>
        <DiscordMember data={data} onChange={setData}/>
      </section>}
      {data?.poll && <>
        <h2 className="vote-poll-name">{data.poll.title}</h2>
        <div className="vote-grid">
          <VoteForm data={current} onChange={setData}/>
          <div className="vote-right">
            <VotingDeadline poll={poll} clock={clock}/>
            <Results data={current}/>
            <section className="league-panel vote-details"><PanelTitle icon={CircleHelp}>Poll details</PanelTitle><ul>
              <li>Up to 50 members can vote.</li><li>Each member can select up to two different {trackPoll?'tracks':'classes'}.</li>
              <li>You can remove either selection while voting is open.</li><li>Results update automatically.</li>
            </ul></section>
          </div>
        </div>
        <section className="league-panel vote-discord"><DiscordIcon size={24}/><h2>Discord integration</h2><span>{data.discord ? (data.discord.channel?'#'+data.discord.channel:'Active') : 'Delivery is awaiting verification'}</span></section>
      </>}
    </div></PaddockShell>;
}
createRoot(document.getElementById('root')).render(<ClassVoting/>);
