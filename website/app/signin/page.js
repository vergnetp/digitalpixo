import Signin from "./signin";

export const metadata = {
  title: "Signin with DigitalPixo",
  description: "Enter a valid email to get free access to DigitalPixo.",
  alternates: {
    canonical: "https://www.example.com/signin",
  },
};

const Page = () => <Signin />;
export default Page;
