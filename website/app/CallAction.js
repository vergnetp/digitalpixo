export const CallAction = (props) => (
  <section
    id="call-to-action"
    className="call-to-action section dark-background"
  >
    <img
      loading="lazy"
      src="assets/img/cta-bg.jpg"
      alt="Nice looking building"
    />
    <div className="container">
      <div className="row" data-aos="zoom-in" data-aos-delay={100}>
        <div className="col-xl-9 text-center text-xl-start">
          <h3>Try it for free</h3>
          <p>
            You can try the image and text document translation services for
            free. What are you waiting for?
          </p>
        </div>
        <div className="col-xl-3 cta-btn-container text-center">
          <a
            className="cta-btn align-middle"
            href="/register"
            title="Link to the Register page"
          >
            Try it
          </a>
        </div>
      </div>
    </div>
  </section>
);
