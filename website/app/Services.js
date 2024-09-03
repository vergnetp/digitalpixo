export const Services = (props) => (
  <section id="services" className="services section light-background">
    <div className="container section-title" data-aos="fade-up">
      <h2>Services</h2>
      <p>Translate your documents with ease</p>
    </div>
    <div className="container">
      <div className="row gy-4">
        <div
          className="col-xl-3 col-sm-6 d-flex"
          data-aos="fade-up"
          data-aos-delay={100}
        >
          <div className="service-item position-relative">
            <div className="icon">
              <i className="bi bi-activity icon" />
            </div>
            <h4>
              <a href="" className="stretched-link">
                Picture
              </a>
            </h4>
            <p>
              Translate your images seamlessly: choose between a new image with
              translated text or one with all text removed.
            </p>
          </div>
        </div>
        <div
          className="col-xl-3 col-sm-6 d-flex"
          data-aos="fade-up"
          data-aos-delay={200}
        >
          <div className="service-item position-relative">
            <div className="icon">
              <i className="bi bi-bounding-box-circles icon" />
            </div>
            <h4>
              <a href="" className="stretched-link">
                Text documents
              </a>
            </h4>
            <p>
              Translate entire Word, PDF, text, XML, and HTML files while
              preserving the original formatting.
            </p>
          </div>
        </div>
        <div
          className="col-xl-3 col-sm-6 d-flex"
          data-aos="fade-up"
          data-aos-delay={400}
        >
          <div className="service-item position-relative">
            <div className="icon">
              <i className="bi bi-broadcast icon" />
            </div>
            <h4>
              <a href="" className="stretched-link">
                Audio (Upcoming)
              </a>
            </h4>
            <p>
              Translate your audio documents and select the perfect voice to
              speak your target language.
            </p>
          </div>
        </div>
        <div
          className="col-xl-3 col-sm-6 d-flex"
          data-aos="fade-up"
          data-aos-delay={300}
        >
          <div className="service-item position-relative">
            <div className="icon">
              <i className="bi bi-calendar4-week icon" />
            </div>
            <h4>
              <a href="" className="stretched-link">
                Video (Upcoming)
              </a>
            </h4>
            <p>
              Enhance your videos with voice translation, speaker detection, and
              seamless audio dubbing.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
);
