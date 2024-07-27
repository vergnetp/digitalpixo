export const Portfolio=props=>(
    <section id="portfolio" className="portfolio section">
    <div className="container section-title" data-aos="fade-up">
      <h2>Example</h2>
      <p>
        This shows how a picture in Chinese would look like, once translated to English 
      </p>
    </div>
    <div className="container">
      <div
        className="isotope-layout"
        data-default-filter="*"
        data-layout="masonry"
        data-sort="original-order"
      >
        <div className="row" style={{"margin-top":"-30px"}}>
            <div className="col-md-3"></div>
            <div className="col-md-6">
         <div
          className="row  isotope-container"
          data-aos="fade-up"
          data-aos-delay={200}
        >
            
          <div className="col-md-5 p-3 portfolio-item isotope-item filter-app">
            <img
              src="assets/img/portfolio/Chinese.jpg"
              //width="300"
              className="img-fluid mx-auto d-block"
              alt=""
            />
            <div className="portfolio-info">
              <h4>Chinese</h4>
              <p>This is the original picture, in Chinese</p>
              <a
                href="assets/img/portfolio/Chinese.jpg"
                title="Chinese Picture"
                data-gallery="portfolio-gallery-app"
                className="glightbox preview-link"
              >
                <i className="bi bi-zoom-in" />
              </a>
              <a
                href="assets/img/portfolio/Chinese.jpg"
                title="More Details"
                className="details-link"
              >
                <i className="bi bi-link-45deg" />
              </a>
            </div>
          </div>
         <div className="col-md-2"></div>
          <div className="col-md-5 p-3 portfolio-item isotope-item filter-product">
            <img
              src="assets/img/portfolio/English.jpg"
              //width="300"
              className="img-fluid mx-auto d-block"
              alt=""
            />
            <div className="portfolio-info">
              <h4>English</h4>
              <p>This is the translated picture</p>
              <a
                href="assets/img/portfolio/English.jpg"
                title="English Picture"
                data-gallery="portfolio-gallery-product"
                className="glightbox preview-link"
              >
                <i className="bi bi-zoom-in" />
              </a>
              <a
                href="assets/img/portfolio/English.jpg"
                title="More Details"
                className="details-link"
              >
                <i className="bi bi-link-45deg" />
              </a>
            </div>
          </div>      
          </div>
          </div>
          <div className="col-md-3"></div>
        </div>
      </div>
    </div>
  </section>
)