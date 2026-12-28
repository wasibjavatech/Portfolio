import {Detector,features} from './detect.mjs'
import assert from 'node:assert/strict'
const up={angle:0,y:.4,length:.22},down={angle:85,y:.7,length:.22}
function triggers(seq){
 const d=new Detector()
 return seq.map((p,i)=>d.step(i*300,p)).filter(x=>x==='Trigger').length
}
const hold=Array(6).fill(down)
assert.equal(triggers([up,...hold]),1)
assert.equal(triggers(hold),0)
assert.equal(triggers([up,down,up,up]),0)
assert.equal(triggers([up,null,...hold]),0)
assert.equal(triggers([up,...hold.map(p=>({...p,y:.43}))]),0)
assert.equal(triggers([up,...hold.map(p=>({...p,angle:15}))]),0)
assert.equal(features([],1),null)
console.log('7 checks passed')
