(()=>{'use strict';
const $=id=>document.getElementById(id);
const PIECE_TYPES={K:'king',Q:'queen',R:'rook',B:'bishop',N:'knight',P:'pawn',k:'king',q:'queen',r:'rook',b:'bishop',n:'knight',p:'pawn'};
const PIECE_NAMES={K:'белый король',Q:'белый ферзь',R:'белая ладья',B:'белый слон',N:'белый конь',P:'белая пешка',k:'чёрный король',q:'чёрный ферзь',r:'чёрная ладья',b:'чёрный слон',n:'чёрный конь',p:'чёрная пешка'};
const CHANNELS={top:'Top rated',bullet:'Bullet',blitz:'Blitz',rapid:'Rapid',classical:'Classical'};
const FILES='abcdefgh';
const select=$('channel'),boardHost=$('board');
let controller=null,reconnectTimer=null,requestId=0,currentGame=null,currentChannel='blitz';
function parseFen(fen){
 const rows=String(fen||'').trim().split(/\s+/)[0].split('/');
 if(rows.length!==8)throw new Error('Invalid FEN');
 const board=Array(64).fill(null);
 rows.forEach((row,rowIndex)=>{
  let file=0;
  for(const char of row){
   if(/[1-8]/.test(char)){file+=Number(char);continue;}
   if(!PIECE_TYPES[char]||file>7)continue;
   board[(7-rowIndex)*8+file]=char;file++;
  }
  if(file!==8)throw new Error('Invalid FEN rank');
 });
 return board;
}
function squareIndex(square){
 if(!/^[a-h][1-8]$/.test(square||''))return null;
 return (Number(square[1])-1)*8+FILES.indexOf(square[0]);
}
function visibleSquares(orientation){
 const result=[];
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
  const file=orientation==='black'?7-col:col;
  const rank=orientation==='black'?row:7-row;
  result.push(rank*8+file);
 }
 return result;
}
function renderBoard(){
 boardHost.replaceChildren();
 const orientation=currentGame?.orientation||'white';
 let pieces=Array(64).fill(null);
 if(currentGame?.fen){try{pieces=parseFen(currentGame.fen)}catch(error){console.warn(error)}}
 const move=currentGame?.lastMove||'';
 const from=squareIndex(move.slice(0,2)),to=squareIndex(move.slice(2,4));
 for(const index of visibleSquares(orientation)){
  const file=index%8,rank=Math.floor(index/8),piece=pieces[index];
  const square=document.createElement('div');
  square.className='square '+((file+rank)%2===0?'dark':'light');
  square.setAttribute('role','gridcell');
  square.setAttribute('aria-label',FILES[file]+(rank+1)+(piece?', '+PIECE_NAMES[piece]:''));
  if(index===from)square.classList.add('last-from');
  if(index===to)square.classList.add('last-to');
  if(piece){
   const glyph=document.createElement('span');
   glyph.className='piece '+PIECE_TYPES[piece]+' '+(piece===piece.toUpperCase()?'white':'black');
   glyph.setAttribute('aria-hidden','true');square.append(glyph);
  }
  if(file===(orientation==='black'?7:0)){
   const coord=document.createElement('span');coord.className='coord rank';coord.textContent=String(rank+1);square.append(coord);
  }
  if(rank===(orientation==='black'?7:0)){
   const coord=document.createElement('span');coord.className='coord file';coord.textContent=FILES[file];square.append(coord);
  }
  boardHost.append(square);
 }
}
function formatClock(seconds){
 const safe=Math.max(0,Math.floor(seconds||0));
 const h=Math.floor(safe/3600),m=Math.floor((safe%3600)/60),s=safe%60;
 return h?String(h)+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'):String(m)+':'+String(s).padStart(2,'0');
}
function playerName(player){
 if(!player?.user)return'Unknown player';
 return (player.user.title?player.user.title+' ':'')+(player.user.name||player.user.id||'Lichess player');
}
function paintPlayer(id,player,color,active,clockText){
 const card=$(id);
 card.className='player-card '+color;
 card.querySelector('.player-marker').className='player-marker '+color;
 card.querySelector('.player-name').textContent=player?playerName(player):'Ожидаем партию';
 card.querySelector('.player-rating').textContent=player?(player.rating?String(player.rating)+' рейтинг':'Lichess player'):'Lichess TV';
 const clock=card.querySelector('.clock');
 clock.textContent=clockText||'--:--';clock.classList.toggle('running',!!active);
}
function renderPlayers(){
 if(!currentGame){paintPlayer('player-top',null,'black',false);paintPlayer('player-bottom',null,'white',false);return}
 const white=currentGame.players.find(p=>p.color==='white')||null;
 const black=currentGame.players.find(p=>p.color==='black')||null;
 const topColor=currentGame.orientation==='black'?'white':'black';
 const top=topColor==='white'?white:black,bottom=topColor==='white'?black:white;
 const topActive=currentGame.turn===topColor,bottomActive=currentGame.turn===(topColor==='white'?'black':'white');
 paintPlayer('player-top',top,topColor,topActive);
 paintPlayer('player-bottom',bottom,topColor==='white'?'black':'white',bottomActive);
 renderClocks();
}
function renderClocks(){
 if(!currentGame)return;
 const elapsed=Math.max(0,(Date.now()-currentGame.clockUpdatedAt)/1000);
 const whiteTime=Math.max(0,currentGame.wc-(currentGame.turn==='white'?elapsed:0));
 const blackTime=Math.max(0,currentGame.bc-(currentGame.turn==='black'?elapsed:0));
 const white=currentGame.players.find(p=>p.color==='white')||null;
 const black=currentGame.players.find(p=>p.color==='black')||null;
 const topColor=currentGame.orientation==='black'?'white':'black';
 const top=topColor==='white'?white:black,bottom=topColor==='white'?black:white;
 const topTime=topColor==='white'?whiteTime:blackTime,bottomTime=topColor==='white'?blackTime:whiteTime;
 const topActive=currentGame.turn===topColor,bottomActive=currentGame.turn===(topColor==='white'?'black':'white');
 paintPlayer('player-top',top,topColor,topActive,formatClock(topTime));
 paintPlayer('player-bottom',bottom,topColor==='white'?'black':'white',bottomActive,formatClock(bottomTime));
}
function setConnection(message,state){
 $('connection-status').textContent=message;
 $('connection-dot').className='connection-dot'+(state?' '+state:'');
 $('live-dot').className='live-dot'+(state==='live'?' is-live':'');
 $('live-label').textContent=state==='live'?'LIVE':state==='error'?'OFFLINE':'CONNECTING';
}
function clearGame(){
 currentGame=null;renderBoard();renderPlayers();
 $('game-id').textContent='Ожидаем данные трансляции';
 $('open-lichess').href=currentChannel==='top'?'https://lichess.org/tv':'https://lichess.org/tv/'+currentChannel;
}
function setFeatured(data){
 if(!data||!data.fen||!Array.isArray(data.players))return;
 const white=data.players.find(p=>p.color==='white')||{color:'white',seconds:0};
 const black=data.players.find(p=>p.color==='black')||{color:'black',seconds:0};
 currentGame={
  id:data.id||'',orientation:data.orientation==='black'?'black':'white',players:[white,black],
  fen:data.fen,lastMove:'',turn:(data.fen.split(/\s+/)[1]==='b'?'black':'white'),
  wc:Number(white.seconds)||0,bc:Number(black.seconds)||0,clockUpdatedAt:Date.now()
 };
 $('game-id').textContent=currentGame.id?'Game '+currentGame.id:'Live game';
 $('open-lichess').href=currentGame.id?'https://lichess.org/'+encodeURIComponent(currentGame.id):'https://lichess.org/tv/'+currentChannel;
 renderBoard();renderPlayers();setConnection('Трансляция подключена','live');
}
function setPosition(data){
 if(!currentGame||!data?.fen)return;
 currentGame.fen=data.fen;currentGame.lastMove=data.lm||'';
 currentGame.turn=data.fen.split(/\s+/)[1]==='b'?'black':'white';
 if(Number.isFinite(data.wc))currentGame.wc=data.wc;
 if(Number.isFinite(data.bc))currentGame.bc=data.bc;
 currentGame.clockUpdatedAt=Date.now();
 renderBoard();renderClocks();
}
function handleMessage(message){
 if(!message||!message.d)return;
 if(message.t==='featured')setFeatured(message.d);
 else if(message.t==='fen')setPosition(message.d);
}
function feedUrl(channel){
 return channel==='top'?'https://lichess.org/api/tv/feed':'https://lichess.org/api/tv/'+encodeURIComponent(channel)+'/feed';
}
function scheduleReconnect(id,delay){
 clearTimeout(reconnectTimer);
 reconnectTimer=setTimeout(()=>{if(id===requestId)startFeed()},delay);
}
async function startFeed(){
 if(controller)controller.abort();
 clearTimeout(reconnectTimer);
 const id=++requestId,channel=select.value in CHANNELS?select.value:'top';
 currentChannel=channel;
 $('channel-title').textContent=CHANNELS[channel];
 $('open-lichess').href=channel==='top'?'https://lichess.org/tv':'https://lichess.org/tv/'+channel;
 clearGame();setConnection('Подключаемся к Lichess…','');
 controller=new AbortController();
 try{
  const response=await fetch(feedUrl(channel),{
   method:'GET',headers:{Accept:'application/x-ndjson'},cache:'no-store',signal:controller.signal
  });
  if(!response.ok)throw new Error('HTTP '+response.status);
  if(!response.body)throw new Error('Потоковая передача недоступна в этом браузере');
  const reader=response.body.getReader(),decoder=new TextDecoder();
  let buffer='';
  while(id===requestId){
   const part=await reader.read();
   if(part.done)break;
   buffer+=decoder.decode(part.value,{stream:true});
   let newline;
   while((newline=buffer.indexOf('\n'))!==-1){
    const line=buffer.slice(0,newline).trim();buffer=buffer.slice(newline+1);
    if(!line)continue;
    try{handleMessage(JSON.parse(line))}catch(error){console.warn('Invalid Lichess TV message',error)}
   }
  }
  buffer+=decoder.decode();
  if(buffer.trim()&&id===requestId){try{handleMessage(JSON.parse(buffer.trim()))}catch(error){console.warn(error)}}
  if(id===requestId)scheduleReconnect(id,4000);
 }catch(error){
  if(error.name==='AbortError'||id!==requestId)return;
  console.error('Lichess TV feed error:',error);
  setConnection('Не удалось подключиться. Повторяем через несколько секунд.','error');
  scheduleReconnect(id,8000);
 }
}
select.addEventListener('change',startFeed);
window.addEventListener('beforeunload',()=>{if(controller)controller.abort();clearTimeout(reconnectTimer)});
renderBoard();renderPlayers();startFeed();
window.setInterval(renderClocks,250);
})();