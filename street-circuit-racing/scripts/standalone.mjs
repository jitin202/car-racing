import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
const dist=resolve('dist')
const files=readdirSync(join(dist,'assets'))
const js=files.filter(f=>f.endsWith('.js')),css=files.filter(f=>f.endsWith('.css'))
if(js.length!==1||css.length!==1)throw new Error('Expected one JS and one CSS bundle. Run npm run build first.')
const script=readFileSync(join(dist,'assets',js[0]),'utf8').replace(/<\/script/gi,'<\\/script')
const style=readFileSync(join(dist,'assets',css[0]),'utf8')
const mark=readFileSync(join(dist,'mark.svg')).toString('base64')
const html='<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Street Circuit Racing</title><link rel="icon" href="data:image/svg+xml;base64,'+mark+'"><style>'+style+'</style></head><body><div id="app"></div><script type="module">'+script+'</script></body></html>'
const output=resolve(process.argv[2]||'Street-Circuit-Racing.html')
writeFileSync(output,html)
console.log(output)
