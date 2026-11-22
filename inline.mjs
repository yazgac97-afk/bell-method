// Inline JS + CSS into one index.html that works from file:///android_asset (no ES modules).
import fs from 'fs';
import path from 'path';
const dist = 'dist';
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
html = html.replace(/<script[^>]*src="\.?\/?(assets\/[^"]+\.js)"[^>]*><\/script>/g, (m, f) => {
  const js = fs.readFileSync(path.join(dist, f), 'utf8').replace(/<\/script/g, '<\\/script');
  return '';
}).replace(/<link[^>]*href="\.?\/?(assets\/[^"]+\.css)"[^>]*>/g, (m, f) => `<style>${fs.readFileSync(path.join(dist, f), 'utf8')}</style>`);
const jsFile = fs.readdirSync(path.join(dist, 'assets')).find((f) => f.endsWith('.js'));
const js = fs.readFileSync(path.join(dist, 'assets', jsFile), 'utf8').replace(/<\/script/g, '<\\/script');
html = html.replace('</body>', () => `<script>${js}</script>\n</body>`);
fs.mkdirSync('www', { recursive: true });
fs.writeFileSync('www/index.html', html);
console.log('www/index.html', (html.length / 1024).toFixed(0) + ' KB');
