import DocumentTranslator from "./Translate";

export const metadata = {
  title: "DigitalPixo Translation Tool",
  description:
    "Translate multiple documents and pictures in bulk with this online tool.",
  alternates: {
    canonical: "https://www.digitalpixo.com/translate",
  },
};

const Page = () => <DocumentTranslator />;
export default Page;
