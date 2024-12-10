export class Engine{
    
constructor(){
    this.onMoveReady=({from,to,promotion})=>{}
    this.onScoreReady=({score,depth,type,bestLine})=>{}
    var wasmSupported = false;//typeof WebAssembly === 'object' && WebAssembly.validate(Uint8Array.of(0x0, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00));
        this.stockfish=new Worker(wasmSupported ? 'stockfish.wasm.js' : 'stockfish.js'); //Engine.stockfish
    this.stockfish.onmessage = event=> {      
    let line;
    if (event && typeof event === "object") {
        line = event.data;
    } else {
        line = event;
    } 
    
    let match = line.match(/^bestmove ([a-h][1-8])([a-h][1-8])([qrbn])?/);
    if(match){
        this.onMoveReady({from:match[1],to:match[2],promotion:[match[3]]});
    }      
    
    if ((match = line.match(/^info .*\bdepth (\d+) .*\bscore (\w+) (-?\d+) (\w+) (-?\d+) .*pv (.*) (bmc|$)/))) {        
        //console.log(match)
        let depth=match[1]
        let score = parseInt(match[3], 10)/100;  
        let bestLine=match[6]     
        this.onScoreReady({depth:depth,type:match[2],score:score,bestLine:bestLine})
    }
    };
    this.stockfish.postMessage("uci")  
  }

get_moves=(history)=> {
    let moves = "";       
    for (let i = 0; i < history.length; ++i) {
    let move = history[i];
    moves +=
        " " + move.from + move.to + (move.promotion ? move.promotion : "");
    }
    return moves;
}
requestBestMove(history=[],depth=16){
    var moves=this.get_moves(history);
    this.stockfish.postMessage("position startpos moves" + moves);
    this.stockfish.postMessage("go depth "+depth);
    //console.log('engine moves requested',moves)//
    //todo multiply score by this.game.turn() === "w" ? 1 : -1
}

requestScore(history,depth=16){
    this.requestBestMove(history,depth);
}   

quit(){
    this.stockfish.postMessage("quit")
}

}