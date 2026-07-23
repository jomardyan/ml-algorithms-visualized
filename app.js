const canvas = document.getElementById('visualCanvas');
const ctx = canvas.getContext('2d');

const palette = {
  bg: '#081625', grid: 'rgba(159,176,197,.08)', text: '#eff6ff', muted: '#9fb0c5',
  teal: '#62d6c5', blue: '#7aa2ff', warm: '#ffbf69', red: '#ff7b8b', line: '#38536f'
};

const algorithms = [
  {name:'Linear Regression', short:'Linear', category:'Supervised learning', summary:'Fits a straight line that minimizes squared prediction errors.', input:'Numeric features and a continuous target.', process:'Estimate slope and intercept by reducing residual error.', output:'A continuous value on the fitted line.', formula:'ŷ = β₀ + β₁x', use:'Prices, revenue, demand, and trend estimation.', controls:[['noise',0,45,18],['slope',-2,3,1.2]], draw:drawLinear},
  {name:'Logistic Regression', short:'Logistic', category:'Supervised learning', summary:'Maps a weighted feature score to a class probability.', input:'Numeric features and binary labels.', process:'Fit weights that maximize class likelihood.', output:'A probability and a threshold-based class.', formula:'p = 1 / (1 + e⁻ᶻ)', use:'Default risk, churn, fraud, and conversion.', controls:[['threshold',20,80,50],['steepness',1,12,6]], draw:drawLogistic},
  {name:'Decision Tree', short:'Tree', category:'Supervised learning', summary:'Splits the feature space into rule-based regions.', input:'Features and labels or target values.', process:'Choose splits that reduce impurity or error.', output:'A leaf prediction reached through rules.', formula:'best split = max information gain', use:'Explainable classification and regression.', controls:[['depth',1,4,3]], draw:drawTree},
  {name:'Random Forest', short:'Forest', category:'Ensemble learning', summary:'Combines diverse decision trees trained on sampled data.', input:'Features and labels or target values.', process:'Bootstrap data, randomize features, and train many trees.', output:'A majority vote or average prediction.', formula:'prediction = aggregate(tree₁ … treeₙ)', use:'Robust structured-data prediction.', controls:[['trees',3,15,9]], draw:drawForest},
  {name:'K-Nearest Neighbors', short:'KNN', category:'Supervised learning', summary:'Predicts from the labels or values of nearby observations.', input:'Stored examples and a new query point.', process:'Measure distance and select the k closest examples.', output:'A local majority class or average value.', formula:'ŷ = vote or mean of Nₖ(x)', use:'Simple classification, recommendation, similarity search.', controls:[['neighbors',1,9,5]], draw:drawKNN},
  {name:'Support Vector Machine', short:'SVM', category:'Supervised learning', summary:'Finds a separating boundary with the widest possible margin.', input:'Features and class labels.', process:'Use support vectors to maximize the margin.', output:'A class based on the side of the boundary.', formula:'maximize margin = 2 / ||w||', use:'Text, image, and medium-sized classification.', controls:[['margin',30,100,62]], draw:drawSVM},
  {name:'K-Means Clustering', short:'K-Means', category:'Unsupervised learning', summary:'Partitions observations around movable cluster centroids.', input:'Unlabelled numeric observations.', process:'Assign points to centroids, then recompute centroid positions.', output:'A cluster label for each observation.', formula:'min Σ ||xᵢ - μcᵢ||²', use:'Segmentation, compression, and pattern discovery.', controls:[['clusters',2,5,3],['iteration',0,8,5]], draw:drawKMeans},
  {name:'Principal Component Analysis', short:'PCA', category:'Unsupervised learning', summary:'Rotates data onto directions that preserve the most variance.', input:'Correlated numeric features.', process:'Find covariance eigenvectors ordered by explained variance.', output:'Lower-dimensional principal-component coordinates.', formula:'Z = XW', use:'Visualization, compression, and noise reduction.', controls:[['projection',0,100,70]], draw:drawPCA},
  {name:'Gradient Boosting', short:'Boosting', category:'Ensemble learning', summary:'Adds weak models sequentially to correct earlier residual errors.', input:'Features and labels or continuous targets.', process:'Fit each new learner to current residuals.', output:'A weighted sum of sequential learners.', formula:'Fₘ(x) = Fₘ₋₁(x) + ηhₘ(x)', use:'High-performance structured-data modeling.', controls:[['rounds',1,8,5],['learningRate',10,100,45]], draw:drawBoosting},
  {name:'Neural Networks', short:'Neural Net', category:'Supervised or unsupervised learning', summary:'Learns layered nonlinear transformations through connected units.', input:'Feature vectors, images, sequences, or embeddings.', process:'Forward-propagate activations and backpropagate errors.', output:'Probabilities, values, embeddings, or generated signals.', formula:'aˡ = σ(Wˡaˡ⁻¹ + bˡ)', use:'Vision, language, speech, and complex nonlinear tasks.', controls:[['inputA',0,100,70],['inputB',0,100,35]], draw:drawNeural},
  {name:'Naive Bayes', short:'Naive Bayes', category:'Supervised learning', summary:'Predicts class probabilities using feature independence assumption.', input:'Numeric or categorical features and class labels.', process:'Calculate posterior probability from prior and likelihood.', output:'A probability distribution over classes.', formula:'P(y|x) ∝ P(x|y)P(y)', use:'Text classification, spam filtering, and sentiment analysis.', controls:[['smooth',0,20,2]], draw:drawNaiveBayes},
  {name:'DBSCAN', short:'DBSCAN', category:'Unsupervised learning', summary:'Groups points that are closely packed together into dense regions.', input:'Unlabelled numeric observations.', process:'Expand clusters from core points based on density.', output:'Cluster labels including noise points.', formula:'density = pts / (ε * minPts)', use:'Anomaly detection, spatial clustering, and arbitrary-shaped clusters.', controls:[['eps',10,100,45],['minPts',2,10,5]], draw:drawDBSCAN},
  {name:'Hierarchical Clustering', short:'Hierarchical', category:'Unsupervised learning', summary:'Builds a hierarchy of clusters using distance metrics.', input:'Unlabelled numeric observations.', process:'Merge closest clusters iteratively (agglomerative).', output:'A dendrogram showing cluster hierarchy.', formula:'distance = min or max or avg linkage', use:'Taxonomy, document clustering, and multi-scale analysis.', controls:[['linkage',0,2,1]], draw:drawHierarchical}
];

let current = 0;
let values = {};
let phase = 1;
let animationId = null;

// Debounce function for resize events
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function init() {
  const nav = document.getElementById('algorithmNav');
  const map = document.getElementById('learningMap');
  algorithms.forEach((a, i) => {
    const b = document.createElement('button'); b.className = 'nav-button';
    b.innerHTML = `<span>${String(i+1).padStart(2,'0')}</span>${a.short}`;
    b.onclick = () => load(i); 
    b.setAttribute('aria-label', `Algorithm ${i+1}: ${a.name}`);
    nav.appendChild(b);
    const li = document.createElement('li');
    li.textContent = a.name;
    li.setAttribute('data-index', i);
    li.setAttribute('aria-label', `Step ${i+1}: ${a.name}`);
    li.style.cursor = 'pointer';
    li.onclick = () => load(i);
    li.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); load(i); } };
    li.tabIndex = 0;
    map.appendChild(li);
  });
  document.getElementById('previousButton').onclick = () => load((current - 1 + algorithms.length) % algorithms.length);
  document.getElementById('nextButton').onclick = () => load((current + 1) % algorithms.length);
  document.getElementById('resetButton').onclick = () => load(current);
  document.getElementById('animateButton').onclick = animate;

  // Debounced resize for performance
  window.addEventListener('resize', debounce(render, 100));

  window.addEventListener('keydown', (e) => {
    // Let native controls (range sliders, etc.) handle their own arrow/Home/End behavior
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); load((current - 1 + algorithms.length) % algorithms.length); }
    if (e.key === 'ArrowRight') { e.preventDefault(); load((current + 1) % algorithms.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); load((current - 1 + algorithms.length) % algorithms.length); }
    if (e.key === 'ArrowDown') { e.preventDefault(); load((current + 1) % algorithms.length); }
    if (e.key === 'Home') { e.preventDefault(); load(0); }
    if (e.key === 'End') { e.preventDefault(); load(algorithms.length - 1); }
  });
  
  // Clean up on page unload
  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(animationId);
  });
  
  load(0);
}

function load(index) {
  cancelAnimationFrame(animationId); current = index; phase = 1; values = {};
  const a = algorithms[index];
  ['algorithmTitle','algorithmCategory','algorithmSummary','algorithmInput','algorithmProcess','algorithmOutput','algorithmFormula','algorithmUse'].forEach(id => {
    const key = id.replace('algorithm','').toLowerCase();
    const prop = key === 'title' ? 'name' : key;
    document.getElementById(id).textContent = a[prop];
  });
  document.getElementById('stepLabel').textContent = `Step ${index+1} of ${algorithms.length}`;
  document.getElementById('canvasCaption').textContent = `Now showing ${a.name}. Adjust the controls or animate the learning process.`;
  [...document.querySelectorAll('.nav-button')].forEach((b,i)=>{
    b.classList.toggle('active',i===index);
    b.setAttribute('aria-current', i===index ? 'true' : 'false');
  });
  [...document.querySelectorAll('.learning-map li')].forEach((li,i)=>{
    li.classList.toggle('active',i===index);
    li.setAttribute('aria-current', i===index ? 'true' : 'false');
  });
  const controls = document.getElementById('controls'); controls.innerHTML='';
  a.controls.forEach(([key,min,max,val]) => {
    values[key]=val;
    const wrap=document.createElement('div'); wrap.className='control';
    wrap.innerHTML=`<div class="control-row"><label>${label(key)}</label><output>${val}</output></div><input type="range" min="${min}" max="${max}" value="${val}" data-key="${key}">`;
    const input=wrap.querySelector('input'), output=wrap.querySelector('output');
    input.oninput=e=>{values[key]=Number(e.target.value);output.textContent=e.target.value;render();};
    controls.appendChild(wrap);
  });
  render();
}

function label(s){return s.replace(/([A-Z])/g,' $1').replace(/^\s*/,'').replace(/^./,m=>m.toUpperCase());}
function animate(){
  cancelAnimationFrame(animationId); const start=performance.now();
  function tick(t){phase=Math.min(1,(t-start)/1600);render();if(phase<1)animationId=requestAnimationFrame(tick);}
  phase=0; animationId=requestAnimationFrame(tick);
}
function render(){
  if (!canvas || !ctx) return;
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  
  const targetWidth = Math.round(rect.width * dpr);
  const targetHeight = Math.round(rect.height * dpr);
  
  // Only resize if dimensions changed
  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  }
  
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  algorithms[current].draw(rect.width, rect.height);
}
function clear(w,h){ctx.clearRect(0,0,w,h);ctx.fillStyle=palette.bg;ctx.fillRect(0,0,w,h);ctx.strokeStyle=palette.grid;ctx.lineWidth=1;for(let x=30;x<w;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=30;y<h;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}}
function axes(w,h){ctx.strokeStyle=palette.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(65,25);ctx.lineTo(65,h-50);ctx.lineTo(w-30,h-50);ctx.stroke()}
function point(x,y,color,r=6){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function text(t,x,y,size=14,color=palette.muted,align='left'){ctx.fillStyle=color;ctx.font=`700 ${size}px system-ui`;ctx.textAlign=align;ctx.fillText(t,x,y)}
function seeded(i){const x=Math.sin(i*999.17)*43758.5453;return x-Math.floor(x)}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath()}

function drawLinear(w,h){clear(w,h);axes(w,h);const n=22, slope=values.slope, noise=values.noise;let pts=[];for(let i=0;i<n;i++){const x=85+i*(w-140)/(n-1), base=h-80-(i/(n-1))*(h-180)*(.55+slope*.14), y=base+(seeded(i)-.5)*noise*2;pts.push([x,y]);point(x,y,palette.blue)}ctx.strokeStyle=palette.teal;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(80,h-80);ctx.lineTo(w-45,h-80-(h-180)*(.55+slope*.14)*phase);ctx.stroke();pts.forEach(([x,y],i)=>{const py=h-80-((x-85)/(w-140))*(h-180)*(.55+slope*.14)*phase;ctx.strokeStyle='rgba(255,123,139,.45)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,py);ctx.stroke()});text('observations',w-160,45,13,palette.blue);text('best-fit line',w-160,67,13,palette.teal)}
function drawLogistic(w,h){clear(w,h);axes(w,h);const k=values.steepness/38*phase, threshold=values.threshold/100;for(let i=0;i<28;i++){const x=90+i*(w-155)/27,p=1/(1+Math.exp(-k*(i-13.5))),cls=seeded(i+8)<p;point(x,cls?h-105:h-260,cls?palette.teal:palette.red,6)}ctx.strokeStyle=palette.warm;ctx.lineWidth=5;ctx.beginPath();for(let x=75;x<w-35;x+=3){const z=(x-(w/2))*k/12,y=h-65-(1/(1+Math.exp(-z)))*(h-150);x===75?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke();const ty=h-65-threshold*(h-150);ctx.setLineDash([7,6]);ctx.strokeStyle=palette.muted;ctx.beginPath();ctx.moveTo(65,ty);ctx.lineTo(w-30*phase,ty);ctx.stroke();ctx.setLineDash([]);text(`threshold ${(threshold).toFixed(2)}`,75,ty-8)}
function drawTree(w,h){clear(w,h);const depth=values.depth;function node(x,y,labelText,color=palette.blue){ctx.fillStyle=color;ctx.strokeStyle=palette.text;ctx.lineWidth=1.5;roundRect(x-48,y-20,96,40,10);ctx.fill();ctx.stroke();text(labelText,x,y+5,12,'#07111f','center')}function edge(x1,y1,x2,y2){ctx.strokeStyle=palette.line;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x1,y1+20);ctx.lineTo(x2,y2-20);ctx.stroke()}node(w/2,55,'income > 50k?');let levels=[[w/2,55]];for(let d=1;d<=depth*phase;d++){const count=2**d, y=55+d*(h-120)/depth, next=[];for(let i=0;i<count;i++){const x=(i+.5)*w/count;const p=levels[d-1][Math.floor(i/2)];edge(p[0],p[1],x,y);node(x,y,d===depth?(i%2?'approve':'review'):`split ${d}.${i+1}`,d===depth?(i%2?palette.teal:palette.warm):palette.blue);next.push([x,y])}levels.push(next)}}
function drawForest(w,h){clear(w,h);const n=values.trees, cols=Math.min(n,7), rows=Math.ceil(n/cols), rowHeight=rows>1?Math.min(130,(h-165)/(rows-1)):130;for(let i=0;i<n;i++){const row=Math.floor(i/cols),col=i%cols,x=55+col*(w-110)/(cols-1||1),y=65+row*rowHeight;ctx.strokeStyle=palette.line;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y+10);ctx.lineTo(x-18,y+40);ctx.moveTo(x,y+10);ctx.lineTo(x+18,y+40);ctx.stroke();point(x,y,palette.blue,10);point(x-18,y+44,i%3?palette.teal:palette.red,7);point(x+18,y+44,i%2?palette.teal:palette.red,7)}const vote=Math.round(n*.67);ctx.fillStyle='rgba(98,214,197,.1)';ctx.fillRect(55,h-105,w-110,55);text(`${vote} of ${n} trees vote for class A`,w/2,h-70,20,palette.teal,'center')}
function drawKNN(w,h){clear(w,h);axes(w,h);const query=[w*.56,h*.48], pts=[];for(let i=0;i<24;i++){const cls=i<12, cx=cls?w*.32:w*.72, cy=cls?h*.62:h*.35, x=cx+(seeded(i)-.5)*w*.26,y=cy+(seeded(i+50)-.5)*h*.32;pts.push({x,y,cls,d:Math.hypot(x-query[0],y-query[1])});point(x,y,cls?palette.teal:palette.red)}pts.sort((a,b)=>a.d-b.d);const k=Math.max(1,values.neighbors), radius=pts[Math.min(k-1,pts.length-1)].d;ctx.strokeStyle=palette.warm;ctx.setLineDash([8,6]);ctx.lineWidth=3;ctx.beginPath();ctx.arc(query[0],query[1],radius,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);point(query[0],query[1],palette.warm,10);const a=pts.slice(0,k).filter(p=>p.cls).length;text(`nearest vote ${a} vs ${k-a}`,query[0],query[1]-radius-12,15,palette.text,'center')}
function drawSVM(w,h){clear(w,h);axes(w,h);for(let i=0;i<24;i++){const cls=i<12,x=95+(i%12)*(w-190)/11,y=cls?h*.68-(i%4)*18:h*.32+(i%4)*18;point(x,y,cls?palette.teal:palette.red,6)}const m=values.margin/100*(h/2);ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-.28);ctx.strokeStyle=palette.text;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(-w*.42,0);ctx.lineTo(w*.42,0);ctx.stroke();ctx.setLineDash([8,7]);ctx.strokeStyle=palette.muted;[-m,m].forEach(y=>{ctx.beginPath();ctx.moveTo(-w*.42,y);ctx.lineTo(w*.42,y);ctx.stroke()});ctx.restore();text('maximum-margin boundary',w/2,45,15,palette.text,'center')}
function drawKMeans(w,h){clear(w,h);axes(w,h);const k=values.clusters, colors=[palette.teal,palette.blue,palette.warm,palette.red,'#bd8cff'];const centers=[];for(let c=0;c<k;c++)centers.push([100+(c+.5)*(w-170)/k,110+(c%2)*(h-230)]);for(let i=0;i<40;i++){const c=i%k, progress=values.iteration/8*phase,tx=centers[c][0],ty=centers[c][1],sx=80+seeded(i)* (w-150),sy=70+seeded(i+90)*(h-150),x=sx+(tx+(seeded(i+3)-.5)*120-sx)*progress,y=sy+(ty+(seeded(i+9)-.5)*105-sy)*progress;point(x,y,colors[c],5)}centers.forEach((c,i)=>{text('×',c[0],c[1]+10,32,colors[i],'center')});text('assignment and centroid update',w/2,40,15,palette.text,'center')}
function drawPCA(w,h){clear(w,h);axes(w,h);const angle=-.52, proj=values.projection/100;ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle);for(let i=0;i<30;i++){const x=(seeded(i)-.5)*w*.62,y=(seeded(i+30)-.5)*h*.13;point(x,y,palette.blue,5)}ctx.restore();ctx.save();ctx.translate(w/2,h/2);ctx.rotate(angle);ctx.strokeStyle=palette.teal;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(-w*.38,0);ctx.lineTo(w*.38*phase,0);ctx.stroke();ctx.strokeStyle=palette.warm;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-h*.24*phase);ctx.lineTo(0,h*.24*phase);ctx.stroke();ctx.restore();ctx.fillStyle='rgba(98,214,197,.08)';ctx.fillRect(65,h-75,(w-100)*proj*phase,18);text(`variance retained ${Math.round(values.projection*phase)}%`,70,h-88)}
function drawBoosting(w,h){clear(w,h);axes(w,h);const rounds=Math.max(1,values.rounds), lr=values.learningRate/100;const pts=[];for(let i=0;i<20;i++){const x=85+i*(w-145)/19,y=h-95-(Math.sin(i*.55)*.24+.45+i*.014)*(h-180)+(seeded(i)-.5)*35;pts.push([x,y]);point(x,y,palette.blue,5)}const effectiveRounds=Math.min(rounds, Math.floor(rounds*phase));for(let r=0;r<effectiveRounds;r++){ctx.strokeStyle=`rgba(255,191,105,${.18+.65*(r+1)/rounds})`;ctx.lineWidth=2+r*.5;ctx.beginPath();pts.forEach(([x,y],i)=>{const pred=h-95-(.42+i*.016+Math.sin(i*.5)*(r/rounds)*.20*lr*phase)*(h-180);i?ctx.lineTo(x,pred):ctx.moveTo(x,pred)});ctx.stroke()}text(`${rounds} sequential learners`,w/2,42,16,palette.warm,'center')}
function drawNeural(w,h){clear(w,h);const layers=[[.14,[.36,.64]],[.42,[.22,.5,.78]],[.7,[.28,.5,.72]],[.9,[.5]]], acts=[values.inputA/100,values.inputB/100];layers.forEach((layer,li)=>{if(li){const prev=layers[li-1];prev[1].forEach((py,pi)=>layer[1].forEach((y,yi)=>{ctx.strokeStyle=`rgba(122,162,255,${.12+.35*phase})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(prev[0]*w,py*h);ctx.lineTo(layer[0]*w,y*h);ctx.stroke()}))}layer[1].forEach((y,i)=>{let a=li===0?acts[i]:(.3+.7*Math.abs(Math.sin((li+1)*(i+1)+acts[0]*2+acts[1])));ctx.fillStyle=`rgba(98,214,197,${.25+.75*a*phase})`;ctx.strokeStyle=palette.text;ctx.lineWidth=2;ctx.beginPath();ctx.arc(layer[0]*w,y*h,17,0,Math.PI*2);ctx.fill();ctx.stroke();text(a.toFixed(2),layer[0]*w,y*h+5,10,palette.text,'center')})});text('input',w*.14,48,14,palette.muted,'center');text('hidden layers',w*.56,48,14,palette.muted,'center');text('output',w*.9,48,14,palette.muted,'center')}
function drawNaiveBayes(w,h){clear(w,h);axes(w,h);const n=20, smooth=values.smooth/10;const classColors=[palette.red,palette.teal];const pts=[];for(let i=0;i<n;i++){const cls=i<n/2?0:1, x=95+(i%10)*(w-190)/9, y=cls?h*.45:h*.75;pts.push({x,y,cls});point(x,y,classColors[cls],6)}const gauss=[];for(let c=0;c<2;c++){const classPts=pts.filter(p=>p.cls===c);const meanX=classPts.reduce((s,p)=>s+p.x,0)/classPts.length;gauss.push({mean:meanX,sd:(w-170)/15+smooth*18,color:classColors[c]})}ctx.lineWidth=3;gauss.forEach(g=>{ctx.strokeStyle=g.color;ctx.beginPath();for(let x=75;x<w-35;x+=2){const z=(x-g.mean)/g.sd,y=h-80-Math.exp(-z*z/2)*(h-150)*0.35*phase;x===75?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()});text(`Gaussian likelihood, smoothing α=${smooth.toFixed(1)}`,w/2,45,15,palette.text,'center')}
function drawDBSCAN(w,h){
  clear(w,h);axes(w,h);
  const eps=values.eps/100*(w/5), minPts=values.minPts, colors=[palette.teal,palette.blue,palette.warm,palette.red,'#bd8cff'];
  const pts=[];
  for(let i=0;i<35;i++){const x=80+seeded(i)*(w-160), y=80+seeded(i+77)*(h-160);pts.push({x,y,cluster:null,visited:false,core:false})}
  for(let i=0;i<pts.length;i++){const p=pts[i];p.neighbors=pts.filter(q=>Math.hypot(p.x-q.x,p.y-q.y)<eps).length;p.core=p.neighbors>=minPts}
  let clusterId=0;
  for(let i=0;i<pts.length;i++){
    if(pts[i].visited||!pts[i].core)continue;
    const cluster=[i];pts[i].cluster=clusterId;pts[i].visited=true;
    for(let j=0;j<cluster.length;j++){
      const idx=cluster[j];
      if(!pts[idx].core)continue;
      pts.filter(q=>!q.visited&&Math.hypot(pts[idx].x-q.x,pts[idx].y-q.y)<eps).forEach(q=>{q.cluster=clusterId;q.visited=true;cluster.push(pts.indexOf(q))})
    }
    clusterId++
  }
  const noiseCount=pts.filter(p=>p.cluster===null).length;
  pts.forEach(p=>{
    const isNoise=p.cluster===null;
    point(p.x,p.y,isNoise?palette.muted:colors[p.cluster%colors.length],isNoise?4:5)
  });
  text(`ε=${eps.toFixed(0)} minPts=${minPts}${noiseCount?` · ${noiseCount} noise pts`:''}`,w/2,45,14,palette.muted,'center')
}
function drawHierarchical(w,h){
  clear(w,h);axes(w,h);
  const n=25, linkage=values.linkage, colors=[palette.teal,palette.blue,palette.warm,palette.red,'#bd8cff'];
  const pts=[];
  for(let i=0;i<n;i++){pts.push({x:85+seeded(i)*(w-170),y:85+seeded(i+33)*(h-170)})}
  function linkDistance(c1,c2){
    let best=linkage===1?0:Infinity, sum=0, count=0;
    for(const p of c1.points){
      for(const q of c2.points){
        const d=Math.hypot(p.x-q.x,p.y-q.y);
        if(linkage===0&&d<best)best=d;
        if(linkage===1&&d>best)best=d;
        sum+=d;count++;
      }
    }
    return linkage===2?sum/count:best;
  }
  function merge(i,j){
    const c1=active[i], c2=active[j];
    const node={points:[...c1.points,...c2.points],centroid:{x:(c1.centroid.x+c2.centroid.x)/2,y:(c1.centroid.y+c2.centroid.y)/2},left:c1,right:c2};
    active.splice(j,1);active.splice(i,1);active.push(node);
  }
  let active=pts.map(p=>({points:[p],centroid:p}));
  while(active.length>1){
    let minDist=Infinity, idx1=0, idx2=1;
    for(let i=0;i<active.length;i++){
      for(let j=i+1;j<active.length;j++){
        const d=linkDistance(active[i],active[j]);
        if(d<minDist){minDist=d;idx1=i;idx2=j}
      }
    }
    merge(idx1,idx2);
  }
  const root=active[0], treeHeight=h-140, spacing=treeHeight/(n-1);
  function drawDendrogram(c,y,colorIdx=0){
    if(!c)return;
    if(!c.left&&!c.right){
      ctx.fillStyle=colors[colorIdx%colors.length];ctx.beginPath();ctx.arc(c.centroid.x,y,4,0,Math.PI*2);ctx.fill()
    }else{
      const leftY=y+spacing*phase, rightY=y+spacing*phase;
      ctx.strokeStyle=colors[colorIdx%colors.length];ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(c.centroid.x,y);ctx.lineTo(c.left.centroid.x,leftY);ctx.lineTo(c.right.centroid.x,rightY);ctx.stroke();
      drawDendrogram(c.left,leftY,colorIdx+1);drawDendrogram(c.right,rightY,colorIdx+1)
    }
  }
  if(root)drawDendrogram(root,80);
  text(`linkage type: ${['single','complete','average'][linkage]}`,w/2,45,14,palette.muted,'center')
}

init();
