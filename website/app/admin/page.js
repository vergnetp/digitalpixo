import Admin from "./admin";

export const metadata = {
  title: "Admin",
  description: "Admin Page",
  alternates: {
    canonical: "https://www.example.com/admin",
  },
};

const Page = () => <Admin />;
export default Page;
