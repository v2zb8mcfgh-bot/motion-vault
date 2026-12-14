import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
const assetsDir = path.join(distDir, 'assets');
let html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

const files = fs.readdirSync(assetsDir);
const cssFile = files.find((f) => f.endsWith('.css'));
const jsFile = files.find((f) => f.endsWith('.js'));

if (cssFile) {
  const cssContent = fs.readFileSync(path.join(assetsDir, cssFile), 'utf-8');
  html = html.replace(
    /<link[^>]+rel="stylesheet"[^>]*>/i,
    () => `<style>\n${cssContent}\n</style>`
  );
}

if (jsFile) {
  const jsContent = fs.readFileSync(path.join(assetsDir, jsFile), 'utf-8');
  // Escape any literal </script in JS strings so inline script tag never closes early
  const safeJs = jsContent.replace(/<\/script/gi, '<\\/script');
  html = html.replace(
    /<script[^>]+src="[^"]+"[^>]*><\/script>/i,
    () => `<script type="module">\n${safeJs}\n</script>`
  );
}

const outPath = path.resolve('双击直接打开网页.html');
fs.writeFileSync(outPath, html, 'utf-8');
console.log('Created standalone HTML:', outPath, 'Size:', fs.statSync(outPath).size);
