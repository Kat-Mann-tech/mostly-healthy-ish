import styles from "./PageLoader.module.css";

function PageLoader() {
  return (
    <div
      className={styles.loader}
      role="status"
      aria-live="polite"
    >
      <span
        className={styles.spinner}
        aria-hidden="true"
      />

      <p>Loading...</p>
    </div>
  );
}

export default PageLoader;