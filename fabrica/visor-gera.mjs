// junta tudo em um único HTML que abre com dois cliques
import fs from 'fs'; import { build } from 'esbuild';
const ids = process.argv.slice(2), idx = JSON.parse(fs.readFileSync('../Turmi3D/indice.json', 'utf8')), b64 = f => fs.readFileSync(f).toString('base64'), D = {};
for (const id of ids) { const p = idx.find(x => x.pasta.endsWith(id)), r = f => `data:image/png;base64,${b64(`../Turmi3D/${p.pasta}/${f}.png`)}`; D[id] = { nome: p.nome, glb: b64(`saida/${id}.glb`), refs: { original: r('00_original'), frente: r('01_frente'), perfil: r('02_perfil'), costas: r('03_costas') } }; }
const js = (await build({ entryPoints: ['visor.js'], bundle: true, minify: true, format: 'esm', write: false })).outputFiles[0].text.replaceAll('</script', '<\\/script');
fs.writeFileSync('visualizador.html', fs.readFileSync('visor.html', 'utf8').replace('/*DADOS*/', () => JSON.stringify(D)).replace('/*CODIGO*/', () => js));
