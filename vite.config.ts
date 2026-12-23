import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };

/** Writes sw.js with the exact list of built files, so the app opens without a network. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const built = Object.values(bundle);
        const statics = readdirSync('public');
        const hash = createHash('sha256').update(readFileSync('build/sw.js'));
        for (const file of built) hash.update(file.type === 'chunk' ? file.code : file.source);
        for (const file of statics) hash.update(readFileSync(`public/${file}`));
        const files = built.map((file) => file.fileName).filter((name) => name !== 'index.html');
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: readFileSync('build/sw.js', 'utf8')
            .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
            .replace("['__FILES__']", JSON.stringify(['./', ...files, ...statics])),
        });
      },
    },
  };
}

export default defineConfig({
  // The GitHub Pages address is <user>.github.io/cello-tuner/.
  base: '/cello-tuner/',
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // Also for older iPads handed down to children.
  build: { target: 'safari15' },
  plugins: [offline()],
});
