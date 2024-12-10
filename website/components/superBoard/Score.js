import React, { Component } from "react";
import {Button} from 'react-bootstrap'
import PropTypes from "prop-types";
import { Engine } from './engine';
import { Game } from './game';
import { Row } from 'react-bootstrap'
export class Score extends Component {
    static propTypes = { children: PropTypes.func };
    state = { score: null, depth: null, bestLine: null }
    static engine = null
    componentDidMount() {
        if (this.props.history.length === 0) return;
        if (!Score.engine) Score.engine = new Engine();
        this.engine = Score.engine
        this.engine.requestScore(this.props.history, this.props.depth)
        this.engine.onScoreReady = ({ score, depth,type, bestLine }) => {
            var color = this.props.history[this.props.history.length - 1].color;
            var game = new Game();
            game.loadFromHistory(this.props.history);
            var words = bestLine.split(' ');
            var sans = words.map(word => { var move = game.makeChessMove(null, null, word); if (move) return move.san; return '' })
            var startMove = Math.ceil(this.props.history.length / 2 + 0.01)
            bestLine = (color === 'b') ? '' : startMove + ' .. ';
            sans.forEach((san, i) => bestLine = bestLine + (((i + ((color === 'w') ? 1 : 0)) % 2 === 0) ? (Math.ceil(i / 2 + startMove)) + '. ' : '') + san + ' ')
            this.setState({ score: score * ((color === 'w' ? -1 : 1)), type:type,depth: depth, bestLine: bestLine })
        }
    }
    componentWillUnmount() {
        if (this.state.score) this.engine.quit();
    }
    render() {
        return (
            <div>
                <Row className="mx-3">
                    <label style={{ marginLeft: '1px',marginBottom:'0px' }} className="checkbox is-size-7" onClick={this.props.toggleShowScore}>
                        <input type="checkbox" style={{ width: '10px', height: '10px', marginRight: '4px' }} checked={this.props.showScore} />
                        Show Score
                </label>
                
                </Row>
                {
                    (this.state.score !== null) && this.props.showScore ?
                        <Row className="mx-3" >


                            <div className="has-background-success-light" style={{ paddingTop: '4px' ,paddingBottom: '4px' }}>
                                <strong>{this.state.type==='cp'?(this.state.score > 0 ? '+' + this.state.score : this.state.score):'Mate in '+Math.abs(this.state.score*100)+' for '+(this.state.score<0?'Black':'White')}</strong>
                            </div>
                            <div style={{ padding: '4px', margingLeft: '4px' }}>(depth: {this.state.depth})</div>
                            <div style={{ padding: '4px', margingLeft: '4px', marginRight: '4px',overflow: 'hidden' }} title={this.state.bestLine}>{this.state.bestLine.substring(0, 30) + '...'}</div>
                           {this.props.mode!=='course'? <span onClick={this.props.forceComputer} style={{ cursor: 'pointer' }} className=" btn-dark btn-sm  btn ">Play it</span>:<span/>}
                        </Row>
                        : this.props.showScore ? <Row className="mx-3" > <div style={{ padding: '4px' }}>&nbsp;</div></Row> : <div />
                }
            </div>
        );
    }

}