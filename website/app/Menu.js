"use client";
import Link from "next/link";
import { BiList } from "../smart/SmartIcons";
import { useTranslation } from "../lib/languages/useTranslation";
import translations from "../config/translations.json";

const LanguageSelector = ({ handleLanguageChange, className }) => {
  const { t } = useTranslation();
  let languages = ["English"];
  try {
    languages = Object.keys(translations[Object.keys(translations)[0]]);
  } catch (e) {}
  return (
    <div className={`form-group ${className}`}>
      <select
        className="form-select form-select-sm"
        onChange={handleLanguageChange}
        aria-label="Language select"
      >
        {languages.map((l) => (
          <option key={l} value={l}>
            {t(l, l)}
          </option>
        ))}
      </select>
    </div>
  );
};

export const Menu = (props) => {
  const { t, setLanguage } = useTranslation();

  const handleLanguageChange = (e) => {
    setLanguage(e.target.value); // This will update the language globally
  };
  return (
    <header id="header" className="header d-flex align-items-center fixed-top">
      <div className="container-fluid container-xl position-relative d-flex align-items-center">
        <a
          href="/"
          className="logo d-flex align-items-center me-auto"
          title={t("MenuHomeAlt")}
        >
          <img src="logo-black.png" alt={t("MenuLogo")} />
          <h2 className="sitename mb-0 me-1 d-none d-md-block">DigitalPixo</h2>
        </a>
        <nav id="navmenu" className="navmenu">
          <ul>
            <li>
              <Link href="/" title={t("MenuHomeAlt")}>
                {t("MenuHome")}
              </Link>
            </li>
            <li>
              <Link href="/#services" title={t("MenuServices")}>
                {t("MenuServices")}
              </Link>
            </li>
            <li>
              <Link href="/#portfolio" title={t("MenuPortfolio")}>
                {t("MenuPortfolio")}
              </Link>
            </li>
            <li>
              <Link href="/#pricing" title={t("MenuPricing")}>
                {t("MenuPricing")}
              </Link>
            </li>
            <li>
              <Link href="/instructions" title={t("MenuAPI")}>
                {t("MenuAPI")}
              </Link>
            </li>
            <li>
              <Link href="/blog" title={t("MenuBlog")}>
                {t("MenuBlog")}
              </Link>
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
              <Link href="/#contact" title={t("MenuContact")}>
                {t("MenuContact")}
              </Link>
            </li>
            <li>
              <LanguageSelector
                className="px-3"
                handleLanguageChange={handleLanguageChange}
              />
            </li>
          </ul>
          <BiList className="mobile-nav-toggle d-xl-none bi bi-list" />
        </nav>
        <Link
          className="btn-getstarted mx-2"
          href="/signin"
          title={t("MenuSigninAlt")}
        >
          {t("MenuTranslate")}
        </Link>
      </div>
    </header>
  );
};
