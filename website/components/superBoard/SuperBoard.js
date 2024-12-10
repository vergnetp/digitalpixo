import React, { Component } from "react";
//import PropTypes from "prop-types";
import { Game } from "./game";
import { Engine } from "./engine";
import { DesktopBoard } from "./DesktopBoard";
import { EndCourse } from "./EndCourse";
import { Video } from "./Video";

export class SuperBoard extends Component {
  //static propTypes = { children: PropTypes.func };

  resetState = () => {
    return {
      fen: "start",
      history: [],
      message: "Your turn..",
      comments: [],
      courseIndex: 0,
      navIndex: 0,
      incorrectMove: false,
      mode: "course", //or computer or analysis
      clickedSquare: null,
      squareStyles: {},
      log: "",
      showEndCourse: false,
      nbSuccesses: 0,
      showVideo: false,
      stats: {},
    };
  };

  state = this.resetState();
  game = new Game(this.props.fen);
  engine = new Engine();

  log(msg) {
    console.log(msg);
    this.setState({ log: this.state.log + msg + "\n" });
  }

  getPgnMove() {
    if (this.state.courseIndex >= this.props.moves.length) return null;
    return this.props.moves[this.state.courseIndex];
  }

  requirePgnValidity() {
    return (
      this.state.courseIndex < this.props.moves.length &&
      this.state.mode === "course"
    );
  }

  updateState(index, history, automate = true) {
    var courseIndex = this.state.courseIndex;
    if (this.state.mode === "course") {
      if (index === this.props.moves.length && this.state.mode === "course") {
        this.onEndPgnReached();
        return;
      }
      courseIndex = index;
    }
    //alert('check '+courseIndex+' , '+index)
    this.setState(
      { navIndex: index, courseIndex: courseIndex, history: history },
      () => {
        if (automate && this.state.mode !== "analysis") this.forceMove();
      }
    );
  }
  onEndPgnReached() {
    var score = Math.ceil((this.state.nbSuccesses / this.getNbMoves()) * 100);
    this.props.updateStats(
      this.props.course,
      this.props.chapter,
      this.props.line,
      score
    );
    setTimeout(
      () => this.setState({ message: "End of this line", showEndCourse: true }),
      1000
    );
  }

  isOpponentTurn() {
    if (!this.props.orientation) return false;
    if (this.props.orientation.length === 0) return false;
    return this.getNextTurn() !== this.props.orientation[0];
  }

  displayMove(fen, history) {
    this.setState({
      fen: fen,
      squareStyles: squareStyling({
        clickedSquare: this.state.clickedSquare,
        history: history,
      }),
      incorrectMove: false,
    });
    var audio = new Audio("chess_move.wav");
    setTimeout(
      () => audio.play(),
      this.props.transitionDuration ? this.props.transitionDuration : 200
    );
  }

  displayComment(comment, turn, san = "") {
    var moveIndex = Math.ceil(
      (this.state.history.length + 1) / 2 + (turn === "w" ? 0.1 : 0)
    );
    var newComment =
      comment && comment !== ""
        ? moveIndex + ". " + (turn === "b" ? ".. " : "") + san + ": " + comment
        : "";
    if (turn !== this.props.orientation[0]) {
      var prevComment = this.state.comments[0];
      this.setState({ comments: [prevComment, newComment] });
    } else {
      this.setState({ comments: [newComment] });
    }
  }

  displayTurnInvite() {
    //this.setState({message:'Your turn'})
  }

  clearMessage() {
    this.setState({ message: "" });
  }
  clearComment() {
    this.setState({ comments: [] });
  }

  onPgnInvalid(san) {
    this.setState({
      message: san + " is not the expected move",
      incorrectMove: true,
    });
  }

  onPgnValid(san) {
    // todo increment successfull moves
    this.setState({
      message: "Correct!",
      nbSuccesses: this.state.nbSuccesses + 1,
    });
  }

  onIllegalMove(from, to, san = null) {
    this.setState({
      message: (san ? san : from + to) + " is illegal",
      clickedSquare: null,
    });
  }

  onIllegalPgn(san = null) {
    this.setState({
      message:
        "The PGN of this line is corrupt as " +
        san +
        " is illegal. Aborting this line...",
      clickedSquare: null,
    });
    //todo report to server
  }

  requestEngineMove() {
    if (this.state.mode === "course") {
      alert("not possible in course mode");
      return;
    }
    var moves = this.game.getHistory();
    this.engine.requestBestMove(moves, 16);
    this.log(
      "Engine to provide best move following " + this.engine.get_moves(moves)
    );
    this.engine.onMoveReady = this.onEngineMoveReceived.bind(this);
  }

  needAutomation() {
    return (
      this.isOpponentTurn() &&
      (this.requirePgnValidity || this.state.mode === "computer")
    );
  }

  componentDidMount() {
    this.forceMove();
  }

  handleHumanMove(from, to) {
    this.clearMessage();
    var humanMove = this.game.makeChessMove(from, to);
    if (!humanMove) {
      this.onIllegalMove(from, to);
      return;
    }
    if (this.requirePgnValidity()) {
      var pgnMove = this.getPgnMove();
      if (pgnMove) {
        //to make san consistent (e.g. Nge2->Ne2), we load into game:
        var ambiguousPgnMove = this.game.loadFromMove(pgnMove.move);
        if (!ambiguousPgnMove) {
          this.onIllegalPgn(pgnMove.move);
          return;
        }
        var isPgnValid = humanMove.san === ambiguousPgnMove.san;
        if (!isPgnValid) {
          this.game.undoChessMove();
          this.onPgnInvalid(humanMove.san);
          return;
        } else {
          this.onPgnValid(humanMove.san);
        }
        this.displayComment(pgnMove.comment, humanMove.color, humanMove.san);
      }
    } else {
      this.clearComment();
    }
    this.displayMove(this.game.getFen(), this.game.getHistory());
    this.updateState(this.state.navIndex + 1, this.game.getHistory());
  }

  handleSquareClicked = (square) => {
    var clickedSquare = this.state.clickedSquare;
    if (clickedSquare) {
      if (clickedSquare !== square) {
        this.handleHumanMove(clickedSquare, square);
      }
      this.setState({
        clickedSquare: null,
        squareStyles: squareStyling({
          clickedSquare: null,
          history: this.game.getHistory(),
        }),
      });
    } else {
      this.setState({
        clickedSquare: square,
        squareStyles: squareStyling({
          clickedSquare: square,
          history: this.game.getHistory(),
        }),
      });
    }
  };

  playPgnMove() {
    if (this.state.courseIndex < this.props.moves.length) {
      var pgnMove = this.getPgnMove();
      var san = pgnMove.move;
      var move = this.game.makeChessMove(null, null, san);
      if (!move) {
        this.onIllegalMove(null, null, san);
        return;
      }
      this.displayComment(pgnMove.comment, move.color, san);
      this.updateState(this.state.navIndex + 1, this.game.getHistory());
      this.displayMove(this.game.getFen(), this.game.getHistory());
      this.displayTurnInvite();
    }
  }

  handleAutomatedMove = () => {
    this.clearMessage();
    if (this.state.mode === "computer") {
      this.requestEngineMove();
    } else {
      this.playPgnMove();
    }
  };

  onEngineMoveReceived({ from, to, promotion }) {
    this.log("Engine said the best move is " + from + to + promotion);
    var move = this.game.makeChessMove(from, to);
    if (!move) {
      this.onIllegalMove(from, to);
      return;
    }
    this.updateState(this.state.navIndex + 1, this.game.getHistory());
    this.displayMove(this.game.getFen(), this.game.getHistory());
    this.displayTurnInvite();
  }

  revealMove() {
    this.clearMessage();
    this.handleAutomatedMove();
    this.setState({ inccorectMove: false });
  }

  forceMove() {
    if (this.isOpponentTurn())
      setTimeout(() => {
        this.handleAutomatedMove();
      }, 700);
  }

  reset() {
    this.game.reset();
    this.setState(this.resetState(), () => this.forceMove());
  }

  computerRequested() {
    this.setState({
      mode: "computer",
      comments: [],
      incorrectMove: false,
      message: "",
    });
    if (this.needAutomation) this.forceMove();
  }
  analysisRequested() {
    this.setState({ mode: "analysis", incorrectMove: false, message: "" });
  }
  courseRequested() {
    var courseIndex = this.state.courseIndex;
    this.setState({ mode: "course", message: "" }, () => {
      var history =
        courseIndex > 0 ? this.state.history.slice(0, courseIndex - 1) : [];
      this.game.loadFromHistory(history);
      this.clearMessage();
      this.displayMove(this.game.getFen(), this.game.getHistory());
      this.updateState(courseIndex - 1, history, true);
    });
  }

  goBack() {
    if (this.state.mode === "course") {
      if (this.state.navIndex > 0) {
        this.game.undoChessMove();
        this.clearMessage();
        this.clearComment();
        this.updateState(
          this.state.navIndex - 1,
          this.game.getHistory(),
          false
        );
        this.displayMove(this.game.getFen(), this.game.getHistory());
      }
    } else {
      if (this.state.navIndex >= 0) {
        this.game.undoChessMove();
        this.displayMove(this.game.getFen(), this.game.getHistory());
        var navIndex = this.state.navIndex - 1;
        this.setState({ navIndex: navIndex });
      }
    }
  }

  goForward() {
    if (this.state.mode === "course") {
      this.handleAutomatedMove();
    } else {
      if (this.state.navIndex < this.state.history.length) {
        var navIndex = this.state.navIndex;
        var move = this.state.history[navIndex];
        this.game.makeChessMove(null, null, move.san);
        this.displayMove(this.game.getFen(), this.game.getHistory());
        this.setState({ navIndex: navIndex + 1 });
      }
    }
  }

  getNbMoves() {
    if (!this.props.moves || this.props.moves.length === 0) return 0;
    return this.props.moves[this.props.moves.length - 1]
      ? this.props.moves[this.props.moves.length - 1].move_number -
          (this.props.moves[this.props.moves.length - 1].turn ===
            this.props.orientation[0] ||
          this.props.moves[this.props.moves.length - 1].turn === "b"
            ? 0
            : 1)
      : 0;
  }

  getNextTurn() {
    var h = this.game.getHistory();
    if (!h || h.length === 0) return "w";
    var lastMove = h[h.length - 1];
    return lastMove.color === "w" ? "b" : "w";
  }

  toggleVideo() {
    this.setState({ showVideo: !this.state.showVideo });
  }

  render() {
    return (
      <div>
        <Video
          title={`${this.props.chapter}: ${this.props.description}`}
          video={this.props.video}
          onClose={() => this.setState({ showVideo: false })}
          show={this.state.showVideo}
        />
        <EndCourse
          key={this.state.showEndCourse}
          teacher={this.props.teacher}
          course={this.props.course}
          chapter={this.props.chapter}
          line={this.props.line}
          nbMoves={this.getNbMoves()}
          nbSuccesses={this.state.nbSuccesses}
          onClose={() => this.setState({ showEndCourse: false })}
          show={this.state.showEndCourse}
        />
        <DesktopBoard
          course={this.props.course}
          picture={this.props.picture}
          chapter={this.props.chapter}
          line={this.props.line}
          nbLines={this.props.nbLines}
          description={this.props.description}
          history={this.state.history}
          nextTurn={this.getNextTurn()}
          depth={this.props.depth ? this.props.depth : 16}
          nbMoves={this.getNbMoves()}
          log={this.state.log}
          message={this.state.message}
          comments={this.state.comments}
          fen={
            this.props.fen && this.state.fen === "start"
              ? this.props.fen
              : this.state.fen
          }
          squareStyles={this.state.squareStyles}
          clickedSquare={this.state.clickedSquare}
          orientation={this.props.orientation}
          incorrectMove={this.state.incorrectMove}
          handleHumanMove={this.handleHumanMove.bind(this)}
          handleSquareClicked={this.handleSquareClicked.bind(this)}
          reset={this.reset.bind(this)}
          revealMove={this.revealMove.bind(this)}
          computerRequested={this.computerRequested.bind(this)}
          analysisRequested={this.analysisRequested.bind(this)}
          courseRequested={this.courseRequested.bind(this)}
          goBack={this.goBack.bind(this)}
          goForward={this.goForward.bind(this)}
          mode={this.state.mode}
          changeLine={this.props.changeLine}
          navIndex={this.state.navIndex}
          forceComputer={this.requestEngineMove.bind(this)}
          toggleShowScore={this.props.toggleShowScore}
          showScore={this.props.showScore}
          video={this.props.video}
          toggleVideo={this.toggleVideo.bind(this)}
          transitionDuration={this.props.transitionDuration}
        />
      </div>
    );
  }
}

const squareStyling = ({ clickedSquare, history }) => {
  history = history ? history : [];

  const sourceSquare = history.length && history[history.length - 1].from;
  const targetSquare = history.length && history[history.length - 1].to;

  return {
    [clickedSquare]: { backgroundColor: "rgba(255, 255, 0, 0.4)" },
    ...(history.length && {
      [sourceSquare]: {
        backgroundColor: "rgba(255, 255, 0, 0.4)",
      },
    }),
    ...(history.length && {
      [targetSquare]: {
        backgroundColor: "rgba(255, 255, 0, 0.4)",
      },
    }),
  };
};
