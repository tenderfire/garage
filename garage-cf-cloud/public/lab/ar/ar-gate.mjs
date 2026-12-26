// Treat WebXR's hit as an estimate; require agreement before accepting placement.
export class SurfaceGate {
  constructor({settle=320,radius=.035,up=.94}={}) {
    Object.assign(this,{settle,radius,up});
    this.reset();
  }
  reset() { this.origin=null; this.since=0; this.last=0; }
  sample(time,matrix) {
    if(!matrix || matrix[5]<this.up) { this.reset(); return false; }
    const p=[matrix[12],matrix[13],matrix[14]];
    if(!this.origin || time-this.last>160 || Math.hypot(...p.map((v,i)=>v-this.origin[i]))>this.radius) {
      this.origin=p; this.since=time;
    }
    this.last=time;
    return time-this.since>=this.settle;
  }
}
