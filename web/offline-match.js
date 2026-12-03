/* Deterministic catalogue filtering; all included genres are required, any excluded genre rejects a title. */
function offlineMatch(books,{include=[],exclude=[]}={}){
  return books.filter(b=>include.every(g=>(b.genres||[]).includes(g))&&!exclude.some(g=>(b.genres||[]).includes(g)))
    .map(b=>({bookId:b.id,reason:(b.genres||[]).join(' · '),caveat:''}));
}
if(typeof module!=='undefined')module.exports=offlineMatch;
