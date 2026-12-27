// 화면에서 글자·버튼·색을 재서 design.json 에 적는다: node spec/measure.mjs (서버가 켜져 있어야 한다)
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
const here = import.meta.dirname, base = process.env.BASE || 'http://localhost:4310/spec/';
const items = JSON.parse(readFileSync(`${here}/screens.json`, 'utf8')).flatMap(g => g.items), out = {};
const b = await chromium.launch({ channel: 'chrome' });
for (const [device, width, height] of [['mobile', 390, 844], ['web', 1440, 900]]) {
  const p = await b.newPage({ viewport: { width, height } });
  for (const i of items) {
    await p.goto(`${base}screens/${i.of ?? i.id}${device === 'mobile' ? 'Mobile' : ''}.html?static${i.open ? `&open=${i.open}` : ''}`);
    await p.evaluate(() => window.specReady);
    (out[i.id] ??= {})[device] = await p.evaluate(({ popup, all }) => {
      const seen = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 1;
      const root = (popup && [...document.querySelectorAll('[role=dialog]')].find(seen)) || document.querySelector('x-dc > div');
      const skip = e => !all && e.closest('header, footer');
      const hex = c => { const [r, g, b, a = 1] = c.match(/[\d.]+/g).map(Number); return a < .9 ? null : '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(); };
      const cut = t => { t = t.replace(/\s+/g, ' ').trim(); return t.length > 18 ? t.slice(0, 17).trim() + '…' : t; };
      const text = new Map, box = new Map, colors = new Set;
      const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) {
        const e = n.parentElement;
        if (!n.data.trim() || /^(STYLE|SCRIPT)$/.test(e.tagName) || skip(e) || !seen(e)) continue;
        const s = getComputedStyle(e), size = Math.round(parseFloat(s.fontSize) * 10) / 10, color = hex(s.color);
        const k = [size, s.fontWeight, color].join();
        if (!text.has(k)) text.set(k, { t: cut(n.data), size, weight: +s.fontWeight, color, line: Math.round(parseFloat(s.lineHeight) / parseFloat(s.fontSize) * 100) / 100 || undefined, spacing: Math.round(parseFloat(s.letterSpacing) / parseFloat(s.fontSize) * 1000) / 1000 || undefined });
        colors.add(color);
      }
      for (const e of root.querySelectorAll('a, button, label, input, textarea, span')) {
        if (skip(e) || !seen(e) || e.type === 'checkbox' || e.type === 'radio') continue;
        const s = getComputedStyle(e), r = e.getBoundingClientRect(), bg = hex(s.backgroundColor), line = parseFloat(s.borderBottomWidth) >= 1 ? hex(s.borderBottomColor) : null;
        const name = cut(e.placeholder || e.innerText || '');
        if (r.height < 26 || r.height > 90 || r.width < 40 || !name || (!line && (!bg || bg === '#FFFFFF'))) continue;
        const h = Math.round(r.height), radius = Math.min(Math.round(parseFloat(s.borderRadius)), Math.round(h / 2)), k = [h, radius, bg, line].join();
        if (!box.has(k)) box.set(k, { t: name, h, radius, bg, line });
      }
      for (const e of root.querySelectorAll('*')) if (!skip(e) && seen(e)) { const s = getComputedStyle(e); colors.add(hex(s.backgroundColor)); if (parseFloat(s.borderBottomWidth) || parseFloat(s.borderTopWidth)) colors.add(hex(parseFloat(s.borderTopWidth) ? s.borderTopColor : s.borderBottomColor)); }
      return { text: [...text.values()].sort((a, b) => b.size - a.size || b.weight - a.weight), box: [...box.values()], colors: [...colors].filter(Boolean) };
    }, { popup: !!i.open, all: i.id === 'Home' });
  }
}
await b.close();
writeFileSync(`${here}/design.json`, JSON.stringify(out));
