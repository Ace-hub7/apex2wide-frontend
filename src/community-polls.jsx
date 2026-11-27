import React, {useEffect,useRef,useState} from 'react';
import { ArrowRight, ArrowUpRight, CalendarClock, Check, Flag, Plus, Timer, Vote } from 'lucide-react';
import {api,dateTime} from './shared.jsx';
import {pollClock,pollTimeParts,usePollTime} from './poll-clock.js';
import {PollBuilder} from './poll-builder.jsx';
import {PollOptionArt,PollQuestionTitle,questionNames} from './poll-catalog.jsx';
import {ballotRows} from '../shared/community-ballot-rows.mjs';
import ballotArtwork from './ap2w-ballot-header.png';
import './poll-builder.css';
import './community-polls.css';

import {isCommunityVotingHost} from './community-voting-origin.mjs';

export const communityVotingHost = isCommunityVotingHost(location.origin);
export const communityEndpoint = '/api/class-voting/community';
export const communityPage = '/class-voting/?kind=community';
const filters = ['All Polls','Official Polls','Community Polls','My Polls'];
const linkedPollId = /^#poll-([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(location.hash)?.[1];
const eastern = {timeZone:'America/New_York'};
const dateFormat = new Intl.DateTimeFormat('en-US',{...eastern,month:'short',day:'numeric',year:'numeric'});
const timeFormat = new Intl.DateTimeFormat('en-US',{...eastern,hour:'numeric',minute:'2-digit',timeZoneName:'short'});
const officialLink = poll => '/class-voting/'+(poll.kind==='track'?'?kind=track':'');

const optionResults = poll => poll.ranking || (poll.options || []).map((name,index)=>({name,votes:poll.totals[index]}));
function pollLeaders(ranking) {
  const top=Math.max(0,...ranking.map(option=>option.votes));
  return top ? ranking.filter(option=>option.votes===top).map(option=>option.name) : [];
}
function displayClock(poll,now) {
  if (poll.kind!=='community') return pollClock(poll,now);
  const start=Date.parse(poll.opens_at);
  const end=Date.parse(poll.closes_at);
  if (poll.status==='closed' || (!poll.open && poll.status!=='scheduled') || end<=now) return {status:'closed',remaining:0};
  if (start>now) return {status:'scheduled',remaining:Math.ceil((start-now)/1000)};
  return {status:'open',remaining:Number.isFinite(end)?Math.ceil((end-now)/1000):0};
}

export function PollSummary({poll}) {
  const leaders=poll.questions?[]:pollLeaders(optionResults(poll));
  return <>
    <p>{poll.kind==='community'?'Community':'Official'} · {poll.participants ?? 0} {(poll.participants ?? 0)===1?'participant':'participants'}</p>
    <p>{poll.closes_at?'Closes '+dateTime(poll.closes_at):'No closing time set'}</p>
    {!!leaders.length && <p>{leaders.length===1?'Leading':'Tied for lead'} · {leaders.join(', ')}</p>}
  </>;
}

function PollDate({label,value}) {
  return <div className="community-datum">
    <dt><CalendarClock size={15} aria-hidden="true"/>{label}</dt>
    <dd>{value ? <time dateTime={value}><strong>{dateFormat.format(new Date(value))}</strong><span>{timeFormat.format(new Date(value))}</span></time> : 'No deadline'}</dd>
  </div>;
}

function PollCardHeader({poll,clock}) {
  const ranking=optionResults(poll);
  const leaders=poll.questions?[]:pollLeaders(ranking);
  const selections=poll.questions
    ? poll.questions.reduce((total,question)=>total+question.totals.reduce((sum,count)=>sum+count,0),0)
    : poll.selections ?? ranking.reduce((total,option)=>total+option.votes,0);
  const state=clock.status==='published'?'closed':clock.status;
  const opens=poll.opens_at || (poll.kind==='community'?poll.created_at:null);
  const countdown=pollTimeParts(clock.remaining).slice(0,3);
  return <>
    <div className="community-card-title-wrap">
      <header className="community-card-header">
        {poll.kind==='community' && <div className="community-ballot-art" role="img" aria-label="AP2W Motorsport" style={{backgroundImage:'url('+ballotArtwork+')'}}/>}
        <div>
          <p className="community-poll-type" data-kind={poll.kind}>
            {poll.kind==='community'?<Vote size={15} aria-hidden="true"/>:<Flag size={15} aria-hidden="true"/>}
            {poll.kind==='community'?'Community Ballot':'Official poll'}
          </p>
          <h3>{poll.title}</h3>
          {poll.creator_name && <p className="community-muted">By {poll.creator_name}</p>}
        </div>
        <span className="community-status" data-state={state}>{state}</span>
      </header>
      {poll.description && <p className="community-description">{poll.description}</p>}
    </div>
    <div className="community-card-facts">
      <dl className="community-meta" aria-label="Poll schedule, Eastern time">
        {opens && <PollDate label="Opens" value={opens}/>}
        <PollDate label="Closes" value={poll.closes_at}/>
        {clock.remaining>0 && <div className="community-datum community-countdown">
          <dt><Timer size={15} aria-hidden="true"/>{state==='scheduled'?'Opens in':'Time remaining'}</dt>
          <dd>{clock.remaining<60 ? 'Under a minute' : countdown.map(([value,label])=>value>0?value+label.charAt(0).toLowerCase():'').filter(Boolean).join(' ')}</dd>
        </div>}
      </dl>
      <dl className="community-stats">
        <div><dt>{poll.participants===1?'Participant':'Participants'}</dt><dd>{poll.participants ?? 0}</dd></div>
        <div><dt>Selections</dt><dd>{selections}</dd></div>
        {leaders.length>0 && <div className="community-leaders">
          <dt>{leaders.length===1?'Leading option':'Tied leaders'}</dt>
          <dd><ul>{leaders.map(name=><li key={name}>{name}</li>)}</ul></dd>
        </div>}
      </dl>
    </div>
  </>;
}

function OptionResult({name,votes,participants,selected,control}) {
  const percent=participants?Math.round(votes/participants*100):0;
  return <>
    {control}
    <span className="community-option-main">
      <span className="community-option-name">{name}</span>
      <progress className="community-result-bar" max="100" value={percent} aria-label={name+' share of participants'}/>
    </span>
    <span className="community-option-result">
      <strong>{percent}%</strong><span>{votes} {votes===1?'vote':'votes'}</span>
      {selected && <Check size={13} aria-hidden="true"/>}
    </span>
  </>;
}

const pollQuestions = poll => poll.questions || [
  {kind:'general',options:poll.options,totals:poll.totals,choices:poll.choices,participants:poll.participants,
    prompt:poll.prompt,all:poll.multiple && !poll.limit,limit:poll.limit ?? (poll.multiple?poll.options.length:1)},
];
const ballotKey = poll => poll.id+':'+pollQuestions(poll).map(q=>q.choices.join(',')).join('/');

function QuestionBallot({question,number,choices,onChange,open,combined,editable}) {
  const [search,setSearch]=useState('');
  const rows=ballotRows(question);
  const query=search.trim().toLocaleLowerCase();
  const visible=rows.filter(({name,layout,className})=>[name,layout,className].some(label=>label?.toLocaleLowerCase().includes(query)));
  const multiple=question.limit>1;
  const totalSelections=question.totals.reduce((sum,count)=>sum+count,0);
  const limit=question.all?'Choose any options':multiple?'Choose up to '+question.limit:'Choose one option';
  const withArt=question.kind!=='general';
  return <section className="poll-v3-question poll-v3-ballot-question" data-kind={question.kind}>
    <fieldset>
      <legend><span className="community-grid-heading"><span className="community-grid-number" aria-hidden="true">{String(number).padStart(2,'0')}</span><PollQuestionTitle kind={question.kind}/></span></legend>
      <div className="poll-v3-question-intro">
        {question.prompt && <p>{question.prompt}</p>}
        {open && <span>{multiple?'Multi-select':'Single selection'}</span>}
      </div>
      {rows.length>12 && <label className="community-ballot-search">
        Search {questionNames[question.kind].toLowerCase()} options
        <input type="search" value={search} onChange={event=>setSearch(event.target.value)}/>
      </label>}
      <div className="poll-v3-list" data-large={rows.length>12}>
        {visible.map(({name,key,value,image,layout,className})=>{
          const selected=choices.includes(value);
          const detail=layout && !name.toLocaleLowerCase().includes(layout.toLocaleLowerCase()) ? layout : className;
          return <label className="poll-v3-option poll-v3-member-option" data-kind={question.kind} data-selected={selected} key={key}>
            {open && <input aria-label={name} type={multiple?'checkbox':'radio'} name={'choice-'+question.kind}
              disabled={!editable || (multiple && !selected && choices.length>=question.limit)} checked={selected}
              onChange={event=>onChange(multiple?(event.target.checked?[...choices,value]:choices.filter(choice=>choice!==value)):[value])}/>}
            {withArt && <PollOptionArt kind={question.kind} image={image}/>}
            <span className="poll-v3-option-copy"><strong>{name}</strong>{detail && <small>{detail}</small>}</span>
            {!open && selected && <Check size={18} aria-label="Your selection"/>}
          </label>;
        })}
        {!visible.length && <p role="status">No matching options.</p>}
      </div>
    </fieldset>
    <div className="poll-v3-question-footer">
      <p>{question.participants} {question.participants===1?'participant':'participants'} · {totalSelections} {totalSelections===1?'selection':'selections'}</p>
      {open && <p><span>{limit}</span><strong aria-live="polite">{choices.length}{!question.all?' of '+question.limit:''} selected</strong></p>}
      {combined && open && editable && choices.length>0 && <button type="button" className="poll-v3-clear"
        onClick={()=>onChange([])}>Clear {questionNames[question.kind].toLowerCase()} selection</button>}
    </div>
  </section>;
}

function BallotStandings({questions,closed}) {
  return <section className="community-standings">
    <h4>{closed?'Final standings':'Live standings'}</h4>
    <p className="community-muted">Percentages show the share of voters in each question.</p>
    <div className="poll-v3-questions" data-combined={questions.length===2}>
      {questions.map(question=>{
        const rows=ballotRows(question).sort((a,b)=>b.votes-a.votes);
        return <section key={question.kind} data-kind={question.kind}>
          <h5>{questionNames[question.kind]}</h5>
          <ul data-large={rows.length>12}>
            {rows.map(({key,name,votes})=><li className="community-choice" key={key}>
              <OptionResult name={name} votes={votes} participants={question.participants}/>
            </li>)}
          </ul>
        </section>;
      })}
    </div>
  </section>;
}

function SubmitFlag() {
  return <svg width="28" height="26" viewBox="0 0 28 26" fill="none" aria-hidden="true">
    <path d="M3 24 8 3m0 0h18l-4 15H4.5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/>
    <path d="M8 3h6l-1 5H7l-1 5h6l-1 5h6l1-5h6l1-5h-6l1-5h-6l-1 5h6l-1 5h-6l1-5H7z" fill="currentColor"/>
  </svg>;
}

function CommunityBallot({poll,clock,signedIn,onSave,onEdit,preview=false}) {
  const questions=pollQuestions(poll);
  const combined=questions.length===2;
  const [ballot,setBallot]=useState(()=>Object.fromEntries(questions.map(q=>[q.kind,q.choices])));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [confirmClose,setConfirmClose]=useState(false);
  async function submit(action,input) {
    if (busy || preview) return;
    setBusy(true);setError('');
    try {await onSave(action,{id:poll.id,...input});setConfirmClose(false);}
    catch (error) {setError(error.message);}
    finally {setBusy(false);}
  }
  const open=clock.status==='open';
  const closed=clock.status==='closed';
  const saved=questions.some(question=>question.choices.length);
  const anyAnswer=questions.some(question=>ballot[question.kind].length);
  const unchanged=questions.every(question=>{
    const choices=ballot[question.kind];
    return choices.length===question.choices.length && choices.every(choice=>question.choices.includes(choice));
  });
  function submitBallot(event) {
    event.preventDefault();
    if (!open || !signedIn || !anyAnswer || unchanged || busy) return;
    submit('ballot',combined?{trackChoices:ballot.track,vehicleChoices:ballot[questions[1].kind]}:{choices:ballot[questions[0].kind]});
  }
  const BallotForm=preview?'div':'form';
  return <article className="league-panel community-panel community-card poll-v3-ballot" id={preview?undefined:'poll-'+poll.id}>
    <PollCardHeader poll={poll} clock={clock}/>
    <BallotForm onSubmit={preview?undefined:submitBallot}>
      <div className="poll-v3-questions" data-combined={combined}>
        {questions.map((question,index)=><QuestionBallot key={question.kind} question={question} number={index+1} choices={ballot[question.kind]}
          combined={combined} open={open} editable={(signedIn || preview) && open && !busy}
          onChange={choices=>setBallot(current=>({...current,[question.kind]:choices}))}/>)}
      </div>
      {open && <div className="poll-v3-ballot-action">
        <p className="community-muted">{preview?'Preview only. No ballot will be saved.':!signedIn?'Sign in with Discord to vote.':saved
          ? <span className="community-ballot-saved" role="status"><Check size={15} aria-hidden="true"/>Your ballot is saved.</span>
          : combined?'Answer either question or both, then submit.':'Submit to save your selection.'}</p>
        <button className="poll-v3-submit" type={preview?'button':'submit'}
          disabled={preview || !signedIn || busy || !anyAnswer || unchanged}>
          <SubmitFlag/><span>{busy?'Saving votes…':saved?'Update votes':'Submit votes'}</span><ArrowRight size={23} aria-hidden="true"/>
        </button>
      </div>}
    </BallotForm>
    <BallotStandings questions={questions} closed={closed}/>
    {!preview && closed && <a className="league-button" href={communityEndpoint+'/results-graphic?poll='+encodeURIComponent(poll.id)}>View final results graphic</a>}
    {!preview && poll.own && !closed && <div className="community-actions community-owner-actions">
      <button className="league-button" disabled={busy} onClick={()=>onEdit(poll)}>Edit poll</button>
      <button className="league-button" disabled={busy} onClick={()=>confirmClose?submit('close',{}):setConfirmClose(true)}>
        {confirmClose?'Confirm close':'Close poll'}
      </button>
      {confirmClose && <button className="league-button" disabled={busy} onClick={()=>setConfirmClose(false)}>Cancel</button>}
    </div>}
    {error && <p className="poll-v3-error" role="alert">{error}</p>}
  </article>;
}

export function CommunityPolls({memberControls}) {
  const [filter,setFilter]=useState(filters[0]);
  const [data,setData]=useState(null);
  const [official,setOfficial]=useState([]);
  const [editor,setEditor]=useState(null);
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [allCommunity,setAllCommunity]=useState(null);
  const editorRef=useRef(null);
  const scrolledToPoll=useRef(false);
  const listUrl=communityEndpoint+(filter==='My Polls'?'?mine=1':'');
  const now=usePollTime(official.some(poll=>poll.state==='open') ||
    allCommunity?.some(poll=>poll.status==='scheduled' || (poll.open && poll.closes_at)));
  async function load(signal) {
    const current=await api(listUrl,{signal});
    const all=listUrl===communityEndpoint?current:await api(communityEndpoint,{signal});
    if (listUrl===communityEndpoint && linkedPollId && !current.polls.some(poll=>poll.id===linkedPollId)) {
      const linked=await api(communityEndpoint+'?poll='+linkedPollId,{signal});
      current.polls=[...linked.polls,...current.polls];
    }
    if (!signal?.aborted) {
      setData(current);
      setAllCommunity(all.polls);
    }
  }
  useEffect(()=>{
    const controller=new AbortController();
    setError('');
    load(controller.signal).catch(error=>{if (!controller.signal.aborted) setError(error.message);});
    return ()=>controller.abort();
  },[listUrl]);
  useEffect(()=>{
    const controller=new AbortController();
    api('/api/class-voting/overview',{signal:controller.signal}).then(result=>setOfficial(result.polls))
      .catch(error=>{if (!controller.signal.aborted) setError(error.message);});
    return ()=>controller.abort();
  },[]);
  useEffect(()=>{
    if (data?.signedIn && new URLSearchParams(location.search).has('create')) setEditor(current=>current ?? {poll:null});
  },[data?.signedIn]);
  useEffect(()=>{
    if (!editor) return;
    editorRef.current?.focus({preventScroll:true});
    editorRef.current?.scrollIntoView({block:'start'});
  },[editor]);
  useEffect(()=>{
    if (!data || scrolledToPoll.current || !location.hash.startsWith('#poll-')) return;
    const target=document.getElementById(location.hash.slice(1));
    if (!target) return;
    scrolledToPoll.current=true;
    target.scrollIntoView({block:'start'});
  },[data]);
  async function save(action,input) {
    await api(communityEndpoint+'/'+action,{method:'POST',body:JSON.stringify(input)});
    await load();
    if (action==='create' || action==='edit') setEditor(null);
    setStatus(({create:'Poll published.',edit:'Poll updated.',close:'Poll closed.',ballot:'Vote saved.'})[action]);
  }
  const showOfficial=filter==='All Polls' || filter==='Official Polls';
  const community=filter==='Official Polls'?[]:(data?.polls || []).filter(poll=>filter!=='My Polls' || poll.own);
  const activeCount=allCommunity===null?null:[...official,...allCommunity].filter(poll=>displayClock(poll,now).status==='open').length;
  return <section className="community-polls" aria-label="Community Polls">
    <header className="league-panel community-panel community-dashboard-header">
      <div className="community-dashboard-title">
        <div><h1>Community Voting</h1><p>Help decide what’s next on the track.</p></div>
        {activeCount!==null && <span className="community-status" data-state={activeCount?'open':'closed'}>{activeCount} active {activeCount===1?'poll':'polls'}</span>}
      </div>
      <div className="community-toolbar">
        <label>Filter polls<select value={filter} onChange={e=>setFilter(e.target.value)}>
        {filters.map(option=><option key={option}>{option}</option>)}
        </select></label>
        {data?.signedIn && <button className="league-button primary" onClick={()=>{setStatus('');setEditor({poll:null});}}><Plus size={16} aria-hidden="true"/>Create Poll</button>}
      </div>
      {data && <div className="community-member">{memberControls(data,()=>load())}</div>}
    </header>
    {status && <p className="community-feedback" role="status">{status}</p>}
    {error && <p className="community-feedback" role="alert">{error}</p>}
    {editor && data?.signedIn && <div className="community-editor-target" ref={editorRef} tabIndex={-1}><PollBuilder key={editor.poll?.id || 'new'} poll={editor.poll} endpoint={communityEndpoint} onCancel={()=>setEditor(null)} onSave={save}
      renderBallot={poll=><CommunityBallot poll={poll} preview clock={displayClock(poll,Date.now())}/>}/></div>}
    {showOfficial && official.map(poll=><article className="league-panel community-panel community-card" key={poll.id}>
      <PollCardHeader poll={poll} clock={displayClock(poll,now)}/>
      {!!poll.ranking?.length && <div className="community-official-results">
        <p className="community-muted">Percentages show the share of participants who selected each option.</p>
        {poll.ranking.map(option=><div className="community-choice community-choice-readonly" key={option.key || option.name}>
          <OptionResult name={option.name} votes={option.votes} participants={poll.participants}/>
        </div>)}
      </div>}
      <a className="league-button" href={officialLink(poll)}>View official {poll.kind} vote <ArrowUpRight size={15} aria-hidden="true"/></a>
    </article>)}
    {community.map(poll=><CommunityBallot key={ballotKey(poll)} poll={poll} clock={displayClock(poll,now)} signedIn={data.signedIn}
      onSave={save} onEdit={poll=>{setStatus('');setEditor({poll});}}/>)}
    {!data && !error && <p role="status">Loading polls…</p>}
    {data && !community.length && (!showOfficial || !official.length) && <div className="league-panel community-panel community-empty"><Vote size={22} aria-hidden="true"/><p>No polls to show.</p></div>}
  </section>;
}
