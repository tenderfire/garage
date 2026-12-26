// Original mesh, visually inspired by the CYBORT Aurora 560's black ABS shell.
// Reference: https://es-auto.ru/car-box/sku/boks-na-kryshu-avrora-560-skoba/dark_black/
// Nominal 2.13 m long, .83 m wide, .42 m high. Positive Z is the tapered nose.
// Flat base in the middle sits on top of the roof crossbars (Y=0).
export function makeAuroraBox(THREE){
  const shell=new THREE.Group();shell.name='Aurora560';
  const mat=(color,rough=.48,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
  const lidMat=mat(0x25282b,.45,.04),baseMat=mat(0x15191b,.68),flangeMat=mat(0x222629,.60),gasketMat=mat(0x090b0c,.78),detailMat=mat(0x101214,.58),metalMat=mat(0x7d8485,.36,.78);
  // Longitudinal stations [z, half-width of joint, bottom, split, top].
  // Broad high rear with rounded shoulders; long, gradual fall toward nose.
  const stations=[
    [-1.065,.003,.121,.121,.121],[-1.045,.108,.073,.118,.207],[-1.005,.217,.037,.119,.267],[-.945,.301,.014,.120,.315],[-.86,.354,0,.122,.355],[-.72,.389,0,.126,.391],[-.51,.407,0,.128,.415],[-.31,.415,0,.129,.420],[-.08,.415,0,.129,.414],[.18,.409,0,.127,.393],[.40,.389,0,.125,.357],[.60,.347,.002,.122,.315],[.78,.290,.018,.118,.272],[.91,.222,.045,.112,.230],[.985,.163,.068,.106,.194],[1.035,.088,.085,.104,.160],[1.065,.003,.103,.103,.103]
  ];
  // Monotone cubic interpolation, no overshoot of section sizes.
  function value(z,j){
    let i=0;while(i<stations.length-2&&z>stations[i+1][0])i++;
    let a=stations[i],b=stations[i+1],h=b[0]-a[0],t=Math.max(0,Math.min(1,(z-a[0])/h));
    let d=(b[j]-a[j])/h;
    let d0=i? (a[j]-stations[i-1][j])/(a[0]-stations[i-1][0]):d;
    let d1=i+2<stations.length?(stations[i+2][j]-b[j])/(stations[i+2][0]-b[0]):d;
    const slope=(dA,dB)=>dA*dB<=0?0:2*dA*dB/(dA+dB);
    let m0=slope(d0,d),m1=slope(d,d1);
    return Math.max(Math.min(a[j],b[j]),Math.min(Math.max(a[j],b[j]),(2*t*t*t-3*t*t+1)*a[j]+(t*t*t-2*t*t+t)*h*m0+(-2*t*t*t+3*t*t)*b[j]+(t*t*t-t*t)*h*m1));
  }
  const Z=Array.from(new Set([...stations.map(s=>s[0]),...Array.from({length:69},(_,i)=>-1.065+2.13*i/68)])).sort((a,b)=>a-b),N=32;
  const mesh=(name,v,idx,m)=>{let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();let o=new THREE.Mesh(g,m);o.name=name;o.castShadow=true;o.receiveShadow=true;shell.add(o);return o;};
  // Each half-section is a real molded bowl. The subtle raised crown blends
  // into its broad shoulder, rather than a facade of separate rectangles.
  function loft(name,top,m){let v=[],idx=[];
    for(let z of Z){let w=value(z,1),bottom=value(z,2),seam=value(z,3),high=value(z,4);
      for(let j=0;j<=N;j++){
        let t=j/N*Math.PI,cs=Math.cos(t),sn=Math.sin(t),a=Math.abs(cs),x,y;
        if(top){
          x=w*.977*Math.sign(cs)*Math.pow(a,.76)*(1-.075*Math.pow(sn,.9));
          // Flat-ish central crown, descending more sharply at the sides.
          y=seam+.006*Math.min(1,w/.15)+(high-seam-.006*Math.min(1,w/.15))*Math.pow(sn,.72);
          // Sides have restrained molded strengthening swage, integrated into the skin.
          let ridge=.008*Math.exp(-80*Math.pow(a-.64,2))*Math.sin(Math.PI*(z+1.065)/2.13)**2;
          y-=ridge*sn;
        }else{
          x=-w*.965*Math.sign(cs)*Math.pow(a,.82)*(1-.20*Math.pow(sn,.95));
          y=seam-.007*Math.min(1,w/.15)-(seam-bottom-.007*Math.min(1,w/.15))*Math.pow(sn,.58);
        }
        v.push(x,y,z);
      }
    }
    for(let i=0;i<Z.length-1;i++){for(let j=0;j<N;j++){let a=i*(N+1)+j,b=a+1,c=(i+1)*(N+1)+j,d=c+1;idx.push(a,b,c,b,d,c);}
      // Closing face; hidden inside the finished flange, but gives both shells thickness.
      let a=i*(N+1),b=a+N,c=(i+1)*(N+1),d=c+N;idx.push(a,c,b,b,c,d);
    }
    for(let k=0;k<2;k++){let row=(k?Z.length-1:0)*(N+1),end=k?Z.length-1:0,ci=v.length/3;v.push(0,value(Z[end],3),Z[end]);for(let j=0;j<N;j++)k?idx.push(ci,row+j,row+j+1):idx.push(ci,row+j+1,row+j);}
    return mesh(name,v,idx,m);
  }
  loft('Molded upper lid',true,lidMat);loft('ABS lower tray',false,baseMat);
  // Two overlapping lips with an actual recessed black joint. Rounded front/rear
  // and continuous side seams, with no protuberances beyond overall dimensions.
  function lip(name,low,high,scale,m){let v=[],idx=[];
    for(let z of Z){let w=value(z,1),s=value(z,3),fade=Math.min(1,w/.15);for(let side of [-1,1])for(let [f,y] of [[.91,low],[1,low*.80+high*.20],[1,low*.20+high*.80],[.95,high]])v.push(side*w*f*scale,s+y*fade,z);}
    for(let i=0;i<Z.length-1;i++)for(let q=0;q<2;q++)for(let j=0;j<4;j++){let a=i*8+q*4+j,b=i*8+q*4+(j+1)%4,c=(i+1)*8+q*4+j,d=(i+1)*8+q*4+(j+1)%4;
      if(q===1)idx.push(a,b,c,b,d,c);else idx.push(a,c,b,b,c,d);}
    let o=mesh(name,v,idx,m);o.material.side=THREE.DoubleSide;return o;
  }
  lip('Lower reinforcing flange',-.032,-.006,1,flangeMat);lip('Recessed rubber gasket',-.007,.007,.971,gasketMat);lip('Lid rolled edge',.006,.023,.992,lidMat);
  // Recessed lock panels on either side, tiny fasteners near front and rear.
  // Hardware positioned within the body envelope (not oversized or floating).
  for(let q of [-1,1]){
    const z=-.34,w=value(z,1),y=value(z,3)+.038;
    let lock=new THREE.Mesh(new THREE.CylinderGeometry(.019,.019,.009,24),detailMat);lock.name='Lock escutcheon';lock.rotation.z=Math.PI/2;lock.position.set(q*(w*.960-.004),y,z);shell.add(lock);
    let cylinder=new THREE.Mesh(new THREE.CylinderGeometry(.010,.010,.008,20),metalMat);cylinder.rotation.z=Math.PI/2;cylinder.position.set(q*(w*.960),y,z);shell.add(cylinder);
    let slot=new THREE.Mesh(new THREE.BoxGeometry(.008,.003,.012),detailMat);slot.position.set(q*(w*.960+.005),y,z);shell.add(slot);
    for(let zz of [-.82,-.78,.81,.85]){let ww=value(zz,1),yy=value(zz,3)+.025,screw=new THREE.Mesh(new THREE.SphereGeometry(.006,10,8),detailMat);screw.scale.set(.55,1,1);screw.position.set(q*(ww*.971-.001),yy,zz);shell.add(screw);}
  }
  // Normalize to the actual catalog dimensions; exact deck contact and maximum
  // envelope are independent of tessellation. Keep individual child transforms.
  shell.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(shell),size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
  shell.scale.set(.83/size.x,.42/size.y,2.13/size.z);shell.position.set(-center.x*shell.scale.x,-b.min.y*shell.scale.y,-center.z*shell.scale.z);
  const result=new THREE.Group();result.name='Aurora 560 cargo box';result.userData.nominalDimensions={length:2.13,width:.83,height:.42};result.add(shell);return result;
}
