export const metadata = {
  title: "How to keep you key safe",
  description: "Best practices tips to help keep the Key to DigitalPixo safe.",
};

export const BestPractices = (props) => (
  <>
    Best practices for managing secret API keys Learn how to manage secret API
    keys and handle key leaks. Secret API keys are a form of account
    credentials, like a username and password. If bad actors obtain a secret
    key, they can use it to harm your business and other parties in the Stripe
    ecosystem. Stripe users own the responsibility of keeping secret API keys
    safe. Here are some best practices for how to do that, including by using
    Stripe-offered security features. Protecting against key leakage Use secure
    key management systems (KMS) to store secret keys. When you create a secret
    live mode key from the Stripe Dashboard, it is only revealed once.
    Immediately copy the key to a KMS, which is designed to handle sensitive
    information with encryption and access controls. Make sure you don’t leave a
    copy of the key in the local file. Grant access only to those who need it.
    Define a clear policy on which users have permission to create, update or
    read keys. Limit the access only to those who need it. Audit the access
    periodically to avoid excess privilege on keys. Don’t share secret keys
    using insecure means. Don’t share keys in emails, chat messages, or customer
    support messages. Stripe never asks you for your secret API key. Don’t store
    keys in source code repositories (such as GitHub). Bad actors might scan
    public source repositories for leaked keys. Even if the source repository is
    private, it could be shared with team members on their development
    environments. Don’t embed secret keys in applications. Bad actors can
    exploit secret keys by matching a certain string pattern in the application.
    Avoid embedding keys in applications such as client tools, SDKs, and mobile
    apps. Exercise your ability to roll your API Keys. Defining and exercising a
    process for rolling keys helps you understand where your keys are being used
    and prepares your organization in the event your API key is leaked. By
    having key rolling processes in place you’ll be prepared to respond to a key
    leak event with a minimum of impact on your business. Audit API request logs
    to monitor suspicious activities. We recommend that you regularly audit or
    monitor API request logs to proactively identify misused API keys. Make sure
    your developers aren’t using live mode keys when a test mode key is
    appropriate. Learn more at test mode versus live mode. Regular training and
    updating documentation. Maintain up-to-date documentation about how to
    handle secret API keys within your organization and host regular training
    sessions to make sure best practices are followed.
  </>
);
