import { useState } from "react";
import { Modal, Button, Container } from 'react-bootstrap';
import * as server from '../../../server'
import { Scores } from './Stats'
import { GetUser } from '../../../login'

export const EndCourse = props => {
    const user = GetUser()

    const fetchedStats = server.fetch('getStatsReport', { uid: user.uid }, 0, false)
    if (fetchedStats.data && fetchedStats.data[props.teacher] && fetchedStats.data[props.teacher].courses[props.course]) {
        var res = {}
        res[`Line ${props.line}`] = fetchedStats.data[props.teacher].courses[props.course].chapters[props.chapter].lines[props.line] || {}
        res[props.chapter] = fetchedStats.data[props.teacher].courses[props.course].chapters[props.chapter] || {}
        res[props.course] = fetchedStats.data[props.teacher].courses[props.course] || {}
    }

    return (
        <Modal show={props.show} onHide={() => props.onClose()}>
            <Modal.Header closeButton>
                <Modal.Title className="modal-card-title">End of Line {props.line}</Modal.Title>
            </Modal.Header>
            <Modal.Body >
                <div className="content small">
                    {fetchedStats.data && fetchedStats.data[props.teacher] && fetchedStats.data[props.teacher].courses[props.course] ?
                        <div>
                            <Scores title={`Line ${props.line}`} selected={props.line} scores={res} onSelect={() => { }} />

                            <hr />

                            <Scores title={`Entire ${props.course} course`} selected={props.chapter} scores={fetchedStats.data[props.teacher].courses[props.course].chapters || {}} onSelect={() => { }} />


                        </div> : <span />}
                   
                </div>
            </Modal.Body>
            <Modal.Footer >
                <Button onClick={() => props.onClose()} variant='dark'>Close</Button>
            </Modal.Footer>
        </Modal>
    )
}