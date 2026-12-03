/** Three original chassis, six liveries and layered top-down car art. */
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
  const rear = compact ? -20 : -26;
  const front = compact ? 20 : 27;
  const wide = formula ? 8 : compact ? 12 : 13;
  ctx.save();
  ctx.translate(car.x,car.y);
  ctx.rotate(car.angle);
  ctx.fillStyle = '#15222566';
  ctx.beginPath();
  ctx.ellipse(-4,4,31,17,0,0,Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#202626';
  for (const x of [rear + 7, front - 8]) {
    for (const y of [-1,1]) {
      ctx.fillRect(x - 5,y * (formula ? 12 : 10) - 3,11,7);
      ctx.fillStyle = '#4a5050';
      ctx.fillRect(x - 4,y * (formula ? 12 : 10) - 1,9,1);
      ctx.fillStyle = '#202626';
    }
  }
  polygon(ctx, [[rear,-wide+2],[rear+8,-wide],[8,-wide],[front-5,-wide+2],[front,-wide+5],[front,wide-5],[front-5,wide-2],[8,wide],[rear+8,wide],[rear,wide-2]], '#242a2c');
  polygon(ctx, [[rear+1,-wide+3],[rear+9,-wide+1],[8,-wide+1],[front-5,-wide+3],[front-1,-wide+5],[front-1,wide-5],[front-5,wide-3],[8,wide-1],[rear+9,wide-1],[rear+1,wide-3]], color);
  ctx.fillStyle = trim;
  ctx.fillRect(rear+2,-2,front-rear-4,4);
  if (formula) {
    ctx.fillRect(15,-15,5,30);
    ctx.fillRect(-26,-14,5,28);
    polygon(ctx,[[-12,-4],[5,-4],[11,0],[5,4],[-12,4]],'#23292d');
    ctx.fillStyle = '#e8eee3';
    ctx.fillRect(-5,-3,5,6);
  } else {
    polygon(ctx,[[-12,-wide+4],[6,-wide+4],[13,-wide+6],[13,wide-6],[6,wide-4],[-12,wide-4]],'#293b43');
    polygon(ctx,[[4,-wide+5],[10,-wide+6],[10,wide-6],[4,wide-5]],'#698c94');
    polygon(ctx,[[-14,-wide+6],[-9,-wide+5],[-9,wide-5],[-14,wide-6]],'#42606a');
    ctx.fillStyle = color;
    ctx.fillRect(-8,-wide+4,10,(wide-4)*2);
    ctx.fillStyle = trim;
    ctx.fillRect(-5,-4,6,8);
    ctx.fillStyle = '#26363a';
    ctx.font = 'bold 6px Arial';
    ctx.fillText(String(car.number),-3,2);
    ctx.fillRect(rear+2,-wide-1,4,2*wide+2);
    ctx.fillStyle = trim;
    ctx.fillRect(rear+2,-wide-1,1,2*wide+2);
  }
  ctx.fillStyle = '#fff3cf';
  ctx.fillRect(front-4,-wide+3,3,4);
  ctx.fillRect(front-4,wide-7,3,4);
  ctx.fillStyle = car.brake > 0.15 ? '#ff433b' : '#a52933';
  if (car.brake > 0.15) {
    ctx.shadowColor = '#ff3229';
    ctx.shadowBlur = 12;
  }
  ctx.fillRect(rear,-wide+2,3,4);
  ctx.fillRect(rear,wide-6,3,4);
  ctx.restore();
}
