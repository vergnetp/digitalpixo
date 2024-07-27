const PricingCard=({title, price, offer, features=[], crossed=[], buttonid='',stripekey=''})=>(
    <div className="pricing-item">
    <h3>{title}</h3>
    <h4>
      <sup>$</sup>{price}<span> / {offer}</span>
    </h4>
    <ul>
        {features.map((f,i)=>(
      <li className={((crossed[i])?'na':'')}>
        <i className={"bi bi-"+((crossed[i])?'x':'check')} />{" "}
        <span>{f}</span>
      </li>
        ))}     
    </ul>   
    
    <stripe-buy-button
  buy-button-id={buttonid}
  publishable-key={stripekey}
>
</stripe-buy-button>
    
  </div>
)


export const Pricing=()=>{
    const stripe_key="sk_test_REDACTED_ROTATED"
    const features=["Text Translation","Text Document Translation","Picture Translation","Priority Support","Priority Processing on the server"]
    return (
    <section id="pricing" className="pricing section light-background">
    <div className="container section-title" data-aos="fade-up">
      <h2>Pricing</h2>
      <p>
        Find the pack that suits you most
      </p>
    </div>
    <div className="container">
      <div className="row gy-4">
        <div className="col-lg-4" data-aos="zoom-in" data-aos-delay={100}>
            <PricingCard title="Entry Pack" price={10} offer="100 translations"
            features={features} crossed={[false,false,false,true,true]}
            buttonid="buy_btn_1PXkPWDcUdtWKvTZhIgD95Wi" 
            stripekey={stripe_key}/> 
        </div>
        <div className="col-lg-4" data-aos="zoom-in" data-aos-delay={200}>
        <PricingCard title="Pro Pack" price={100} offer="2,000 translations"
            features={features} crossed={[false,false,false,false,true]}
            buttonid="buy_btn_1PXkaNDcUdtWKvTZ1MEFOiaB"
            stripekey={stripe_key}/>  
        </div>
        <div className="col-lg-4" data-aos="zoom-in" data-aos-delay={300}>
        <PricingCard title="Business Pack" price={500} offer="20,000 translations"
            features={features} crossed={[false,false,false,false,false]}
            buttonid="buy_btn_1PXkUQDcUdtWKvTZWCsT7Pwb"
            stripekey={stripe_key}/>  
        </div>
      </div>
    </div>
  </section>
)}