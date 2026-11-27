import React, {useEffect,useId,useMemo,useRef,useState} from 'react';
import {ArrowDown, ArrowUp, CarFront, ChevronDown, Flag, Layers3, Route, Search, X} from 'lucide-react';
import {catalogCapacity} from '../shared/community-poll-formats.mjs';

export const questionNames={general:'Poll options',track:'Track Vote',class:'Class Vote',car:'Car Vote'};
const nouns={track:'tracks',class:'racing classes',car:'cars'};
const singular={track:'track',class:'racing class',car:'car'};
const countLabel=(count,kind)=>count+' '+(count===1?singular[kind]:nouns[kind]);
const searchText=value=>value.normalize('NFKD').replace(/\p{Mark}/gu,'').toLocaleLowerCase();
const nameOrder=(a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base'}) ||
  (a.layout || '').localeCompare(b.layout || '') ||
  (a.display_order ?? Infinity)-(b.display_order ?? Infinity) || a.id.localeCompare(b.id);

export function PollHero({compact=false}) {
  return <picture className="poll-v3-hero">
    {!compact && <source media="(max-width: 767px)" srcSet="/poll-builder/community-hero-compact.png"/>}
    <img src={compact?'/poll-builder/community-hero-compact.png':'/poll-builder/community-hero-wide.png'}
      alt="Community Poll — Shape the Next Race" width={compact?760:1401} height={compact?111:131}/>
  </picture>;
}

export function PollOptionArt({kind,image}) {
  const [failed,setFailed]=useState(null);
  const Placeholder=kind==='track'?Route:CarFront;
  return <span className="poll-v3-art" data-kind={kind} aria-hidden="true">
    {image && failed!==image
      ? <img src={image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(image)}/>
      : <Placeholder size={24}/>}
  </span>;
}

export function PollQuestionTitle({kind,children}) {
  const Icon=kind==='track'?Route:kind==='general'?Flag:CarFront;
  return <span className="poll-v3-ribbon"><Icon size={26} aria-hidden="true"/><span>{children ?? questionNames[kind]}</span></span>;
}

export function CatalogMultiSelect({kind,records,selected,onChange,disabled}) {
  const id=useId();
  const trigger=useRef(null);
  const searchField=useRef(null);
  const wrapper=useRef(null);
  const [open,setOpen]=useState(false);
  const [search,setSearch]=useState('');
  const [classFilter,setClassFilter]=useState('');
  const [manufacturer,setManufacturer]=useState('');
  const [shown,setShown]=useState({});
  const noun=nouns[kind];
  const selectedSet=useMemo(()=>new Set(selected),[selected]);
  const classes=useMemo(()=>[...new Map(records.filter(r=>r.class_id).map(r=>[r.class_id,r.class_name]))].sort((a,b)=>a[1].localeCompare(b[1])),[records]);
  const brands=useMemo(()=>[...new Set(records.map(r=>r.manufacturer).filter(Boolean))].sort((a,b)=>a.localeCompare(b)),[records]);
  const filtered=useMemo(()=>{
    const terms=searchText(search).trim().split(/\s+/).filter(Boolean);
    return records.filter(option=>{
      const fields=searchText([option.name,option.layout,option.alternate_name,option.country,option.class_name,option.manufacturer].filter(Boolean).join(' '));
      return (!classFilter || classFilter===option.class_id) && (!manufacturer || manufacturer===option.manufacturer) &&
        terms.every(term=>fields.includes(term));
    }).sort(nameOrder);
  },[records,search,classFilter,manufacturer]);
  const groups=useMemo(()=>{
    const groups=new Map();
    for (const record of filtered) {
      const name=kind==='track'?(record.priority_group==='popular'?'Popular GT3 & Prototype Tracks':'All Other Road Tracks')
        : kind==='car'?(record.class_name || 'Other classes'):'Racing classes';
      if (!groups.has(name)) groups.set(name,[]);
      groups.get(name).push(record);
    }
    return [...groups].sort(([a],[b])=>kind==='track'?Number(b.startsWith('Popular'))-Number(a.startsWith('Popular')):a.localeCompare(b));
  },[filtered,kind]);
  const merged=[...new Set([...selected,...filtered.filter(record=>!record.archived).map(record=>record.id)])];
  const addable=merged.length>selected.length && merged.length<=catalogCapacity;
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function changeFilter(setter,value) {
    setter(value);
    setShown({});
  }
  useEffect(()=>{
    if (!open) return;
    searchField.current?.focus();
    function outside(event) {
      if (!wrapper.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown',outside);
    return ()=>document.removeEventListener('pointerdown',outside);
  },[open]);
  function rows(options) {
    return <div className="poll-v3-list">{options.map(option=>{
      const checked=selectedSet.has(option.id);
      return <label key={option.id} className="poll-v3-option poll-v3-catalog-option" data-kind={kind} data-selected={checked}>
        <input type="checkbox" checked={checked} disabled={(!checked && (option.archived || selected.length>=catalogCapacity))}
          onChange={event=>onChange(event.target.checked?[...selected,option.id]:selected.filter(id=>id!==option.id))}/>
        <PollOptionArt kind={kind} image={option.image}/>
        <span className="poll-v3-option-copy"><strong>{option.name}</strong>
          {(option.layout || option.class_name || option.archived) && <small>{option.layout || option.class_name || 'Saved option'}</small>}
        </span>
      </label>;
    })}</div>;
  }
  return <div className="poll-v3-select" ref={wrapper} onKeyDown={event=>{
    if (open && event.key==='Escape') {event.stopPropagation();event.preventDefault();close();}
  }}>
    <button ref={trigger} className="poll-v3-select-trigger" type="button" disabled={disabled} aria-expanded={open}
      aria-controls={id} onClick={()=>open?close():setOpen(true)}>
      <Layers3 size={20} aria-hidden="true"/><span>{selected.length?countLabel(selected.length,kind)+' selected':'Select '+noun+' from database…'}</span><ChevronDown size={19} aria-hidden="true"/>
    </button>
    {open && !disabled && <div className="poll-v3-dropdown" id={id} aria-label={'Select '+noun}>
      <label className="poll-v3-search"><span><Search size={16} aria-hidden="true"/>Search {noun}</span>
        <input ref={searchField} type="search" value={search} onChange={event=>changeFilter(setSearch,event.target.value)}/>
      </label>
      {kind==='car' && <div className="poll-v3-filter-grid">
        <label>Racing class<select aria-label="Filter cars by racing class" value={classFilter}
          onChange={event=>changeFilter(setClassFilter,event.target.value)}>
          <option value="">All racing classes</option>{classes.map(([value,label])=><option key={value} value={value}>{label}</option>)}
        </select></label>
        {brands.length>0 && <label>Manufacturer<select aria-label="Filter cars by manufacturer" value={manufacturer}
          onChange={event=>changeFilter(setManufacturer,event.target.value)}>
          <option value="">All manufacturers</option>{brands.map(brand=><option key={brand}>{brand}</option>)}
        </select></label>}
      </div>}
      <div className="poll-v3-dropdown-tools">
        <strong aria-live="polite">{selected.length} selected</strong>
        <button className="league-button" type="button" disabled={!addable} onClick={()=>onChange(merged)}>Select all filtered</button>
        <button className="league-button" type="button" disabled={!selected.length} onClick={()=>onChange([])}>Clear selection</button>
      </div>
      {merged.length>catalogCapacity && <p className="community-muted">Filter the list to stay within the {catalogCapacity}-option limit.</p>}
      <div className="poll-v3-dropdown-results">
        {!filtered.length && <p>No matching {noun}.</p>}
        {groups.map(([label,options],index)=>{
          const visible=Object.hasOwn(shown,label)?shown[label]:12;
          const groupOptions=options.slice(0,visible);
          const remaining=options.length-visible;
          const listing=<>{rows(groupOptions)}
            {remaining>0 && <button type="button" className="league-button"
              aria-label={'Show more options in '+label} onClick={()=>setShown(current=>({...current,[label]:visible+12}))}>
              Show {Math.min(12,remaining)} more
            </button>}</>;
          if (kind!=='car') return <section key={label}><h4>{label}</h4>{listing}</section>;
          const additions=options.filter(car=>!car.archived && !selectedSet.has(car.id));
          const exceedsLimit=selected.length+additions.length>catalogCapacity;
          return <details key={label} open={index===0 || !!classFilter || !!search.trim()?true:undefined}>
            <summary>{label} <span>{countLabel(options.length,'car')}</span></summary>
            <button className="league-button" type="button" disabled={!additions.length || exceedsLimit}
              onClick={()=>onChange([...selected,...additions.map(car=>car.id)])}>
              Add matching cars in {label}
            </button>
            {exceedsLimit && <p className="community-muted">Adding this group would exceed {catalogCapacity} cars. Narrow the search or select individual cars.</p>}
            {listing}
          </details>;
        })}
      </div>
      <button className="league-button primary poll-v3-select-done" type="button" onClick={close}>Done</button>
    </div>}
  </div>;
}

export function SelectedOptions({kind,records,selected,onChange,disabled}) {
  if (!selected.length) return null;
  const items=new Map(records.map(item=>[item.id,item]));
  function move(index,offset) {
    const ordered=[...selected];
    [ordered[index],ordered[index+offset]]=[ordered[index+offset],ordered[index]];
    onChange(ordered);
  }
  return <details className="poll-v3-selected" open={selected.length<=5?true:undefined}>
    <summary>{countLabel(selected.length,kind)} added to poll</summary>
    <ol>{selected.map((id,index)=>{
      const option=items.get(id);
      const name=option?.name || 'Saved option';
      return <li key={id} className="poll-v3-option" data-kind={kind} data-selected="true">
        <PollOptionArt kind={kind} image={option?.image}/>
        <span className="poll-v3-option-copy"><strong>{name}</strong><small>{option?.layout || option?.class_name}</small></span>
        {!disabled && <span className="poll-v3-reorder">
          <button type="button" aria-label={'Move '+name+' up'} onClick={()=>move(index,-1)} disabled={index===0}><ArrowUp size={16}/></button>
          <button type="button" aria-label={'Move '+name+' down'} onClick={()=>move(index,1)} disabled={index===selected.length-1}><ArrowDown size={16}/></button>
          <button type="button" aria-label={'Remove '+name} onClick={()=>onChange(selected.filter(value=>value!==id))}><X size={16}/></button>
        </span>}
      </li>;
    })}</ol>
  </details>;
}
