import { prisma } from "@/lib/db";
import { updateContactInfo } from "./actions";
import styles from "../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminContactPage() {
  const contact = await prisma.contactInfo.findUnique({ where: { id: 1 } });

  return (
    <div className={styles.content}>
      <h1 className={styles.sectionTitle}>Contact section</h1>
      <p className={styles.sectionHint}>Heading, email, phone, and office addresses.</p>

      <form action={updateContactInfo} className={styles.itemCard}>
        <div className={styles.itemFields}>
          <div className={styles.field}>
            <label className={styles.label}>Tag</label>
            <input name="tag" defaultValue={contact?.tag ?? ""} className={styles.input} />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Heading (one line per row)</label>
            <textarea name="heading" defaultValue={contact?.heading ?? ""} className={styles.textarea} />
          </div>
          <div className={styles.grid2}>
            <div className={styles.field}>
              <label className={styles.label}>Email</label>
              <input name="email" type="email" defaultValue={contact?.email ?? ""} className={styles.input} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Phone</label>
              <input name="phone" defaultValue={contact?.phone ?? ""} className={styles.input} />
            </div>
          </div>
          <div className={styles.grid2}>
            <div className={styles.field}>
              <label className={styles.label}>Head office label</label>
              <input name="headOfficeLabel" defaultValue={contact?.headOfficeLabel ?? ""} className={styles.input} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Head office text</label>
              <input name="headOfficeText" defaultValue={contact?.headOfficeText ?? ""} className={styles.input} />
            </div>
          </div>
          <div className={styles.grid2}>
            <div className={styles.field}>
              <label className={styles.label}>Branch office label</label>
              <input
                name="branchOfficeLabel"
                defaultValue={contact?.branchOfficeLabel ?? ""}
                className={styles.input}
              />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Branch office text</label>
              <input
                name="branchOfficeText"
                defaultValue={contact?.branchOfficeText ?? ""}
                className={styles.input}
              />
            </div>
          </div>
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
