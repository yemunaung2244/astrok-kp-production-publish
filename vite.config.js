import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => ({
  base: './',
  resolve: {
    alias: mode === 'offline' ? [
      { find: /^\.\.?\/auth\.js$/, replacement: fileURLToPath(new URL('./src/offline/no-account.js', import.meta.url)) },
      { find: /^\.\.?\/kp-access\.js$/, replacement: fileURLToPath(new URL('./src/offline/access.js', import.meta.url)) },
    ] : [],
  },
  plugins: [
  ...(mode === 'offline' ? [{
    name: 'offline-cache',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('/src/style.css')) return;
      return code.replace(/^@import[^\n]*fonts\.googleapis\.com[^\n]*;\n/m, '');
    },
    closeBundle() {
      for (const folder of ['book-covers', 'sarodaya']) rmSync(`dist/${folder}`, { recursive: true, force: true });
      const files = readdirSync('dist', { recursive: true, withFileTypes: true })
        .filter(entry => entry.isFile() && !['sw.js', '.nojekyll', 'android-update.json'].includes(entry.name))
        .map(entry => `${entry.parentPath.slice(4)}/${entry.name}`.replace(/^\//, ''))
        .sort();
      const hash = createHash('sha256');
      const entries = files.map(path => {
        const bytes = readFileSync(`dist/${path}`);
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        hash.update(path).update(bytes);
        return { path, sha256, size: bytes.length };
      });
      const version = hash.digest('hex').slice(0, 24);
      // Fail before publishing a Web release the installed Android updater would reject.
      const manifest=JSON.stringify({ schema: 1, version, files: entries });
      const invalid=entries.find(({path,size})=>path.length>240 || !/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*(\/[a-zA-Z0-9_-][a-zA-Z0-9_.-]*)*$/.test(path) || size>32*1024*1024);
      if(invalid)throw Error('Unsupported Android asset '+invalid.path);
      if(!files.includes('index.html') || files.length>2000 || Buffer.byteLength(manifest)>512*1024 ||
         entries.reduce((sum,e)=>sum+e.size,0)>120*1024*1024)throw Error('Invalid Android web bundle');
      writeFileSync('dist/android-update.json', manifest);
      const template = readFileSync('src/offline/sw.js', 'utf8');
      writeFileSync('dist/sw.js', template
        .replace('__CACHE_VERSION__', version)
        .replace('__ASSET_LIST__', JSON.stringify(files)));
    }
  }] : []), {
    name: 'sann-calculator-alias',
    apply: 'build',
    generateBundle() {
      // One authoritative source, distinct path to let already-installed cache-first clients fetch the revised calculator.
      const source = readFileSync(new URL('./public/thawuthti-sann/index.html', import.meta.url));
      // Preserve the earlier route for installed app versions as well.
      for (const file of ['calculator-v2.html','calculator-v3.html']) {
        this.emitFile({type:'asset', fileName:'thawuthti-sann/'+file, source});
      }
    }
  }, {
    name: 'pdfjs-reader-assets',
    apply: 'build',
    generateBundle() {
      for (const directory of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
        const source = new URL(`./node_modules/pdfjs-dist/${directory}/`, import.meta.url);
        for (const name of readdirSync(source)) {
          this.emitFile({
            type: 'asset',
            fileName: `pdfjs/${directory}/${name}`,
            source: readFileSync(new URL(name, source))
          });
        }
      }
    }
  }]
}));
