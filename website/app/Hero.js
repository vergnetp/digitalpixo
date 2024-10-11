import "../styles/hero.css";
//import { PlayCircle } from "react-bootstrap-icons";
import { BiPlayCircle } from "../smart/SmartIcons";
export const Hero = (props) => (
  <section id="hero" className="hero section dark-background">
    <div className="container">
      <div className="row gy-4">
        <div
          className="col-lg-6 order-2 order-lg-1 d-flex flex-column justify-content-center"
          data-aos="zoom-out"
        >
          <h1>Digital Languages Translations</h1>
          <p>Bridging Cultures One Document at a Time</p>
          <div className="d-flex">
            <a
              href="/register"
              className="btn-get-started"
              title="Link to the Register page"
            >
              Get Started
            </a>
            <a
              href="https://dai.ly/k6uqN5CZKT51cvBDx5q"
              target="_blank"
              className="glightbox btn-watch-video d-flex align-items-center"
              title="Link to a demo video of DigitalPixo image translation service"
            >
              <BiPlayCircle size={32} className="me-2" />
              <span>Watch Video</span>
            </a>
          </div>
        </div>
        <div
          className="col-lg-6 order-1 order-lg-2 hero-img"
          data-aos="zoom-out"
          data-aos-delay={200}
        >
          <img
            srcSet="assets/img/hero-img-small.png 546w, assets/img/hero-img.png 780w"
            sizes="(max-width: 600px) 546px,
                  780px"
            src="assets/img/hero-img.png"
            className="img-fluid animated"
            alt="Business cartoon"
          />
        </div>
      </div>
    </div>
  </section>
);
