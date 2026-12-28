import {features,Detector} from './detect.mjs'

const $=s=>document.querySelector(s), c=$('canvas'),g=c.getContext('2d'),v=$('video'),dialog=$('dialog')
let detector=new Detector(),model,mode='',token=0,audio,events=[],lastTime=-1
function status(title,hint){$('#state').textContent=title;$('#hint').textContent=hint}
function draw(p,image){
  g.fillStyle='#102f38';g.fillRect(0,0,800,450)
  if(image)g.drawImage(v,0,0,800,450)
  else{
    g.strokeStyle='#21424c';g.lineWidth=1
    for(let x=0;x<800;x+=50){g.beginPath();g.moveTo(x,0);g.lineTo(x,450);g.stroke()}
    const a=p.angle*Math.PI/180
    g.save();g.translate(400,p.y*450);g.rotate(-a)
    g.strokeStyle='#73e4c4';g.lineWidth=10;g.lineCap='round'
    for(const [x,y,u,w] of [[0,-49,0,49],[-37,-46,37,-46],[-37,-46,-53,34],[37,-46,53,34],[0,49,-32,166],[0,49,32,166]]){
      g.beginPath();g.moveTo(x,y);g.lineTo(u,w);g.stroke()
    }
    g.beginPath();g.arc(0,-88,22,0,7);g.stroke();g.restore()
  }
  $('#tilt').textContent=p?Math.round(p.angle)+'°':'—'
}
const upright={angle:0,y:.42,length:.22}
function stop(){
  token++;mode='';detector.reset();lastTime=-1
  v.pause();v.srcObject?.getTracks().forEach(track=>track.stop());v.srcObject=null
  if(v.src.startsWith('blob:'))URL.revokeObjectURL(v.src)
  c.height=450;v.removeAttribute('src');v.load();draw(upright,false);$('#tilt').textContent='—'
  $('#label').textContent='Preview · simulated pose'
  status('Standby','Start the camera or try a simulated fall.')
}
stop()
function activate(){
  stop()
  if(window.AudioContext){audio??=new AudioContext();audio.resume()}
  return token
}
function beep(){
  if(!audio)return
  const tone=audio.createOscillator(),gain=audio.createGain()
  tone.connect(gain).connect(audio.destination);gain.gain.value=.1;tone.frequency.value=680
  tone.start();tone.stop(audio.currentTime+.35)
}
async function refresh(){
  try{
    const res=await fetch('/events')
    const data=await res.json();events=data.events
    $('#mail').textContent=data.mail?'Email configured':'Local alerts only'
    $('#events').replaceChildren()
    if(!events.length)$('#events').textContent='No events recorded yet.'
    for(const row of events){
      const el=document.createElement('div');el.className='entry'
      for(const value of [row.source+' · '+row.kind,new Date(row.time.replace(' ','T')+'Z').toLocaleString(),row.delivery,row.status]){
        const span=document.createElement(value==='Open'?'b':'span');span.textContent=value;el.append(span)
      }
      if(row.status==='Open'){
        const btn=document.createElement('button');btn.textContent='Acknowledge';btn.onclick=()=>post({ack:row.id});el.append(btn)
      }
      $('#events').append(el)
    }
  }catch{$('#mail').textContent='Server offline · alerts unavailable'}
}
async function post(data){
  try{
    const res=await fetch('/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
    if(!res.ok)throw Error()
    await refresh()
  }catch{alert('Could not save alert or update. Check the local server.')}
}
refresh();setInterval(refresh,3500)
$('#export').onclick=()=>{
  const a=document.createElement('a')
  a.href='data:text/csv;charset=utf-8,'+encodeURIComponent(['id,time_UTC,kind,source,status,delivery',...events.map(e=>Object.values(e).join(','))].join('\n'))
  a.download='events.csv';a.click()
}
$('#sos').onclick=()=>{beep();post({kind:'SOS',source:'Manual'})}
dialog.oncancel=e=>e.preventDefault()
function check(){
  const source=mode,end=Date.now()+10000
  dialog.showModal();beep();$('#origin').textContent=source+' · Possible fall'
  if($('#voice').checked && window.speechSynthesis)speechSynthesis.speak(new SpeechSynthesisUtterance('Possible fall detected. Are you okay?'))
  const timer=setInterval(tick,150)
  function finish(safe){
    clearInterval(timer);dialog.close();window.speechSynthesis?.cancel()
    if(!safe)beep()
    post({source,kind:safe?'Cancelled':'Possible fall'})
    detector.reset()
    if(source==='Demo')stop()
  }
  function tick(){
    $('#count').textContent=Math.ceil((end-Date.now())/1000)
    if(Date.now()>=end)finish(false)
  }
  $('#safe').onclick=()=>finish(true);$('#help').onclick=()=>finish(false);tick()
}
function sample(t,p){
  if(dialog.open)return
  const s=detector.step(t,p)
  status(s==='Trigger'?'Possible fall':s,p?'Monitoring one person.':'Keep shoulders and hips visible.')
  if(s==='Trigger')check()
}
$('#demo').onclick=()=>{
  const id=activate(),start=performance.now();mode='Demo';$('#label').textContent='Simulation · local only'
  function frame(t){
    if(id!==token)return
    const r=Math.max(0,Math.min(1,(t-start-1300)/600))
    const p={angle:r*87,y:.42+.35*r,length:.22}
    draw(p,false);sample(t,p)
    if(!dialog.open)requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
async function run(file){
  const id=activate();mode=file?'Video':'Camera';$('#label').textContent=file?'Video · local only':'Camera · live'
  status('Starting…','Loading local pose model.')
  try{
    if(file)v.src=URL.createObjectURL(file)
    else{
      const stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false})
      if(id!==token){stream.getTracks().forEach(t=>t.stop());return}
      v.srcObject=stream
    }
    const {FilesetResolver,PoseLandmarker}=await import('./vendor/vision_bundle.mjs')
      .catch(()=>{throw new Error('Run python setup_model.py in ElderGuard and reload.')})
    if(id!==token)return
    model??=FilesetResolver.forVisionTasks('/vendor/wasm').then(files=>PoseLandmarker.createFromOptions(files,{
      baseOptions:{modelAssetPath:'/vendor/pose.task'},runningMode:'VIDEO',numPoses:1
    }))
    const engine=await model
    if(id!==token)return
    await v.play()
    function frame(){
      if(id!==token)return
      if(v.ended || v.srcObject?.getVideoTracks()[0]?.readyState==='ended'){
        stop();status('Stopped','Video or camera stream ended.');return
      }
      if(v.readyState>=2 && lastTime!==v.currentTime){
        lastTime=v.currentTime
        const now=performance.now()
        const pts=engine.detectForVideo(v,now).landmarks[0]
        const aspect=v.videoWidth/v.videoHeight,p=features(pts,aspect)
        c.height=Math.round(800/aspect);draw(p,true)
        if(pts)for(const [i,j] of [[11,12],[11,23],[12,24],[23,24],[23,25],[24,26],[25,27],[26,28],[11,13],[13,15],[12,14],[14,16]]){
          if(Math.min(pts[i].visibility,pts[j].visibility)<.5)continue
          g.beginPath();g.moveTo(pts[i].x*800,pts[i].y*c.height);g.lineTo(pts[j].x*800,pts[j].y*c.height)
          g.strokeStyle='#38ffca';g.lineWidth=4;g.stroke()
        }
        sample(file?v.currentTime*1000:now,p)
      }
      requestAnimationFrame(safeFrame)
    }
    function safeFrame(){try{frame()}catch(e){stop();status('Detection stopped',e.message)}}
    safeFrame()
  }catch(e){if(id===token){stop();status('Could not start',e.message)}}
}
$('#camera').onclick=()=>run()
$('#file').onclick=()=>$('input[type=file]').click()
$('input[type=file]').onchange=e=>{if(e.target.files[0])run(e.target.files[0]);e.target.value=''}
$('#stop').onclick=stop
