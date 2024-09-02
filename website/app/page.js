import { Hero } from "./Hero";
import { Services } from "./Services";
import { CallAction } from "./CallAction";
import { Portfolio } from "./Portfolio";
import { Pricing } from "./Pricing";
import { Faq } from "./Faq";
import { Contact } from "./Contact";
import AnalyticsTracker from "../components/AnalyticsTracker";

export default function Home() {
  return (
    <>
      <AnalyticsTracker />
      <Hero />
      <Services />
      <CallAction />
      <Portfolio />
      <Pricing />
      <Faq />
      <Contact />
    </>
  );
}
