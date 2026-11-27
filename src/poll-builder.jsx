import React, {useEffect,useRef,useState} from 'react';
import {ArrowDown, ArrowUp, CalendarClock, Image, ListChecks, Monitor, Smartphone, X} from 'lucide-react';
import {api} from './shared.jsx';
import {CatalogMultiSelect, PollHero, PollQuestionTitle, SelectedOptions, questionNames} from './poll-catalog.jsx';
import {catalogCapacity,catalogSources,defaultQuestion,pollFormats} from '../shared/community-poll-formats.mjs';
import {resolvePollInstant} from '../shared/poll-time.mjs';

const zone='America/New_York';
const dateInput=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function dateInputValue(value) {
  if (!value) return '';
  const parts=Object.fromEntries(dateInput.formatToParts(new Date(value)).map(({type,value})=>[type,value]));
  return parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute;
}

function initialQuestion(question) {
  return {optionIds:question?.optionIds ?? [],prompt:question?.prompt ?? '',
    mode:question?.all?'all':question?.limit>1?'multiple':'single',maximum:question?.limit ?? 2};
}

function memberLimit(question,count) {
  return question.mode==='all'?count:question.mode==='single'?1:Number(question.maximum);
}

function Section({number,title,children}) {
  return <section className="poll-v3-editor-section">
    <h3><span aria-hidden="true">{number}</span>{title}</h3>
    {children}
  </section>;
}

function LimitControl({kind,question,count,disabled,onChange}) {
  const invalid=question.mode==='multiple' && (!Number.isInteger(Number(question.maximum)) || Number(question.maximum)<2 || Number(question.maximum)>count);
  return <div className="poll-v3-rule">
    <label>{questionNames[kind]} limit <select value={question.mode} disabled={disabled} onChange={event=>onChange({...question,mode:event.target.value})}>
      <option value="single">Single selection</option>
      <option value="multiple">Multiple selections with a maximum</option>
      <option value="all">All available options</option>
    </select></label>
    {question.mode==='multiple' && <label>Maximum {kind==='general'?'poll':kind} selections
      <input type="number" min="2" max={Math.max(2,count)} step="1" required disabled={disabled} aria-invalid={invalid} value={question.maximum}
        onChange={event=>onChange({...question,maximum:event.target.value})}/>
    </label>}
    {invalid && <p className="poll-v3-error" role="alert">{count<2?'Add at least two options before setting a maximum.':'Set a maximum between 2 and '+count+'.'}</p>}
  </div>;
}

function editorCatalog(kind,catalog,original) {
  const records=catalog?.[catalogSources[kind]] ?? [];
  return [...records,...(original?.optionIds ?? []).flatMap((id,index)=>records.some(record=>id===record.id)?[]:[{
    id,name:original.options[index],image:original.optionDetails?.[index]?.image,
    layout:original.optionDetails?.[index]?.layout,class_name:original.optionDetails?.[index]?.className,archived:true,
  }])];
}
function previewQuestion(kind,question,options,records,original) {
  const selected=new Map(records.map(record=>[record.id,record]));
  const names=kind==='general'?options:question.optionIds.map(id=>{
    const previous=original?.optionIds.indexOf(id) ?? -1;
    if (previous>=0) return original.options[previous];
    const item=selected.get(id);
    return item?.layout?item.name+' · '+item.layout:item?.name;
  });
  if (names.length<2 || names.some(name=>!name) || new Set(names.map(name=>name.toLowerCase())).size!==names.length) {
    throw new Error('Choose at least two distinct options for '+questionNames[kind]+'.');
  }
  const limit=memberLimit(question,names.length);
  if (!Number.isInteger(limit) || limit<1 || limit>names.length || (question.mode==='multiple' && limit<2)) {
    throw new Error('Check the member voting limit for '+questionNames[kind]+'.');
  }
  const optionDetails=question.optionIds.map(id=>{
    const item=selected.get(id);
    return {image:item?.image,layout:item?.layout,className:item?.class_name};
  });
  return {kind,options:names,optionIds:question.optionIds,optionDetails,limit,all:question.mode==='all',
    prompt:question.prompt.trim() || defaultQuestion[kind],choices:[],totals:names.map(()=>0),participants:0};
}

export function PollBuilder({poll,endpoint,onSave,onCancel,renderBallot}) {
  const original=Object.fromEntries((poll?.questions ?? []).map(question=>[question.kind,question]));
  const initialFormat=poll?.questions?.map(question=>question.kind).join('-') ?? 'general';
  const locked=!!poll?.participants;
  const [title,setTitle]=useState(poll?.title ?? '');
  const [description,setDescription]=useState(poll?.description ?? '');
  const [format,setFormat]=useState(initialFormat);
  const [general,setGeneral]=useState(poll?.questions?['','']:(poll?.options ?? ['','']));
  const [state,setState]=useState(()=>Object.fromEntries(['track','class','car','general'].map(kind=>[kind,
    initialQuestion(kind==='general'?{all:poll?.multiple && !poll?.limit,limit:poll?.limit,prompt:poll?.prompt}:original[kind]),
  ])));
  const [catalog,setCatalog]=useState(null);
  const [catalogError,setCatalogError]=useState('');
  const [opening,setOpening]=useState(()=>dateInputValue(poll?.opens_at));
  const [deadline,setDeadline]=useState(()=>dateInputValue(poll?.closes_at));
  const [immediate,setImmediate]=useState(!poll?.opens_at);
  const [noDeadline,setNoDeadline]=useState(!poll?.closes_at);
  const [preview,setPreview]=useState(null);
  const [view,setView]=useState('desktop');
  const [graphicPanel,setGraphicPanel]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const heading=useRef(null);
  const usesCatalog=format!=='general';
  const kinds=pollFormats[format].questions;

  function moveGeneral(index,offset) {
    setGeneral(items=>{
      const ordered=[...items];
      [ordered[index],ordered[index+offset]]=[ordered[index+offset],ordered[index]];
      return ordered;
    });
  }

  function setQuestion(kind,question) {
    setState(items=>({...items,[kind]:question}));
  }
  useEffect(()=>{
    if (!usesCatalog || catalog) return;
    const controller=new AbortController();
    api(endpoint+'/catalog',{signal:controller.signal}).then(setCatalog)
      .catch(error=>{if (!controller.signal.aborted) setCatalogError(error.message);});
    return ()=>controller.abort();
  },[usesCatalog,catalog,endpoint]);

  useEffect(()=>{
    if (!preview) return;
    heading.current?.focus({preventScroll:true});
    heading.current?.scrollIntoView({block:'start'});
  },[Boolean(preview)]);
  useEffect(()=>()=>{if (preview?.graphic) URL.revokeObjectURL(preview.graphic);},[preview?.graphic]);

  function prepare() {
    const cleanTitle=title.trim();
    if (!cleanTitle) throw new Error('Enter a poll title.');
    function instant(value,previous,disabled,label) {
      if (disabled) return null;
      if (previous && dateInputValue(previous)===value) return new Date(previous).toISOString();
      return resolvePollInstant(value,zone,label);
    }
    const opensAt=instant(opening,poll?.opens_at,immediate,'Opening time');
    const closesAt=instant(deadline,poll?.closes_at,noDeadline,'Closing time');
    if (closesAt && (closesAt<=opensAt || Date.parse(closesAt)<=Date.now())) throw new Error('Choose a future closing time after opening.');
    const fields={title:cleanTitle,description,opensAt,closesAt};
    const questions=kinds.map(kind=>previewQuestion(kind,state[kind],general.map(option=>option.trim()),editorCatalog(kind,catalog,original[kind]),original[kind]));
    const questionValue=({optionIds,limit,all},kind)=>({optionIds,limit,all,prompt:state[kind].prompt});
    const [first,second]=questions;
    let input;
    if (!usesCatalog) input={...fields,options:first.options,multiple:first.limit>1,prompt:state.general.prompt,
      ...(state.general.mode==='multiple'?{limit:first.limit}:{})};
    else if (second) input={...fields,track:questionValue(first,first.kind),vehicle:{kind:second.kind,...questionValue(second,second.kind)}};
    else input={...fields,selection:{kind:first.kind,...questionValue(first,first.kind)}};
    const scheduled=Date.parse(opensAt)>Date.now();
    const sample={id:'poll-preview',kind:'community',title:cleanTitle,description,opens_at:opensAt,closes_at:closesAt,
      status:scheduled?'scheduled':'open',open:!scheduled,options:first.options,totals:first.totals,
      choices:first.choices,participants:0,created_at:new Date().toISOString(),questions};
    return {input:poll?{...input,id:poll.id}:input,sample};
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (!preview) {
      try {setView('desktop');setGraphicPanel('');setPreview(prepare());}
      catch (error) {setError(error.message);}
      return;
    }
    setBusy(true);
    try {await onSave(poll?'edit':'create',preview.input);}
    catch (error) {setError(error.message);}
    finally {setBusy(false);}
  }

  async function showDiscord(panel=graphicPanel) {
    setView('discord');
    setError('');
    if (busy || (preview.graphic && panel===graphicPanel)) return;
    setGraphicPanel(panel);
    setPreview({...preview,graphic:null});
    setBusy(true);
    try {
      const response=await fetch(endpoint+'/graphic-preview'+(panel?'?panel='+panel:''),{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(preview.input)});
      if (!response.ok || !response.headers.get('content-type')?.startsWith('image/png')) {
        const data=await response.json().catch(()=>null);
        throw new Error(data?.error || 'The Discord preview is temporarily unavailable.');
      }
      const graphic=URL.createObjectURL(await response.blob());
      setPreview({...preview,graphic});
    } catch (error) {setError(error.message);}
    finally {setBusy(false);}
  }

  return <form className="league-panel community-panel poll-v3-builder" onSubmit={submit}>
    {!preview && <PollHero/>}
    <h2 ref={heading} tabIndex={-1}>{preview?'Preview poll':poll?'Edit community poll':'Community Poll Builder'}</h2>
    {preview ? <div className="poll-v3-review">
      <p>Preview of your current selections. Votes and Discord delivery are disabled here.</p>
      <div className="community-actions" aria-label="Preview size">
        <button className="league-button" type="button" aria-pressed={view==='desktop'} onClick={()=>setView('desktop')}><Monitor size={17}/>Desktop</button>
        <button className="league-button" type="button" aria-pressed={view==='phone'} onClick={()=>setView('phone')}><Smartphone size={17}/>Mobile</button>
        <button className="league-button" type="button" aria-pressed={view==='discord'} onClick={()=>showDiscord()}><Image size={17}/>Discord graphic</button>
      </div>
      {view==='discord' ? <div className="poll-v3-discord-preview">
        <label>Graphic template<select value={graphicPanel} disabled={busy} onChange={event=>showDiscord(event.target.value)}>
          <option value="">Automatic</option>
          <option value="trackside">06 · Track Vote</option>
          <option value="leaderboard">07 · Class or Car Standings</option>
          <option value="deadline">08 · Closing Soon</option>
          <option value="minimal">09 · Editorial</option>
          <option value="final">10 · Final Results</option>
        </select></label>
        {busy && !preview.graphic && <p role="status">Rendering Discord graphic…</p>}
        {preview.graphic && <div><strong>Apex2Wide Motorsport</strong><p>Community Poll preview</p>
          <img src={preview.graphic} alt={'Discord preview for '+preview.sample.title}/>
          <p>The published announcement links to the individual poll.</p></div>}
      </div> : <div className={'poll-v3-preview poll-v3-preview-'+view}>
        {renderBallot(preview.sample)}
      </div>}
    </div> : <>
      <Section number="01" title="Poll details">
        <div className="poll-v3-detail-grid">
          <label>Poll title<input value={title} maxLength={100} required onChange={event=>setTitle(event.target.value)}/></label>
          <label>Poll format<select value={format} disabled={!!poll} onChange={event=>{setCatalogError('');setFormat(event.target.value);}}>
            {Object.entries(pollFormats).map(([value,data])=><option value={value} key={value}>{data.label}</option>)}
          </select></label>
          <label className="poll-v3-detail-description">Description (optional)<textarea value={description} maxLength={500}
            rows="2" onChange={event=>setDescription(event.target.value)}/></label>
        </div>
      </Section>
      <Section number="02" title="Voting options">
        {locked && <p className="community-muted">Question text, options, opening time, and voting limits are locked after the first ballot.</p>}
        {usesCatalog && !catalog && <p role={catalogError?'alert':'status'}>{catalogError || 'Loading the Race Control catalog…'}</p>}
        <div className="poll-v3-questions" data-combined={kinds.length===2}>
          {kinds.map(kind=>{
            const value=state[kind];
            const records=editorCatalog(kind,catalog,original[kind]);
            return <section key={kind} className="poll-v3-question">
              <h4><PollQuestionTitle kind={kind}/></h4>
              <label>Question text (optional)<input value={value.prompt} placeholder={defaultQuestion[kind]} maxLength={100} disabled={locked}
                onChange={event=>setQuestion(kind,{...value,prompt:event.target.value})}/></label>
              {kind==='general' ? <>
                {general.map((option,index)=><div key={index} className="poll-v3-general-option">
                  <label>Option {index+1}<input value={option} maxLength={80} required disabled={locked}
                    onChange={event=>setGeneral(items=>items.map((item,i)=>i===index?event.target.value:item))}/></label>
                  {!locked && <div className="poll-v3-reorder">
                    <button type="button" aria-label={'Move option '+(index+1)+' up'} onClick={()=>moveGeneral(index,-1)} disabled={index===0}><ArrowUp size={16}/></button>
                    <button type="button" aria-label={'Move option '+(index+1)+' down'} onClick={()=>moveGeneral(index,1)} disabled={index===general.length-1}><ArrowDown size={16}/></button>
                    <button type="button" aria-label={'Remove option '+(index+1)} disabled={general.length<=2}
                      onClick={()=>setGeneral(items=>items.filter((_,i)=>i!==index))}><X size={16}/></button>
                  </div>}
                </div>)}
                {!locked && <button className="league-button" type="button" disabled={general.length>=8}
                  onClick={()=>setGeneral(items=>[...items,''])}>Add option</button>}
              </> : <>
                <CatalogMultiSelect kind={kind} records={records} selected={value.optionIds} disabled={locked || !catalog}
                  onChange={optionIds=>setQuestion(kind,{...value,optionIds})}/>
                {catalog && records.length<2 && <p className="community-muted">Race Control can add more options to this catalog.</p>}
                <SelectedOptions kind={kind} records={records} selected={value.optionIds} disabled={locked}
                  onChange={optionIds=>setQuestion(kind,{...value,optionIds})}/>
              </>}
            </section>;
          })}
        </div>
        {usesCatalog && <p className="community-muted">Choose up to {catalogCapacity} catalog options per question. Member voting limits are set below.</p>}
      </Section>
      <Section number="03" title="Schedule and rules">
        <div className="poll-v3-schedule-grid">
          {[[opening,setOpening,'Opens at',immediate,setImmediate,'Open immediately',locked],
            [deadline,setDeadline,'Closes at',noDeadline,setNoDeadline,'No deadline',false]].map(([value,setValue,label,bypass,setBypass,toggle,disabled])=>
            <div className="poll-v3-calendar" key={label}>
              <label><span><CalendarClock size={18}/>{label}</span><input type="datetime-local" value={value} disabled={disabled || bypass}
                required={!bypass} onChange={event=>setValue(event.target.value)}/></label>
              <label className="poll-v3-toggle"><input type="checkbox" checked={bypass} disabled={disabled}
                onChange={event=>setBypass(event.target.checked)}/>{toggle}</label>
            </div>)}
        </div>
        <p className="community-muted">America/New_York · Times display as EST or EDT according to the selected date.</p>
        <div className="poll-v3-questions" data-combined={kinds.length===2}>
          {kinds.map(kind=><LimitControl key={kind} kind={kind} question={state[kind]} disabled={locked}
            count={kind==='general'?general.length:state[kind].optionIds.length} onChange={value=>setQuestion(kind,value)}/>)}
        </div>
      </Section>
      <Section number="04" title="Review and publish">
        <p className="community-muted">Review the member ballot and Discord graphic before confirming publication.</p>
      </Section>
    </>}
    {error && <p className="poll-v3-error" role="alert">{error}</p>}
    <div className="community-actions poll-v3-editor-actions">
      {preview && <button className="league-button" type="button" disabled={busy} onClick={()=>setPreview(null)}>Back to editing</button>}
      <button className="league-button primary" disabled={busy || (usesCatalog && !catalog)}>
        <ListChecks size={19} aria-hidden="true"/>{preview?(poll?'Save changes':'Publish poll'):'Preview poll'}
      </button>
      <button className="league-button" type="button" disabled={busy} onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}
