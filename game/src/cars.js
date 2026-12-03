/** GT endurance wing, tuner wedge and open-wheel formula chassis with six race liveries. */
export const CARS = [
  { name: 'Valkyrie GT', className: 'GRAND TOURER', shape: 'gt', color: '#ef775c', trim: '#fff1c3', power: 198, max: 316, brake: 310, grip: 1.01, steer: 1.02, weight: 1.13, note: 'Stable under braking and forgiving on corner exit.' },
  { name: 'Kaze RS', className: 'CLUB SPORT', shape: 'rs', color: '#59cfbf', trim: '#fce6a4', power: 194, max: 299, brake: 335, grip: 0.95, steer: 1.18, weight: 0.94, note: 'Quick to rotate. Builds boost with long, controlled slides.' },
  { name: 'Aether F1', className: 'FORMULA', shape: 'f1', color: '#e5ba59', trim: '#fdf0bf', power: 220, max: 335, brake: 345, grip: 1.14, steer: 1.11, weight: 0.81, note: 'Fastest on clean asphalt. Be gentle across the kerbs.' },
];

export const RIVAL_COLORS = [
  ['#6ed5d8','#fff4d0'], ['#f9c84f','#433755'], ['#b789d7','#f2ddbd'],
  ['#e8e5cd','#df6261'], ['#6292e3','#f9d783'],
];

function polygon(ctx, points, fill) {
  ctx.beginPath();
  points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

export function drawCar(ctx, car) {
  const { spec, color, trim } = car;
  const formula = spec.shape === 'f1';
  const compact = spec.shape === 'rs';
  ctx.save();
  ctx.translate(car.x,car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = '#14232877';
  ctx.beginPath();
  ctx.ellipse(2,4,35,21,0,0,Math.PI * 2);
  ctx.fill();
  for (const x of formula ? [-22,20] : [-20,21]) {
    for (const y of [-1,1]) {
      const axle = y * (formula ? 17 : 13);
      if (formula) polygon(ctx,[[x-5,y*3],[x+5,y*4],[x+1,axle],[x-2,axle]],'#c2bcab');
      ctx.fillStyle = '#1b2126';
      ctx.fillRect(x-6,axle-4,13,8);
      ctx.fillStyle = '#777a79';
      ctx.fillRect(x-4,axle-2,9,1);
      if (car.brake > .15) {
        ctx.fillStyle = '#ff9938';
        ctx.shadowColor = '#ff562a'; ctx.shadowBlur = 11;
        ctx.fillRect(x-3,axle-y*3-1,7,2);
        ctx.shadowBlur = 0;
      }
    }
  }
  if (formula) {
    polygon(ctx,[[-32,-16],[-22,-16],[-22,-7],[-14,-6],[-9,-12],[6,-10],[11,-5],[21,-3],[23,-19],[30,-18],[34,0],[30,18],[23,19],[21,3],[11,5],[6,10],[-9,12],[-14,6],[-22,7],[-22,16],[-32,16]],'#25303b');
    polygon(ctx,[[-28,-5],[-11,-5],[-8,-10],[5,-9],[10,-4],[31,-2],[31,2],[10,4],[5,9],[-8,10],[-11,5],[-28,5]],color);
    ctx.fillStyle=trim;
    ctx.fillRect(25,-17,4,34); ctx.fillRect(-29,-15,5,30);
    ctx.fillRect(-10,-9,9,3); ctx.fillRect(-10,6,9,3);
    polygon(ctx,[[-10,-4],[5,-4],[9,0],[5,4],[-10,4]],'#101c28');
    ctx.strokeStyle='#ccdbd8';ctx.lineWidth=1.8;
    ctx.beginPath();ctx.arc(.5,0,5.2,-1.66,1.66);ctx.stroke();
    ctx.fillStyle=color;ctx.fillRect(-4,-2,4,4);
  } else {
    const rear=compact?-25:-31, nose=compact?28:33;
    const flank=compact?14:16, tip=compact?8:12;
    polygon(ctx,[[rear,-flank+2],[-19,-flank-1],[13,-flank+1],[nose-5,-tip-2],[nose,-tip],[nose,tip],[nose-5,tip+2],[13,flank-1],[-19,flank+1],[rear,flank-2]],'#202933');
    polygon(ctx,[[rear+2,-flank+3],[-18,-flank],[16,-flank+3],[nose-2,-tip],[nose-2,tip],[16,flank-3],[-18,flank],[rear+2,flank-3]],color);
    for(const y of [-1,1]){
      polygon(ctx,[[rear+3,y*flank*.89],[-8,y*flank*.9],[15,y*(tip-3)],[nose-2,y*(tip-4)],[nose-3,y*(tip-1)],[13,y*(flank-1)],[-17,y*flank]],trim);
      ctx.fillStyle='#ffefd6';ctx.fillRect(nose-7,y*(tip-2)-2,4,4);
      ctx.fillStyle='#263943';ctx.fillRect(17,y*5-2,8,3);
    }
    polygon(ctx,[[-16,-9],[6,-10],[14,-6],[14,6],[6,10],[-16,9],[-19,0]],'#233743');
    polygon(ctx,[[5,-9],[11,-6],[11,6],[5,9]],'#79a3af');
    polygon(ctx,[[-14,-7],[4,-7],[6,0],[4,7],[-14,7]],color);
    if(compact){
      polygon(ctx,[[23,-12],[29,-11],[31,-6],[31,6],[29,11],[23,12],[25,8],[25,-8]],'#2b3943');
      ctx.fillStyle='#202a2e';ctx.fillRect(-13,-4,7,8);
      ctx.fillStyle=trim;ctx.fillRect(-24,-12,3,24);
    } else {
      ctx.fillStyle='#202930';
      ctx.fillRect(-28,-19,6,38);ctx.fillRect(-30,-19,11,3);ctx.fillRect(-30,16,11,3);
      ctx.fillRect(-24,-8,7,2);ctx.fillRect(-24,6,7,2);
      ctx.fillStyle=trim;ctx.fillRect(-27,-15,2,30);
      ctx.fillRect(15,-1,15,2);
    }
  }
  const numberX=formula?13:-5;
  ctx.fillStyle='#fdf1d1';ctx.fillRect(numberX-6,-4,12,8);
  ctx.fillStyle='#202f39';ctx.font='900 7px Arial';ctx.textAlign='center';
  ctx.fillText(String(car.number).padStart(2,'0'),numberX,2.5);
  ctx.fillStyle = car.brake > .15 ? '#ff5446' : '#9b3440';
  if (car.brake > .15) {
    ctx.shadowColor='#ff342b';ctx.shadowBlur=14;
    ctx.fillStyle='#ff7345';
  }
  const tail=formula?-31:compact?-25:-31;
  ctx.fillRect(tail,formula?-2:-13,3,4);
  if(!formula) ctx.fillRect(tail,9,3,4);
  ctx.restore();
}
