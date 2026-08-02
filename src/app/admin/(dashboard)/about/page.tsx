import { prisma } from "@/lib/db";
import { updateAboutPanel } from "./actions";
import styles from "../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminAboutPage() {
  const panels = await prisma.aboutPanel.findMany({ orderBy: { displayOrder: "asc" } });

  return (
    <div className={styles.content}>
      <h1 className={styles.sectionTitle}>About section</h1>
      <p className={styles.sectionHint}>
        The three fixed panels (SEMIKOLEN.IO / .AI / .ORG). Only their text and image can be edited.
      </p>

      {panels.map((panel) => (
        <form key={panel.id} action={updateAboutPanel.bind(null, panel.id)} className={styles.itemCard}>
          <div className={styles.itemRow}>
            <img src={panel.imageUrl} alt={panel.heading} className={styles.thumb} />
            <div className={styles.itemFields}>
              <div className={styles.field}>
                <label className={styles.label}>Meta label</label>
                <input name="metaLabel" defaultValue={panel.metaLabel} className={styles.input} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Heading</label>
                <input name="heading" defaultValue={panel.heading} className={styles.input} />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Description</label>
                <textarea name="description" defaultValue={panel.description} className={styles.textarea} />
              </div>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label className={styles.label}>Replace image (upload)</label>
                  <input name="imageFile" type="file" accept="image/*" className={styles.input} />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>...or replace via URL</label>
                  <input name="imageUrl" placeholder={panel.imageUrl} className={styles.input} />
                </div>
              </div>
            </div>
          </div>
          <div className={styles.rowActions}>
            <button type="submit" className={styles.button} style={{ width: "auto" }}>
              Save
            </button>
          </div>
        </form>
      ))}
    </div>
  );
}
