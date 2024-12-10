import React, { Component } from "react";
import {Modal,Button} from 'react-bootstrap';

/**
 * show, course, chapters, selection, onClose, onSave(selection)
 */
export class Chapters extends Component { 

    constructor(props) {        
        super(props);       
        this.state={all:false,selection:[]}
        this.handleClick=this.handleClick.bind();
    }

    close=()=>{this.props.onClose()}

    handleClick=i=>{
        var selection=this.state.selection;
        if(selection.includes(i)){
            selection.splice(selection.indexOf(i), 1)
        }
        else{
            selection=selection.concat([i])
        }
        if(selection.length===this.props.chapters.length) {
            this.setState({selection:selection,all:true})
        }
        else{
            this.setState({selection:selection,all:false})
        }
    }

    selectAll=()=>{
        var all=this.state.all;
        if(all){
            this.setState({all:false,selection:[]})
        }
        else{
            this.setState({all:true,selection:this.props.chapters.map((el,i)=>i)})
        }
    }

    componentDidMount(){   
        if(this.props.selection&&this.props.selection.length>0) {
            this.setState({all:false,selection:this.props.selection})
        }else{
            var selection=this.props.chapters.map((el,i)=>i)       
            this.setState({all:true,selection:selection})
        }       
    }

    render(){       
        return (
            <Modal scrollable show={this.props.show} onHide={this.close.bind()}>     
                <Modal.Header closeButton>
                <Modal.Title>{this.props.course?<span>Select chapters in the {this.props.course} course</span>:<span>Select a course first</span>}</Modal.Title>
                 </Modal.Header>
                <Modal.Body>
                <div className="content">
                    <ul style={{listStyleType:'none'}}>
                    <li>
                <label className="checkbox" onClick={this.selectAll.bind()}>
                <input type="checkbox" style={{marginRight:'12px'}} checked={this.state.all} />
                All
                </label></li>
                    {!this.props.chapters?<div/>:this.props.chapters.map((el,i)=>(
                        <li key={i}>
                <label className="checkbox">
                <input type="checkbox" style={{marginRight:'12px'}} checked={this.state.selection.includes(i)} onClick={()=>this.handleClick(i)} />
                {el.name}: {el.desc}
                </label></li>))
                }
                </ul>
                </div>
                </Modal.Body>
                <Modal.Footer>
                <Button onClick={this.close.bind()} variant='secondary'>Cancel</Button>
                <Button onClick={()=>this.props.onSave(this.state.selection)} variant='dark'>Save changes</Button>               
                </Modal.Footer>           
            </Modal>
        )
    }

}