// app.js - pure frontend logic for Punnett square and Minecraft grid
function normalizeInput(s){
  s = (s||"").replace(/\s+/g,"");
  if(s.indexOf(",")>=0){ let parts = s.split(",").filter(p=>p); return parts.map(p=> p.length===1? p+p : p.slice(0,2)); }
  let parts=[];
  for(let i=0;i<s.length;i+=2){ let p=s.slice(i,i+2); if(p.length===1) p=p+p; parts.push(p); }
  return parts;
}

function gametesFromParent(loci){
  let allele_choices = loci.map(l => [l[0], l[1]]);
  // cartesian product
  let combos = [[]];
  allele_choices.forEach(arr => combos = combos.flatMap(a => arr.map(b => a.concat(b))));
  return combos.map(c=>c.join(''));
}

function offspringFromGametes(g1, g2){
  let loci=[];
  for(let i=0;i<Math.min(g1.length,g2.length);i++){
    let a=g1[i], b=g2[i];
    let s = (a+b).split('').sort().join('');
    loci.push(s);
  }
  return loci.join(',');
}

function genotypeToReadable(g){ return g.replace(/,/g," "); }

// draw punnett on canvas
function drawPunnett(parent1, parent2, cellSize){
  const canvas = document.getElementById('punnettCanvas');
  const ctx = canvas.getContext('2d');
  const gTop = gametesFromParent(parent1);
  const gLeft = gametesFromParent(parent2);
  const cols = gTop.length, rows = gLeft.length;
  const header = cellSize;
  const totalW = header + cols*cellSize;
  const totalH = header + rows*cellSize;
  canvas.width = Math.min(totalW, Math.max(totalW, 600));
  canvas.height = Math.min(totalH, Math.max(totalH, 400));
  // high DPI scaling
  const dpr = window.devicePixelRatio || 1;
  canvas.width = totalW * dpr;
  canvas.height = totalH * dpr;
  canvas.style.width = totalW + 'px';
  canvas.style.height = totalH + 'px';
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,totalW,totalH);
  // background
  ctx.fillStyle = '#fff'; ctx.fillRect(0,0,totalW,totalH);
  ctx.strokeStyle = '#666'; ctx.lineWidth = 1;
  ctx.font = Math.max(10, Math.round(cellSize*0.15))+'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // draw headers
  ctx.fillStyle = '#e6e6e6';
  for(let c=0;c<cols;c++){
    let x = header + c*cellSize, y = 0;
    ctx.fillRect(x,y,cellSize,header);
    ctx.strokeRect(x,y,cellSize,header);
    ctx.fillStyle = '#000'; ctx.fillText(gTop[c], x+cellSize/2, y+header/2);
    ctx.fillStyle = '#e6e6e6';
  }
  for(let r=0;r<rows;r++){
    let x=0,y=header + r*cellSize;
    ctx.fillRect(x,y,header,cellSize);
    ctx.strokeRect(x,y,header,cellSize);
    ctx.fillStyle='#000'; ctx.fillText(gLeft[r], x+header/2, y+cellSize/2);
    ctx.fillStyle='#e6e6e6';
  }
  // draw cells
  let legend = {};
  for(let r=0;r<rows;r++){
    for(let c=0;c<cols;c++){
      let x = header + c*cellSize, y = header + r*cellSize;
      let child = offspringFromGametes(gTop[c], gLeft[r]);
      // alternate fill
      ctx.fillStyle = ((r+c)%2===0) ? '#ffffff' : '#f6f6f6';
      ctx.fillRect(x,y,cellSize,cellSize);
      ctx.strokeRect(x,y,cellSize,cellSize);
      // text
      let text = genotypeToReadable(child);
      let maxChars = Math.floor(cellSize/6);
      if(text.length > maxChars) text = text.slice(0,maxChars-1)+'…';
      ctx.fillStyle='#000';
      ctx.fillText(text, x+cellSize/2, y+cellSize/2);
      legend[child] = (legend[child]||0)+1;
    }
  }
  // update legend display
  const legendDiv = document.getElementById('legend');
  legendDiv.innerHTML = '';
  Object.keys(legend).forEach((g, i)=>{
    const item = document.createElement('div');
    item.className='item';
    const colorBox = document.createElement('div');
    colorBox.style.width='14px'; colorBox.style.height='14px'; colorBox.style.borderRadius='3px';
    const c = colorForString(g); colorBox.style.background = c;
    const label = document.createElement('div');
    label.textContent = genotypeToReadable(g);
    item.appendChild(colorBox); item.appendChild(label);
    legendDiv.appendChild(item);
  });
}

// deterministic color for string
function colorForString(s){
  let h = 0;
  for(let i=0;i<s.length;i++) h = (h*31 + s.charCodeAt(i)) % 360;
  const r = Math.floor(160 + (h*47)%96);
  const g = Math.floor(160 + (h*73)%96);
  const b = Math.floor(160 + (h*31)%96);
  return `rgb(${r},${g},${b})`;
}

// minecraft popup
function openMinecraft(parent1, parent2, cell){
  const gTop = gametesFromParent(parent1);
  const gLeft = gametesFromParent(parent2);
  const cols = gTop.length, rows = gLeft.length;
  const tmpl = document.getElementById('mcTemplate'), clone = tmpl.content.cloneNode(true);
  const overlay = clone.querySelector('.mc-overlay');
  const mcContent = overlay.querySelector('#mcContent');
  const grid = document.createElement('div'); grid.className='mc-grid';
  grid.style.gridTemplateColumns = `repeat(${cols+1}, ${cell}px)`;
  // top-left empty
  const empty = document.createElement('div'); empty.style.width=cell+'px'; empty.style.height=cell+'px'; grid.appendChild(empty);
  // top headers
  gTop.forEach(gt=>{ const d=document.createElement('div'); d.style.width=cell+'px'; d.style.height=cell+'px'; d.style.display='flex'; d.style.alignItems='center'; d.style.justifyContent='center'; d.style.color='#fff'; d.style.fontSize='12px'; d.textContent=gt; d.style.background='#333'; grid.appendChild(d); });
  for(let r=0;r<rows;r++){
    const label = document.createElement('div'); label.style.width=cell+'px'; label.style.height=cell+'px'; label.style.display='flex'; label.style.alignItems='center'; label.style.justifyContent='center'; label.style.color='#fff'; label.style.background='#333'; label.textContent = gLeft[r]; grid.appendChild(label);
    for(let c=0;c<cols;c++){
      const child = offspringFromGametes(gTop[c], gLeft[r]);
      const d = document.createElement('div'); d.className='mc-cell';
      d.style.width = cell+'px'; d.style.height = cell+'px';
      d.style.background = colorForString(child);
      grid.appendChild(d);
    }
  }
  mcContent.appendChild(grid);
  // close binding
  overlay.querySelector('#mc-close').addEventListener('click', ()=>{ overlay.remove(); });
  document.body.appendChild(overlay);
}

// wire UI
document.addEventListener('DOMContentLoaded', ()=>{
  const p1 = document.getElementById('p1'), p2 = document.getElementById('p2');
  const loci = document.getElementById('loci'), compute = document.getElementById('compute');
  const cellSize = document.getElementById('cellSize'), cellSizeVal = document.getElementById('cellSizeVal');
  const openMc = document.getElementById('open-mc');
  cellSize.addEventListener('input', ()=>{ cellSizeVal.textContent = cellSize.value; });
  compute.addEventListener('click', ()=>{
    const p1v = normalizeInput(p1.value), p2v = normalizeInput(p2.value);
    let lociN = parseInt(loci.value)||1;
    p1v.length = Math.max(p1v.length, lociN); p2v.length = Math.max(p2v.length, lociN);
    for(let i=0;i<lociN;i++){ if(!p1v[i]) p1v[i]='AA'; if(!p2v[i]) p2v[i]='AA'; }
    drawPunnett(p1v.slice(0,lociN), p2v.slice(0,lociN), parseInt(cellSize.value));
  });
  openMc.addEventListener('click', ()=>{
    const p1v = normalizeInput(p1.value), p2v = normalizeInput(p2.value);
    let lociN = parseInt(loci.value)||1;
    p1v.length = Math.max(p1v.length, lociN); p2v.length = Math.max(p2v.length, lociN);
    for(let i=0;i<lociN;i++){ if(!p1v[i]) p1v[i]='AA'; if(!p2v[i]) p2v[i]='AA'; }
    openMinecraft(p1v.slice(0,lociN), p2v.slice(0,lociN), 20);
  });
  // initial demo
  p1.value='TtYy'; p2.value='TtYy'; loci.value='2';
  compute.click();
});
