// Local design review with sample records. Never points at a remote API.
import {readFile} from 'node:fs/promises';
import { preview } from 'vite';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const race={id:'boot',title:'Watkins Glen — Boot',track:'Watkins Glen International',kind:'fun',class_id:'cup',class_name:'Porsche Cup',status:'completed',format:'sprint',duration_minutes:45,results_category:'overall',starts_at:'2026-11-19T23:50:00Z'};
const publicData={
  events:[race,{...race,id:'next',title:'Porsche Cup practice',status:'scheduled',starts_at:new Date(Date.now()+7*86400000).toISOString(),session_info:'Rolling start · 12 laps'}],
  drivers:[{id:'jl',name:'Alex Turner'},{id:'ho',name:'Sam Rivera'}],
  results:[{id:'first',event_id:'boot',driver_id:'jl',driver_name:'Alex Turner',position:1,status:'finished',result_group:'Overall'}],
  classes:[{id:'cup',name:'Porsche Cup',category:'porsche_cup',description:'One-make sprint racing.'}],
  cars:[{id:'992',class_id:'cup',name:'911 GT3 Cup (992)',manufacturer:'Porsche'}],
  championships:[],standings:[],news:[]
};
const plugin={name:'local-review-only',configurePreviewServer(server){
  server.middlewares.use(async (req,res,next)=>{
    const url=new URL(req.url,'http://localhost');
    if (/^\/(desktop|mobile)\/[a-z-]+\.html$/.test(url.pathname)) {
      try {
        const html=await readFile(path.join(root,'motorsport-static/dist',url.pathname.slice(1)),'utf8');
        res.setHeader('Content-Type','text/html; charset=utf-8');
        return res.end(html.replace('<html ','<html data-review '));
      } catch { return next(); }
    }
    if(!url.pathname.startsWith('/api/')) return next();
    res.setHeader('Content-Type','application/json');
    res.setHeader('Cache-Control','no-store');
    if(req.method!=='GET'){res.statusCode=405;return res.end('{}')}
    if(url.pathname==='/api/public') return res.end(JSON.stringify(publicData));
    if(url.pathname==='/api/class-voting'){
      const track=url.searchParams.get('kind')==='track';
      const options=track?[{key:'glen',name:'Watkins Glen'},{key:'america',name:'Road America'}]:[{letter:'A',name:'Porsche Cup'},{letter:'G',name:'Catalog car'}];
      return res.end(JSON.stringify({poll:{id:'sample',title:track?'Next circuit':'Next racing class',status:'open',zone:'America/New_York',opens_at:race.starts_at,closes_at:new Date(Date.now()+86400000).toISOString()},options,ballot:{revision:0,selections:[]},cars:[],aliases:[],ranking:[],participants:0,selections:0,signedIn:false,signInAvailable:false}));
    }
    res.statusCode=404;res.end('{}');
  });
}};
const server=await preview({root,configFile:false,plugins:[plugin],build:{outDir:path.join(root,'motorsport-static/dist')},preview:{host:'127.0.0.1',port:Number(process.env.A2W_PREVIEW_PORT || 4186),strictPort:true}});
console.log('Read-only sample data · desktop /desktop/races.html · phone /mobile/races.html');
server.printUrls();
