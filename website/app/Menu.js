import Link from "next/link";
import { BiList
  
 } from "../smart/SmartIcons";
export const Menu = (props) => {
  return (
    <header id="header" className="header d-flex align-items-center fixed-top">
      <div className="container-fluid container-xl position-relative d-flex align-items-center">
        <a
          href="/"
          className="logo d-flex align-items-center me-auto"
          title="Link to the website landing page"
        >
          <img src="logo-black.png" alt="Digitalpixo logo" />
          <h1 className="sitename">DigitalPixo</h1>
        </a>
        <nav id="navmenu" className="navmenu">
          <ul>
            <li>
              <Link
                href="/"
               
                title="Link to the website landing page"
              >
                Home
              </Link>
            </li>
            <li>
              <Link href="/#services">Services</Link>
            </li>
            <li>
              <Link href="/#portfolio">Portfolio</Link>
            </li>
            <li>
              <Link href="/#pricing">Pricing</Link>
            </li>
            <li>
              <Link href="/instructions">API</Link>
            </li>
            <li>
              <Link href="/blog">Blog</Link>
            </li>
            {/* <li className="dropdown">
            <a href="#">
              <span>Dropdown</span>{" "}
              <i className="bi bi-chevron-down toggle-dropdown" />
            </a>
            <ul>
              <li>
                <a href="#">Dropdown 1</a>
              </li>
              <li className="dropdown">
                <a href="#">
                  <span>Deep Dropdown</span>{" "}
                  <i className="bi bi-chevron-down toggle-dropdown" />
                </a>
                <ul>
                  <li>
                    <a href="#">Deep Dropdown 1</a>
                  </li>
                  <li>
                    <a href="#">Deep Dropdown 2</a>
                  </li>
                  <li>
                    <a href="#">Deep Dropdown 3</a>
                  </li>
                  <li>
                    <a href="#">Deep Dropdown 4</a>
                  </li>
                  <li>
                    <a href="#">Deep Dropdown 5</a>
                  </li>
                </ul>
              </li>
              <li>
                <a href="#">Dropdown 2</a>
              </li>
              <li>
                <a href="#">Dropdown 3</a>
              </li>
              <li>
                <a href="#">Dropdown 4</a>
              </li>
            </ul>
          </li> */}
            <li>
              <a href="/#contact">Contact</a>
            </li>
          </ul>
          <BiList className="mobile-nav-toggle d-xl-none bi bi-list" />
        </nav>
        <a
          className="btn-getstarted "
          href="/register"
          title="Link to the Register page"
        >
          Try
        </a>
      </div>
    </header>
  );
};
