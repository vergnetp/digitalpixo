export const Portfolio=props=>(
    <section id="portfolio" className="portfolio section">
    <div className="container section-title" data-aos="fade-up">
      <h2>Examples</h2>
      <p>
        This shows how pictures in Chinese, Russian or mixed languages would look like, once translated to English 
      </p>
    </div>
   {true&& <Example source='assets/img/portfolio/Amazon.jpg' result='assets/img/portfolio/Amazon_Result.jpg' />}
    <div className="my-3">
      &nbsp;</div>
    <Example source='assets/img/portfolio/Chinese.jpg' result='assets/img/portfolio/Chinese_Result.jpg' />
    
<div className="mt-3">
   &nbsp;</div>
   {true&& <Example className="mt-3" source='assets/img/portfolio/Russian.jpg' result='assets/img/portfolio/Russian_Result.jpg' />}
 
  </section>
)

const Example=({source,result})=>(
  <div className="container">
  <div
    className="isotope-layout"
    data-default-filter="*"
    data-layout="masonry"
    data-sort="original-order"
  >
    <div className="row" style={{"margin-top":"-30px"}}>
        <div className="col-md-2"></div>
        <div className="col-md-8">
     <div
      className="row  isotope-container"
      data-aos="fade-up"
      data-aos-delay={200}
    >
        
      <div className="col  portfolio-item isotope-item filter-app">
        <img
          src={source}
          width="300"
          className="img-fluid mx-auto d-block"
          alt=""
        />
        <div className="portfolio-info">
          <h4>Chinese</h4>
          <p>This is the original picture</p>
          <a
            href={source}
            title="Chinese Picture"
            data-gallery="portfolio-gallery-app"
            className="glightbox preview-link"
          >
            <i className="bi bi-zoom-in" />
          </a>
          <a
            href={source}
            title="More Details"
            className="details-link"
          >
            <i className="bi bi-link-45deg" />
          </a>
        </div>
      </div>
     
      <div className="col  portfolio-item isotope-item filter-product">
        <img
          src={result}
          width="300"
          className="img-fluid mx-auto d-block"
          alt=""
        />
        <div className="portfolio-info">
          <h4>English</h4>
          <p>This is the translated picture</p>
          <a
            href={result}
            title="English Picture"
            data-gallery="portfolio-gallery-product"
            className="glightbox preview-link"
          >
            <i className="bi bi-zoom-in" />
          </a>
          <a
            href={result}
            title="More Details"
            className="details-link"
          >
            <i className="bi bi-link-45deg" />
          </a>
        </div>
      </div>      
      </div>
      </div>
      <div className="col-md-2"></div>
    </div>
  </div>
</div>
)