import { prisma } from "@/lib/db";
import { updateConvergenceCard } from "./actions";
import styles from "../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminConvergencePage() {
  const cards = await prisma.convergenceCard.findMany({ orderBy: { displayOrder: "asc" } });

  return (
    <div className={styles.content}>
      <h1 className={styles.sectionTitle}>Convergence cards</h1>
      <p className={styles.sectionHint}>The three fixed cards (Expertise / Innovation / Community).</p>

      {cards.map((card) => (
        <form key={card.id} action={updateConvergenceCard.bind(null, card.id)} className={styles.itemCard}>
          <div className={styles.itemFields}>
            <div className={styles.field}>
              <label className={styles.label}>Number / label</label>
              <input name="num" defaultValue={card.num} className={styles.input} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Title</label>
              <input name="title" defaultValue={card.title} className={styles.input} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Description</label>
              <textarea name="description" defaultValue={card.description} className={styles.textarea} />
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
