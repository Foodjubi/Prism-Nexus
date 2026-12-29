import type {Cell,Grid,GravityMove} from "./types.ts";
const key=(r:number,c:number)=>r+","+c;
export function gravityPlan(grid:Grid,removed:Cell[],generate:()=>string,serial=0,ids?:string[][]){
 const rows=grid.length,cols=grid[0].length,remove=new Set(removed.map(c=>key(c.row,c.col)));
 const after:Grid=Array.from({length:rows},()=>Array(cols).fill(""));
 const nextIds:string[][]=Array.from({length:rows},()=>Array(cols).fill(""));
 const moves:GravityMove[]=[];
 for(let col=0;col<cols;col++){
   let target=rows-1;
   for(let row=rows-1;row>=0;row--){
    if(remove.has(key(row,col)))continue;
    const id=ids?.[row][col]??"initial-"+row+"-"+col;
    const symbol=grid[row][col];after[target][col]=symbol;nextIds[target][col]=id;
    moves.push({id,symbol,from:{row,col},to:{row:target,col},fresh:false});target--;
   }
   const missing=target+1;
   for(let row=0;row<missing;row++) {
    const symbol=generate(),id="new-"+serial+"-"+row+"-"+col;
    after[row][col]=symbol;nextIds[row][col]=id;
    moves.push({id,symbol,from:{row:row-missing,col},to:{row,col},fresh:true});
   }
 }
 return {after,moves,ids:nextIds};
}
