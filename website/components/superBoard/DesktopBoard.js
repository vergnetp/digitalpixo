import React, { Component } from "react";
import PropTypes from "prop-types";
import Button from 'react-bootstrap/Button';
import Chessboard from "chessboardjsx";
import { Score } from './Score';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faUserGraduate, faLaptopCode, faRedoAlt, faPlus, faRandom, faChevronCircleRight, faChevronCircleLeft } from '@fortawesome/free-solid-svg-icons'
import ana from './analyze.svg'
import BlackKing from './BlackKing.png'
import WhiteKing from './WhiteKing.png'
import { Row, Col, Card, Navbar, Nav } from 'react-bootstrap'

export class DesktopBoard extends Component {
  static propTypes = { children: PropTypes.func };

  state = { boardOrientation: this.props.orientation }

  flipBoard() { var flip = (c) => { return (c === 'white' ? 'black' : 'white') }; var color = this.state.boardOrientation ? flip(this.state.boardOrientation) : flip(this.props.boardOrientation); this.setState({ boardOrientation: color }) }

  print(h) {
    var msg = ''
    h.forEach((el) => { msg = msg + el.from + el.to + ' ' })
    return msg;
  }

  renderMessage() {
    return (
      <Row className="my-2 ">


        <div className="btn btn-sm small d-inline-block align-middle">
          {

            this.props.message ?
              this.props.message :
              ((this.props.nextTurn === 'w') ?
                <span><img alt='white king' src={WhiteKing} style={{ width: '14px', height: '14px', marginRight: '4px', marginBottom: '-2px' }} />White to play</span> :
                <span><img alt='black king' src={BlackKing} style={{ width: '14px', height: '14px', marginRight: '4px', marginBottom: '-2px' }} />Black to play</span>)

          }
        </div>
        {(this.props.incorrectMove) ?
          <span>
            <Button size="sm" variant="success" onClick={this.props.revealMove} className="" >Show Move</Button>
            <Button size="sm" variant="dark" onClick={this.props.analysisRequested} className="ml-2" >Exit Course</Button>
          </span>
          : <span />}


      </Row>
    )
  }
  render() {
    let isMobile = window.matchMedia("only screen and (max-width: 800px)").matches;
    return (

      <Row className="small" >

        <Col md="7" className="mr-1" style={{ padding: '12px' }}>
          {isMobile ? <div className="mx-3">{this.renderMessage()}</div> : <span />}
          <Chessboard
            darkSquareStyle={{ backgroundColor: 'rgb(118,150,86)' }}
            lightSquareStyle={{ backgroundColor: 'rgb(238,238,210)' }}
            id="SuperBoard"
            calcWidth={(screen) => {
              if (isMobile) return (screen.screenWidth - 24);
              return screen.screenWidth / 3.3;
            }}
            transitionDuration={this.props.transitionDuration || 200}
            position={this.props.fen}
            orientation={this.state.boardOrientation}
            onDrop={({ sourceSquare, targetSquare }) => { this.props.handleHumanMove(sourceSquare, targetSquare) }}
            boardStyle={{
              borderRadius: "5px",
              boxShadow: `0 5px 15px rgba(0, 0, 0, 0.5)`
            }}
            squareStyles={this.props.squareStyles}
            onSquareClick={this.props.handleSquareClicked}
          />
        </Col>

        <Col xs style={{ padding: '12px' }}>
          <Card>
            {(this.props.mode === 'course') ?
              (
                <header className="card-header" style={{ backgroundColor: 'rgb(240,240,240)' }}>
                  <Row className="px-3">
                    {isMobile ? <span /> : <img className="rounded" src={this.props.picture || '/pics/teacher.png'} alt="Teacher" style={{ height: '96px', width: '96px' }} />}

                    <div style={{ height: '96px', fontWeight: '0.5em' }}>
                      <hgroup className="speech-bubble ">
                        {this.props.course ?
                          <span>
                            <p style={{ marginBottom: '0px' }}>Course: {this.props.course}</p>
                            <p style={{ margin: 0 }}>
                              {this.props.chapter}:
                              {this.props.video ?
                                <span className="App-link-button text-primary ml-1" onClick={this.props.toggleVideo}>{this.props.description}</span>
                                :
                                <span className="ml-1">{this.props.description}</span>
                              }
                            </p>
                            <p style={{ margin: 0 }}>Line: {this.props.line}/{this.props.nbLines} ({this.props.nbMoves} moves)</p>
                          </span>
                          :
                          <p style={{ margin: 0 }} >Practice with me!</p>
                        }
                      </hgroup>
                    </div>
                  </Row>
                </header>
              ) : (
                <header className="card-header " style={{ backgroundColor: 'rgb(240,240,240)' }}>
                  <Row className="px-3">
                    {(this.props.mode === 'computer') ?
                      <img src="/pics/computer.png" alt="computer" style={{ height: '96px', width: '96px' }} /> : <img src={ana} alt="analyze" style={{ border: '1px solid lightgrey', height: '96px', width: '96px' }} />}
                    <div style={{ height: '96px', fontWeight: '0.5em' }}>
                      <hgroup className="speech-bubble">
                        {(this.props.mode === 'computer') ? <p>Are you up to the challenge?</p> : <p>Self analysis</p>}
                      </hgroup>
                    </div>
                  </Row>
                </header>
              )}
            <div className="card-content" style={{ paddingTop: '0.6rem' }}>
              <div className="content" style={{ minHeight: '300px' }}>
                <div>
                  <Score mode={this.props.mode} showScore={this.props.showScore} toggleShowScore={this.props.toggleShowScore} forceComputer={this.props.forceComputer} history={this.props.history.slice(0, this.props.navIndex)} depth={this.props.depth} key={this.print(this.props.history.slice(0, this.props.navIndex)) + this.props.depth} />

                  <hr style={{ backgroundColor: 'rgb(235,235,235)', margin: '1em' }} />
                  <Row className="mx-3 xb-3">
                    {this.props.history.map((el, i) =>
                      (i === (this.props.navIndex - 1)) ?
                        <div className="" style={{ position: 'relative', marginLeft: '4px', whiteSpace: 'pre', backgroundColor: 'yellow', fontWeight: 'bolder' }}>{((i % 2 === 0) ? (Math.ceil(i / 2 + 0.01)) + '. ' : '') + el.san + ' '}</div>
                        : <div className="" style={{ position: 'relative', marginLeft: '4px', whiteSpace: 'pre' }}>{((i % 2 === 0) ? (Math.ceil(i / 2 + 0.01)) + '. ' : '') + el.san + ' '}</div>
                    )
                    }
                  </Row>

                </div>
                <hr style={{ backgroundColor: 'rgb(235,235,235)', margin: '1em' }} />
                <div className="mx-3 xb-3">{this.props.comments.map((el, i) => <p style={{ marginLeft: '4px' }}>{el}</p>)}</div>
              </div>
            </div>
            {!isMobile ?
              <Card.Footer style={{ backgroundColor: 'white' }}>
                {this.renderMessage()}
              </Card.Footer> : <span />}

            <Card.Footer className="py-0 px-3 " style={{ backgroundColor: 'rgb(240,240,240)', }}>
              <Navbar className="px-0">
                <Nav >

                  <Nav.Item>
                    <FontAwesomeIcon title='go back one move' className='iconBut' onClick={this.props.goBack} icon={faChevronCircleLeft} />
                  </Nav.Item>
                  <Nav.Item>
                    <FontAwesomeIcon title='play' className='iconBut' onClick={this.props.goForward} icon={faChevronCircleRight} />
                  </Nav.Item>
                  <Nav.Item>
                    <FontAwesomeIcon title='Flip Board' className='iconBut' onClick={this.flipBoard.bind(this)} icon={faRandom} />
                  </Nav.Item>
                  <Nav.Item>
                    <FontAwesomeIcon title='New Line' className='iconBut' onClick={this.props.changeLine} icon={faPlus} />
                  </Nav.Item>
                  <Nav.Item>
                    <FontAwesomeIcon title='Reset' className='iconBut' onClick={this.props.reset} icon={faRedoAlt} />
                  </Nav.Item>

                </Nav>
                <Nav className="justify-content-end" style={{ width: "100%", marginRight: '1em' }}>

                  <Nav.Item>
                    {(this.props.mode === 'analysis') ? <span style={{ display: 'none' }} /> : <img alt='analyze' style={{ width: '24px', height: '24px', cursor: 'pointer' }} title='Analyze' className='piconBut' onClick={this.props.analysisRequested} src={ana} />}
                  </Nav.Item>
                  <Nav.Item>
                    {(this.props.mode === 'course') ? <span style={{ display: 'none' }} /> : <FontAwesomeIcon title='Course' className='iconBut' onClick={this.props.courseRequested} icon={faUserGraduate} />}
                  </Nav.Item>
                  <Nav.Item>
                    {(this.props.mode === 'computer') ? <span style={{ display: 'none' }} /> : <FontAwesomeIcon title='Finish vs Computer' className='iconBut' onClick={this.props.computerRequested} icon={faLaptopCode} />}
                  </Nav.Item>

                </Nav>
              </Navbar>

            </Card.Footer>
          </Card>

        </Col>

      </Row>)
  }
}
