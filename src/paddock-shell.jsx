import React, {useEffect, useRef} from 'react';
import pages from '../motorsport-static/pages.json';
import tokens from '../motorsport-static/tokens.json';
import { communityLinks } from './site-links.js';
import '../motorsport-static/styles/base.css';
import '../motorsport-static/styles/desktop.css';
import '../motorsport-static/styles/mobile.css';

export const view = document.documentElement.dataset.build;
export const slug = location.pathname.split('/').filter(Boolean).pop()?.replace(/\.html$/, '');
export const pageLink = id => view ? id + '.html' : '/' + id + '/';
const commands = {
  discord: ['Join Discord', communityLinks.discord],
  youtube: ['Watch on YouTube', communityLinks.youtube],
  iracing: ['iRacing News', 'https://www.iracing.com/news/']
};
const variables = Object.fromEntries(Object.entries(tokens).map(([key,value]) => ['--'+key,value]));

export function PaddockShell({page,children}) {
  const menu = useRef(null);
  useEffect(() => {
    const closeOutside = event => {
      if (!menu.current.contains(event.target)) menu.current.open = false;
    };
    const escapeMenu = event => {
      if (event.key === 'Escape' && menu.current.open) {
        menu.current.open = false;
        menu.current.querySelector('summary').focus();
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', escapeMenu);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', escapeMenu);
    };
  }, []);
  const index = pages.findIndex(item => item.slug === page);
  const current = pages[index];
  const links = pages.map(item => <a key={item.slug} href={pageLink(item.slug)} aria-current={item===current?'page':undefined}>{item.title}</a>);
  return <div className="paddock" style={variables}>
    <a className="skip-content" href="#content">Skip to content</a>
    <header className="rail"><span>{String(index+1).padStart(2,'0')} / 08</span><a className="wordmark" href={pageLink('races')} aria-label="Apex2Wide race calendar"><svg width="22" height="24" viewBox="0 0 24 26" aria-hidden="true"><path d="M12 2 22 8v10l-10 6-10-6V8Z" fill="none" stroke="currentColor" strokeWidth="2"/></svg>APEX2WIDE</a>
    <details ref={menu}><summary aria-label="Page menu">•••</summary><nav aria-label="Page menu">{links}</nav></details></header>
    <main id="content" tabIndex={-1}>{document.documentElement.hasAttribute('data-review') && <p className="review-label">Local preview · Sample data</p>}<nav className="page-tabs" aria-label="Pages">{links}</nav>
    <section className="page-lead"><h1>{current.title}</h1><p>{current.description}</p>
    <div className="page-actions">{current.actions.map(id=>{
      const [label,href] = commands[id] || [pages.find(item=>item.slug===id).title,pageLink(id)];
      return <a key={id} href={href}>{label}</a>;
    })}</div></section>
    <div className="page-body">{children}</div></main>
    <footer className="rail"><span>▫ ▫　/{page}/</span><span>APEX2WIDE · 2026</span></footer>
  </div>;
}
