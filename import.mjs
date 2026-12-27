// 캔버스에서 받은 *.dc.html 을 정의서 화면으로 바꾼다: node spec/import.mjs <받은 project 폴더>
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const dir = process.argv[2], here = import.meta.dirname, blobs = JSON.parse(readFileSync(`${here}/blobs.json`, 'utf8'));
const skip = /^(Main|Logo|ReqEdit|ReqTerm\d|ReqLogin|MyRequest)(Mobile)?\./; // 팔레트·로고, 그리고 부모 화면에서 여는 팝업
for (const f of readdirSync(dir).filter(f => f.endsWith('.dc.html') && !skip.test(f))) {
  const html = readFileSync(`${dir}/${f}`, 'utf8')
    .replace(/\/_blob\/[0-9a-f]+/g, m => {
      if (!blobs[m] || !existsSync(`${here}/assets/${blobs[m]}`)) throw new Error(`${f}: blobs.json 에 없는 이미지 ${m}`);
      return `../assets/${blobs[m]}`;
    })
    .replace(/<script type="text\/x-dc"[\s\S]*?<\/script>/, '')
    .replace('<script src="./support.js"></script>', '<meta name="viewport" content="width=device-width, initial-scale=1">\n<link rel="stylesheet" href="../proto.css">\n<script type="module" src="../proto.js"></script>')
    .replaceAll('.dc.html', '.html');
  writeFileSync(`${here}/screens/${f.replace('.dc.html', '.html')}`, html);
}
