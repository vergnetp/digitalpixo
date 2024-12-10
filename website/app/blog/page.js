import Blog from "./blog";

export const metadata = {
  title: "DigitalPixo Blog",
  description:
    "Blog topic: Translating documents such as Word, PDF, PowerPoint, and images presents unique challenges. These include maintaining the original formatting and structure, ensuring high translation accuracy, and supporting batch processing for multiple files. ",
  alternates: {
    canonical: "https://www.digitalpixo.com/blog",
  },
};

const Page = () => <Blog />;
export default Page;
