import Head from "next/head";
import styles from "../styles/Home.module.css";

export default function Home() {
  return (
    <div className={styles.container}>
      <Head>
        <title>Create Next App</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className={styles.main}>
        <h1 className={styles.title}>
          Welcome to <a href="https://digitalpixo.com">DigitalPixo</a>
        </h1>

        <p className={styles.description}>
          Helping you achieve wonders
        </p>

        <div className={styles.grid}>
          <a href="https://digitalpixo.com" className={styles.card}>
            <h3>Documentation &rarr;</h3>
            <p>Find in-depth information about DigitalPixo features and API.</p>
          </a>

          <a href="https://digitalpixo.com" className={styles.card}>
            <h3>Purchase &rarr;</h3>
            <p>You can buy credits to use the api</p>
          </a>

          <a
            href="https://digitalpixo.com"
            className={styles.card}
          >
            <h3>Examples &rarr;</h3>
            <p>See some translation examples</p>
          </a>

          <a
            href="https://digitalpixo.com"
            target="_blank"
            rel="noopener noreferrer"
            className={styles.card}
          >
            <h3>Try it &rarr;</h3>
            <p>
              Try the tool interactively and for free
            </p>
          </a>
        </div>
      </main>

      <footer className={styles.footer}>
        <a
          href="https://digitalpixo.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          Powered by{" "}
          <img src="/logo-color.svg" alt="DigitalPixo Logo" className={styles.logo} />
        </a>
      </footer>
    </div>
  );
}