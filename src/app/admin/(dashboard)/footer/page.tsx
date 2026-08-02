import { prisma } from "@/lib/db";
import { updateFooterSettings } from "./actions";
import styles from "../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminFooterPage() {
  const footer = await prisma.footerSettings.findUnique({ where: { id: 1 } });

  return (
    <div className={styles.content}>
      <h1 className={styles.sectionTitle}>Footer</h1>
      <p className={styles.sectionHint}>The large tagline shown in the footer.</p>

      <form action={updateFooterSettings} className={styles.itemCard}>
        <div className={styles.field}>
          <label className={styles.label}>Tagline</label>
          <input name="tagline" defaultValue={footer?.tagline ?? ""} className={styles.input} />
        </div>
        <div className={styles.rowActions}>
          <button type="submit" className={styles.button} style={{ width: "auto" }}>
            Save
          </button>
        </div>
      </form>
    </div>
  );
}
