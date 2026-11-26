import styles from './Toolbar.module.css';

export function Toolbar() {
  return (
    <header className={styles.toolbar}>
      <div className={styles.brand}>
        <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={28} height={28} />
        <h1 className={styles.name}>TaskFlow</h1>
      </div>
    </header>
  );
}
