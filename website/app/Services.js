export const Services=props=>(
    <section id="services" className="services section light-background">
    <div className="container section-title" data-aos="fade-up">
      <h2>Services</h2>
      <p>
        Translate your documents with ease
      </p>
    </div>
    <div className="container">
      <div className="row gy-4">
        <div
          className="col-xl-3 col-md-6 d-flex"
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
              Translate your pictures in place: new picture with the translated text
            </p>
          </div>
        </div>
        <div
          className="col-xl-3 col-md-6 d-flex"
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
             Translate entire Word, PowerPoint, PDF, text, and HTML files.
            </p>
          </div>
        </div>
        <div
          className="col-xl-3 col-md-6 d-flex"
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
            Translate your videos with voice translation, speaker detection, and audio dubbing
            </p>
          </div>
        </div>
        <div
          className="col-xl-3 col-md-6 d-flex"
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
            Translate your audio documents and choose the voice
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
)