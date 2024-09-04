import { SmartImage } from "../smart/SmartImage";

export const ImageTranslationExample = ({ source, result }) => (
  <div className="container portfolio">
    <div
      className="isotope-layout"
      data-default-filter="*"
      data-layout="masonry"
      data-sort="original-order"
    >
      <div className="row" style={{ marginTop: "-30px" }}>
        <div className="col-md-2"></div>
        <div className="col-md-8">
          <div
            className="row  isotope-container"
            data-aos="fade-up"
            data-aos-delay={200}
          >
            <div className="col  portfolio-item isotope-item filter-app">
              <SmartImage
                loading="lazy"
                alt="Original Picture, in original language"
                src={source}
                width="300"
                className="img-fluid mx-auto d-block"
              />
              <div className="portfolio-info">
                <h3 style={{fontSize: '18px',fontWeight: '600'}}>Original</h3>
                <p>This is the original picture</p>
                <a
                  href={source}
                  title="Original Picture"
                  data-gallery="portfolio-gallery-app"
                  className="glightbox preview-link"
                >
                  <i className="bi bi-zoom-in" />
                </a>
                <a href={source} title="More Details" className="details-link">
                  <i className="bi bi-link-45deg" />
                </a>
              </div>
            </div>

            <div className="col  portfolio-item isotope-item filter-product">
              <SmartImage
                loading="lazy"
                src={result}
                width="300"
                className="img-fluid mx-auto d-block"
                alt="Translated Picture, in Target language"
              />
              <div className="portfolio-info">
              <h3 style={{fontSize: '18px',fontWeight: '600'}}>Translated</h3>
                <p>This is the translated picture</p>
                <a
                  href={result}
                  title="Translated Picture"
                  data-gallery="portfolio-gallery-product"
                  className="glightbox preview-link"
                >
                  <i className="bi bi-zoom-in" />
                </a>
                <a href={result} title="More Details" className="details-link">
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
);
