import './auth-redirect.js';
import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, CarFront, ChevronDown, Flag, House, Menu, Play, ShieldLock, SquarePlay, Trophy, UsersRound, X } from 'lucide-react';
import { communityLinks, primaryLinks } from './site-links.js';

export const assetImages = { gt3: '/badges/gt3.png', porsche_cup: '/badges/porsche_cup.png', prototype: '/badges/prototype.png' };
export const pretty = value => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
export const dateTime = value => value ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(new Date(value)) : 'Date to be announced';
export const shortDate = value => value ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(new Date(value)) : '—';
export function Brand({ compact = false, archive = false }) {
  return <a href="/" className={`a2w-brand ${compact ? 'compact' : ''} ${archive ? 'archive-brand' : ''}`} aria-label="Apex2Wide Motorsport home">{archive&&<span className="brand-racing-slashes" aria-hidden="true"/>}<span className="brand-wordmark"><svg className="brand-roofline" viewBox="0 0 300 44" aria-hidden="true"><path d="M4 38C24 20 46 19 68 23C89 25 94 6 128 5C162 1 188 5 214 23C240 16 264 19 292 37"/><path d="M112 11C139 5 168 8 194 21L104 20Z"/><path className="roof-violet" d="M4 38C24 20 46 19 68 23M214 23C240 16 264 19 292 37"/></svg><span className="brand-letters">ΛPΞX</span><span className="brand-two">2</span><span className="brand-letters">WIDΞ</span><small className="brand-motorsport">MOTORSPORT</small><span className="brand-road-cars">ROAD CARS</span></span></a>;
}
export function Circuit({ className = '' }) {
  return <svg className={`circuit ${className}`} viewBox="0 0 700 360" fill="none" aria-hidden="true"><defs><pattern id="circuit-grid" width="35" height="35" patternUnits="userSpaceOnUse"><path d="M 35 0 L 0 0 0 35" stroke="currentColor" strokeOpacity=".09"/></pattern></defs><rect width="700" height="360" fill="url(#circuit-grid)"/><path d="m135 250 65-112q8-14 25-14h56q18 0 25 15l24 48q7 15 25 15h42q16 0 23-15l45-96q8-18 28-12l61 19q20 6 12 25l-34 77q-7 16 6 29l27 28q18 18-6 28l-103 42q-17 7-31-6l-43-40q-10-9-21-3l-100 51q-15 8-29-3l-53-41q-11-9-5-21Z" stroke="var(--circuit-bed, #2c2d47)" strokeWidth="27" strokeLinejoin="round"/><path d="m135 250 65-112q8-14 25-14h56q18 0 25 15l24 48q7 15 25 15h42q16 0 23-15l45-96q8-18 28-12l61 19q20 6 12 25l-34 77q-7 16 6 29l27 28q18 18-6 28l-103 42q-17 7-31-6l-43-40q-10-9-21-3l-100 51q-15 8-29-3l-53-41q-11-9-5-21Z" stroke="var(--blue)" strokeWidth="2" strokeLinejoin="round"/><path d="m200 138 25-1" stroke="white" strokeWidth="8" strokeDasharray="4 3"/><circle cx="407" cy="195" r="7" fill="var(--cyan)"/><circle cx="407" cy="195" r="16" stroke="var(--blue-text)" strokeOpacity=".4"/><path d="m420 183 42-30h74" stroke="var(--quiet)" strokeWidth="1"/><text x="470" y="145" fill="var(--silver)" fontSize="10" letterSpacing="2">FIND YOUR APEX</text><text x="115" y="75" fill="var(--quiet)" fontSize="10" letterSpacing="2">A2W / RACE CONTROL</text><path d="M100 95v-25h25M600 270v25h-25" stroke="var(--accent-border)"/></svg>;
}
export function Pill({ children, tone = '' }) { return <span className={`pill ${tone}`}>{children}</span>; }
export function Empty({ title, description, action }) { return <div className="empty"><div className="empty-icon"><Flag size={24}/></div><h3>{title}</h3><p>{description}</p>{action}</div>; }
export function discordChannelLabel(name, fallback = 'Channel name not set') {
  const channel = name?.trim().replace(/^#+\s*/, '');
  return channel || fallback;
}
export function DiscordIcon({ size = 20, ...props }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}><path d="M19.7 4.6a18 18 0 0 0-4.4-1.4l-.5 1a16 16 0 0 0-5.6 0l-.5-1a18 18 0 0 0-4.4 1.4C1.5 8.8.8 13 1.2 17.2a18 18 0 0 0 5.4 2.7l1.1-1.8-1.8-.9.4-.3a13 13 0 0 0 11.4 0l.4.3-1.8.9 1.1 1.8a18 18 0 0 0 5.4-2.7c.5-4.9-.9-9-3.1-12.6ZM8.4 14.6c-1 0-1.8-1-1.8-2.1s.8-2.1 1.8-2.1 1.9 1 1.8 2.1c0 1.2-.8 2.1-1.8 2.1Zm7.2 0c-1 0-1.8-1-1.8-2.1s.8-2.1 1.8-2.1 1.9 1 1.8 2.1c0 1.2-.8 2.1-1.8 2.1Z"/></svg>;
}
export function CheckeredFlagIcon({ size = 20, ...props }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
    <path d="M3 22 8 3m0 0c5-4 9 3 14 0l-3 12c-5 3-9-4-14 0" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M8 3c1.5-1.1 2.8-1 4.3-.5l-1 4c-1.5-.5-3-.5-4.4.5l-1 4c1.5-1 3-1 4.5-.5l-1 4c1.5.5 3 1.4 4.5 1.6l1-4c-1.5-.3-3-1.1-4.5-1.6l1-4c1.5.5 3.1 1.5 4.5 1.8l1-4c1.5.3 3.1.1 5.1-1.3l-1 4c-2 1.4-3.6 1.6-5.1 1.3l-1 3.8c1.5.3 3.2.2 5.1-1.1l-1 4c-1.9 1.3-3.6 1.4-5.1 1.1" fill="currentColor"/>
  </svg>;
}
const primaryIcons = {
  '/': House, '/championship/': Trophy, '/races/': CalendarDays, '/results/': CheckeredFlagIcon,
  '/fun-races/': Flag, '/drivers/': UsersRound, '/cars/': CarFront, '/media/': SquarePlay,
};
export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const header = useRef(null);
  useEffect(() => {
    const close = event => {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      if (event.type === 'pointerdown' && header.current?.contains(event.target)) return;
      setOpen(false);
      header.current?.querySelector('details')?.removeAttribute('open');
      if (event.type === 'keydown' && open) header.current?.querySelector('.site-menu')?.focus();
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    return () => { document.removeEventListener('keydown', close); document.removeEventListener('pointerdown', close); };
  }, [open]);
  return <header className="site-header" ref={header}><div className="site-container site-header-inner"><Brand archive/><button className="site-menu" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-controls="site-navigation" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={23}/> : <Menu size={23}/>}</button><nav id="site-navigation" className={`site-nav ${open ? 'is-open' : ''}`} aria-label="Main navigation" onClick={event => { if (event.target.closest('a')) { setOpen(false); header.current?.querySelector('details')?.removeAttribute('open'); } }}>
    {primaryLinks.map(([label, href]) => {
      const Icon = primaryIcons[href];
      return <React.Fragment key={href}>
      {href === '/media/' && <details className="site-more"><summary>More<ChevronDown size={13}/></summary><div className="site-more-links"><a href="/statistics/">Statistics & Records</a><a href="/news/">News</a></div></details>}
      <a href={href} aria-current={location.pathname === href ? 'page' : undefined}><Icon size={21} aria-hidden="true"/><span>{label}</span></a>
      {href === '/fun-races/' && <a href="/class-voting/" aria-current={location.pathname === '/class-voting/' ? 'page' : undefined}><CheckeredFlagIcon size={21}/><span>Vote</span></a>}
    </React.Fragment>;})}
  <div className="site-header-actions">
    <a className="site-icon-link discord-action" href={communityLinks.discord} target="_blank" rel="noopener noreferrer" aria-label="Discord" title="Discord"><DiscordIcon size={22}/></a>
    <a className="site-icon-link race-control-action" href="/admin/" aria-label="Race Control admin login" title="Race Control · Admin only"><ShieldLock size={22} aria-hidden="true"/></a>
    <a className="site-icon-link youtube-action" href={communityLinks.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" title="YouTube"><Play size={22} fill="currentColor" aria-hidden="true"/></a>
  </div></nav></div></header>;
}
export function PublicFooter() {
  return <footer className="site-footer"><div className="site-container"><div className="site-footer-top"><Brand archive/><p>A shared passion. A competitive spirit.<br/>One team, every lap.</p><div className="footer-socials"><a className="discord-action" href={communityLinks.discord} target="_blank" rel="noopener nnoreferrer"><DiscordIcon size={16}/>Discord</a><a className="youtube-action" href={communityLinks.youtube} target="_blank" rel="noopener nnoreferrer"><SquarePlay size={16} aria-hidden="true"/>YouTube</a></div></div><nav className="site-footer-links" aria-label="Footer navigation">{primaryLinks.filter(([label]) => label !== 'Home').map(([label, href]) => <a href={href} key={href}>{label}</a>)}<a href="/news/">News</a><a href="/statistics/">Statistics & Records</a></nav><div className="site-copyright"><span>© {new Date().getFullYear()} Apex2Wide Motorsport</span><span>Independent racing community. Not affiliated with iRacing.</span></div></div></footer>;
}

export async function api(path, options = {}) {
  const privateRequest = path.startsWith('/api/admin/');
  if (privateRequest) {
    try { await (await import('./auth-session.js')).prepareSession(); }
    catch (error) {
      if (error.status === 401) window.dispatchEvent(new CustomEvent('a2w:auth-error', { detail: error }));
      throw error;
    }
  }
  let response;
  try { response = await fetch(path, { credentials: 'same-origin', ...options, headers: { ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...options.headers } }); }
  catch { throw new Error('The service is temporarily unavailable. Check your connection and try again.'); }
  let data;
  try { data = await response.json(); } catch {
    const error = Object.assign(new Error('The service is unavailable. Please try again shortly.'), { status: response.status });
    if (privateRequest && response.status === 401) window.dispatchEvent(new CustomEvent('a2w:auth-error', { detail: error }));
    throw error;
  }
  if (!response.ok) {
    const error = Object.assign(new Error(data.error || 'The request could not be completed.'), { status: response.status, code: data.code });
    if (privateRequest && (response.status === 401 || ['ACCESS_DENIED', 'EMAIL_UNVERIFIED'].includes(data.code))) window.dispatchEvent(new CustomEvent('a2w:auth-error', { detail: error }));
    throw error;
  }
  return data;
}
