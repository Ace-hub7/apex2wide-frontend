import {build} from 'vite';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const project = fileURLToPath(new URL('../',import.meta.url));
await build({root:project,configFile:path.join(project,'vite.config.js'),build:{outDir:path.join(project,'motorsport-static/dist')}});
