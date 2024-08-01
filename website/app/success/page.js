'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import * as server from '../../server'
import {useFunction} from '../../server'

const Loading= () => (
    <>
        <section />
        <section className="section">
            <div className="container section-title pb-0" data-aos="fade-up">
                <h2>Please wait</h2>
                <div className="my-3 alert alert-warning">
                    Loading...
                </div >
            </div>
        </section>
    </>
)

const Error = ({ errMsg }) => (
    <>
        <section />
        <section className="section">
            <div className="container section-title pb-0" data-aos="fade-up">
                <h2>Error</h2>
                <div className="my-3 alert alert-danger">
                    {errMsg}
                </div >
            </div>
        </section>
    </>
)
const Paid = ({ api_key }) => (
    <>
        <section />
        <section className="section">
            <div className="container section-title pb-0" data-aos="fade-up">
                <h2>You Secret Key</h2>
                <div className="my-3">
                    <p className='mt-2'>Please find below your key, to be kept in a secure location.</p>
                    <p className='mt-2'>It was also sent to the email you populated during checkout. </p>
                    <p className='mt-3 alert alert-success'>
                        API Key: {api_key}
                    </p>
                    <p className='mt-3'>You can read the <Link href="/instructions">instructions</Link> for guidance on how to use it in a request to our service.</p>
                    <p className='mt-2'>Alternatively, you can <Link href={"/trial?key="+api_key}>use it</Link> in this website.</p>
                </div >
            </div>
        </section>
    </>
)

const Pending = ({ email }) => (
    <>
        <section />
        <section className="section">
            <div className="container section-title pb-0" data-aos="fade-up">
                <h2>Payment Pending</h2>
                <div className="my-3">
                    <p>
                        We will send an email to {email} as soon as the payment is cleared.
                    </p>
                    <p>
                        You can also refresh this page to check the status.
                    </p>
                </div >
            </div>
        </section>
    </>
)
const Success = () => {
    const [api,setApi]=useState(null)
    const {data, error, loading, launch}=useFunction(async()=>{
        const id = location.search.replace('?session_id=', '') 
        console.log('function called')     
        let session=await server.getSession(id)
        console.log(session)
        setApi(session.api_key)
        return session
    })
    useEffect(() => {
      launch() 
      
    }, [])
    if (loading||(!error&&!data)) return <Loading/>
    if (error ) { return <Error errMsg={error+''} /> }
    if (api||(data?.payment_status && data?.payment_status == 'paid')) {
        return (<Paid api_key={api} />)
    }
    else {
        <Pending email={data?.customer_details?.email} />
    }
}

export default Success