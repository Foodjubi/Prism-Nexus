// Independent feasibility model; never used by the production application.
// 100,000 paid turns per machine, plus all awarded free turns.
// Monetary units = hundredths, bet 100.00 credits = 10,000 units. Exact BigInt.
const N=100000;
const configs=[
 {rows:7,cols:7,weights:[298500,248750,159200,119400,79600,59700,19900,9950,5000],bases:[300,480,1200,1800,6000,12000,60000,120000],sizes:[[5,2],[6,3],[7,5],[8,8],[9,12],[10,20],[12,36],[15,80],[20,200],[30,500],[40,1000]],min:5},
 {rows:5,cols:6,weights:[217800,198000,178200,158400,138600,99000,10000],bases:[110,160,320,670,1600,3200],sizes:[[8,2],[9,3],[10,4],[11,6],[12,10],[15,24],[20,60],[25,200]],min:8}
];
function run(mode,seed){
 let state=seed>>>0;
 const rand=(n)=>{ const lim=4294967296-4294967296%n; let v; do {state^=state<<13;state^=state>>>17;state^=state<<5;v=state>>>0;}while(v>=lim);return v%n;};
 const cfg=configs[mode],{rows,cols,bases,weights,sizes,min}=cfg,L=rows*cols,S=bases.length;
 const pick=(w,total)=>{let r=rand(total);for(let i=0;i<w.length;i++){r-=w[i];if(r<0)return i;}throw Error('weights');};
 const draw=()=>pick(weights,1000000);
 const waved=[2,5,10,25,50,100,250,500,1000],waveW=[70000,20000,7000,2000,800,150,40,9,1];
 const adj=Array.from({length:L},(_,i)=>[i>=cols?i-cols:-1,i<L-cols?i+cols:-1,i%cols?i-1:-1,i%cols<cols-1?i+1:-1].filter(j=>j>=0));
 const table=bases.map(b=>Array.from({length:L+1},(_,n)=>{let factor=0;for(const [size,f] of sizes)if(n>=size)factor=f;return BigInt(b*factor/2);}));
 let spins=0,freeSpins=0,paidWins=0,paidBonus=0,positive=0,groupsTotal=0,cascadesTotal=0,bonusInFree=0,freeAwardsPotential=0,maxCascade=0,maxGroup=0,maxM=1n,maxWin=0n,paidGross=0n,scattersTotal=0,waveTurns=0,winningSpins=0,freeRetriggers=0,sessionMax=0;
 const outcomes=[];let total=0n;
 function spin(levels,free,carry){
  const grid=Array.from({length:L},draw);
  let reward=0n,cascades=0,scatters=0,base=0n;
  const wave=mode===1&&rand(10000)<1000;
  let fresh=0n;
  if(wave){waveTurns++;let count=1+pick([60,30,10],100);for(let i=0;i<count;i++)fresh+=BigInt(waved[pick(waveW,100000)]);}
  while(true){
   let groups=[];
   if(mode===0){
    const visited=new Uint8Array(L);
    for(let i=0;i<L;i++){const gem=grid[i];if(gem===S||visited[i])continue;
     const g=[i];visited[i]=1;
     for(let q=0;q<g.length;q++)for(const j of adj[g[q]])if(!visited[j]&&grid[j]===gem){visited[j]=1;g.push(j);}
     if(g.length>=min)groups.push(g);
    }
   }else{
    const by=Array.from({length:S},()=>[]);
    for(let i=0;i<L;i++)if(grid[i]<S)by[grid[i]].push(i);
    groups=by.filter(g=>g.length>=min);
   }
   if(!groups.length)break;
   if(++cascades>10000)throw Error('cascade guard');
   const removed=new Uint8Array(L);
   for(const g of groups){
    groupsTotal++;maxGroup=Math.max(maxGroup,g.length);
    const b=table[grid[g[0]]][g.length];base+=b;
    if(mode===0){let mult=0n;for(const i of g){if(levels[i])mult+=levels[i];}
      if(mult===0n)mult=1n;reward+=b*mult;maxM=mult>maxM?mult:maxM;
    }
    for(const i of g){removed[i]=1;if(mode===0){levels[i]=levels[i]?levels[i]*2n:2n;maxM=levels[i]>maxM?levels[i]:maxM;}}
   }
   for(let c=0;c<cols;c++){let t=rows-1;for(let r=rows-1;r>=0;r--){const i=r*cols+c;if(!removed[i])grid[(t--)*cols+c]=grid[i];}while(t>=0)grid[(t--)*cols+c]=draw();}
  }
  if(mode===1&&base>0n){const m=(free?carry:0n)+fresh;reward=base*(m||1n);if(m>maxM)maxM=m;carry=free?m:0n;}
  scatters=grid.filter(x=>x===S).length;
  const potential=mode===0?(scatters>=7?30:scatters>=3?10+(scatters-3)*5:0):scatters>=4?15:0;
  const award=mode===0?(free?0:potential):free?(scatters>=3?5:0):potential;
  if(free){freeSpins++;if(potential)bonusInFree++;freeAwardsPotential+=potential;if(award)freeRetriggers++;}
  else if(award)paidBonus++;
  spins++;scattersTotal+=scatters;cascadesTotal+=cascades;maxCascade=Math.max(maxCascade,cascades);if(reward>0n)winningSpins++;
  if(reward>maxWin)maxWin=reward;
  return {reward,award,carry};
 }
 for(let i=0;i<N;i++){
  const first=spin(Array(L).fill(0n),false,0n);
  if(first.reward>0n)paidWins++;
  paidGross+=first.reward;
  let sum=first.reward,rem=first.award,carry=0n,session=0;
  const levels=Array(L).fill(0n);
  while(rem>0){
   if(++session>10000)throw Error('session guard');
   const r=spin(levels,true,carry);
   carry=r.carry;sum+=r.reward;rem+=r.award-1;
  }
  sessionMax=Math.max(sessionMax,session);if(sum>10000n)positive++;
  outcomes.push(sum);total+=sum;
 }
 outcomes.sort((a,b)=>a<b?-1:a>b?1:0);
 const percent=(x,d)=>100*x/d;
 return {machine:mode+1,seed,paid:N,spins,freeSpins,paidBonus,paidBonusPct:percent(paidBonus,N),paidWinsPct:percent(paidWins,N),allWinsPct:percent(winningSpins,spins),positiveSessionPct:percent(positive,N),grossReturnPct:Number(total)/N/100,paidOnlyReturnPct:Number(paidGross)/N/100,avgCascades:cascadesTotal/spins,avgScatters:scattersTotal/spins,maxCascade,maxGroup,maxMultiplier:String(maxM),maxSingleWinBet:Number(maxWin)/10000,maxSessionWinBet:Number(outcomes.at(-1))/10000,p50Bet:Number(outcomes[Math.floor(N*.5)])/10000,p95Bet:Number(outcomes[Math.floor(N*.95)])/10000,p99Bet:Number(outcomes[Math.floor(N*.99)])/10000,freeRetriggers,freeBonusPotentialRate:freeSpins?bonusInFree/freeSpins:0,expectedFreeAwardIfM1Retrigger:freeSpins?freeAwardsPotential/freeSpins:0,maxFreeSessionSpins:sessionMax,waveRatePct:percent(waveTurns,spins),meanGroupCount:groupsTotal/spins};
}
console.log(JSON.stringify([run(0,20261229),run(1,20261230),run(0,42),run(1,43)],null,2));
