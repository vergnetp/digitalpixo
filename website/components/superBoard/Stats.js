import {Badge} from 'react-bootstrap'

/**
 * 
 * @param {*} title the title (e.g. 'chapter1') 
 * @param {*} scores {'1':{avgScore:60,nbAttempts:3,maxScore:90}} maxScore is optional
 * @param {*} selected which item is selected (e.g. line '3'), to be highlighted (only relevant for chained scores)
 * @param {*} onSelect item=>{} (only relevant for chained scores)
 * @returns  
 */
 export const Scores = ({ title, scores, selected, onSelect = null }) => {

    return (
        <div>
            <h6 className="d-flex align-items-center mb-3"><i className="material-icons text-info mr-2">Your score - </i>{title}</h6>           
            {Object.keys(scores||{}).map((key, i) =>
                <div key={key + '_' + title}>
                    {scores[key]?
                    <div>
                        <div>
                            <small>{onSelect ? <span style={{ color: (key === selected ? 'black' : 'blue'), cursor: 'pointer' }} onClick={() => onSelect(key)} >{key}</span> : <span>Line {key}</span>}
                                <Badge className="float-right" variant="secondary">{scores[key].nbAttempts} {scores[key].nbAttempts > 1 ? 'tries' : 'try'}</Badge>
                                {scores[key].nbAttempts > 0 ? <Badge className="float-right mx-1" variant={scores[key].avgScore > 79 ? 'success' : (scores[key].avgScore > 49 ? 'warning' : 'danger')}>{`${parseInt(scores[key].avgScore) || 0}%`}</Badge> : <span />} </small>
                        </div>
                        <div className="progress mb-3" style={{ height: '5px' }}>
                            <div className="progress-bar bg-info" role="progressbar" style={{ width: `${parseInt(scores[key].avgScore) || 0}%` }} aria-valuenow={scores[key].avgScore || 0} aria-valuemin={0} aria-valuemax={100} />
                        </div>
                    </div>:<div/>}
                </div>
            )}
        </div>
    )
}
