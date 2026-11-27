import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';

export function layoutVariants() {
  return {
    name:'apex-layout-variants',
    async writeBundle({dir}) {
      const pages = JSON.parse(await readFile(new URL('./pages.json',import.meta.url),'utf8'));
      for (const mode of ['desktop','mobile']) {
        const folder=path.join(dir,mode);
        await mkdir(folder,{recursive:true});
        for (const {slug} of pages) {
          const html=await readFile(path.join(dir,slug,'index.html'),'utf8');
          await writeFile(path.join(folder,slug+'.html'),html.replace('<html ',`<html data-build="${mode}" `));
        }
      }
    }
  };
}
