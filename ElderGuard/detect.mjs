// All distance features are expressed in fractions of frame height.
export class Detector {
  constructor(){this.reset()}
  reset(){this.history=[];this.since=null;this.last=null}
  step(t,p){
    if(!p || (this.last!==null && t-this.last>700)) this.reset()
    if(!p) return 'Pose unavailable'
    this.last=t
    this.history=this.history.filter(q=>t-q.t<=1500)
    if(p.angle<35) this.history.push({...p,t})
    const drop=this.history.some(q=>p.y-q.y>Math.max(.14,.8*q.length))
    if(p.angle>=60 && (drop || this.since!==null)){
      this.since??=t
      if(t-this.since>=900){this.reset();return 'Trigger'}
      return 'Checking posture'
    }
    this.since=null
    return p.angle<35?'Upright':p.angle>=60?'Horizontal':'Leaning'
  }
}
export function features(points,aspect){
  if(!points || [11,12,23,24].some(i=>!(points[i]?.visibility>.5)))return null
  const mid=i=>['x','y'].map(k=>(points[i][k]+points[i+1][k])/2)
  const [x,y]=mid(11),[a,b]=mid(23)
  const dx=(x-a)*aspect,dy=y-b
  const length=Math.hypot(dx,dy)
  return length<.055?null:{angle:Math.atan2(Math.abs(dx),Math.abs(dy))*180/Math.PI,y:(y+b)/2,length}
}
