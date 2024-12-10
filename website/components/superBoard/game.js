import Chess from "chess.js";

export class Game{
    constructor(fen=null){
      this.chess=fen?new Chess(fen):new Chess();  
    }
    loadFromHistory(history){
        this.reset()        
        history.forEach(el=>this.makeChessMove(null,null,el.san))
    }
    loadFromMove(san){
        this.undoChessMove();
        var move=this.makeChessMove(null,null,san);
        return move;
    }

    makeChessMove(from,to,san=null){
        var move=san?this.chess.move(san, {sloppy: true}):this.chess.move({from:from,to:to,promotion:'q'}, {sloppy: true});
        if(!move){return null;}
        var history=this.chess.history({verbose:true})
        move=history[history.length-1];
        return move;
    }
    undoChessMove(){
        this.chess.undo()
    }
    getFen(){
        return this.chess.fen();
    }
    getHistory(){
        return this.chess.history({verbose:true})
    }
    reset(){
        this.chess=new Chess();
    }
}
