// Exercise the packaged page's control flow without an OS window server.
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'

const source = readFileSync(new URL('../showcase/review.html', import.meta.url), 'utf8')
const calls = []
const context = {
  fillRect(...args){calls.push(args)}, clearRect(){}, beginPath(){}, rect(){}, clip(){}, drawImage(){}
}
class Element {
  constructor(){this.children=[];this.style={};this.attrs={}}
  setAttribute(k,v){this.attrs[k]=v}
  getAttribute(k){return this.attrs[k]}
  append(...nodes){this.children.push(...nodes)}
  prepend(node){this.children.unshift(node)}
  get length(){return this.children.length}
  replaceChildren(){this.children=[]}
  querySelectorAll(){return this.children.map(c=>c.children[0])}
  getContext(){return context}
}
const ids = Object.fromEntries([...source.matchAll(/ id="(\w+)"/g)].map(m=>[m[1],new Element()]))
ids.zoom.value='8'
ids.slider.value='50'
const ctx = {
  document:{getElementById:id=>ids[id],createElement:()=>new Element()},
  matchMedia:()=>({matches:false}),
  setTimeout:fn=>{ctx.advance=fn},clearTimeout(){}
}
vm.runInNewContext(source.split('<script>')[1].split('</script>')[0],ctx)
assert.equal(ids.title.textContent,'wick')
assert.equal(ids.art.width,48)
assert.equal(ids.layers.length,5)
assert.ok(calls.length>1000)
ctx.advance()
assert.equal(ids.time.value,1)
ids.play.onclick()
ids.old.value='3'
ids.cmp.onclick()
assert.equal(ids.wipe.hidden,false)
ids.sil.onclick()
ids.layers.children[0].children[0].checked=false
ids.layers.children[0].children[0].onchange()
ids.history.children[1].onclick()
assert.equal(ids.playback.hidden,true)
ids.tabs.children[1].onclick()
assert.equal(ids.art.width,24)
ids.tabs.children[2].onclick()
assert.equal(ids.title.textContent,'moon')
assert.equal(ids.art.width,16)
console.log('Review controls passed')
