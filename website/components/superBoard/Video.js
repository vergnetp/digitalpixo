import React, { Component } from "react";
import { Modal, Button } from 'react-bootstrap'

/**
 * @param {bool} show
 * @param {string} video
 * @param {string} title
 * @param onClose {*} callback
 */
export class Video extends Component {

    constructor(props) {
        super(props);
        this.state = {}
    }

    close = () => {
       this.props.onClose()        
    }


    render() {
        var src = (this.props.video.slice(0, 4) === 'http' || this.props.video.slice(0,1)==='/') ? this.props.video : 'https://www.youtube.com/embed/' + this.props.video;
        return (
            <Modal show={this.props.show} onHide={this.close.bind()}>
                <Modal.Header closeButton>
                    <Modal.Title>{this.props.title}</Modal.Title>
                </Modal.Header>
                <Modal.Body>
                    <div className="content">
                        <div className="video-responsive">
                            <iframe
                                width="100%"                               
                                height="480"
                                src={src}
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                title="Embedded video"
                            />
                        </div>
                    </div>
                </Modal.Body>
                <Modal.Footer className="modal-card-foot">
                    <Button onClick={this.close.bind()} variant='dark'>Close</Button>
                </Modal.Footer>
            </Modal>
        )
    }

}