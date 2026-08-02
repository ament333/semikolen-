import { prisma } from "@/lib/db";
import { createShowcaseImage, deleteShowcaseImage, updateShowcaseImage } from "./actions";
import styles from "../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminShowcasePage() {
  const images = await prisma.showcaseImage.findMany({ orderBy: { displayOrder: "asc" } });

  return (
    <div className={styles.content}>
      <h1 className={styles.sectionTitle}>Showcase gallery</h1>
      <p className={styles.sectionHint}>
        Images that orbit the 3D core on the homepage. Upload a file or paste an image URL.
      </p>

      {images.map((image) => (
        <form key={image.id} action={updateShowcaseImage.bind(null, image.id)} className={styles.itemCard}>
          <div className={styles.itemRow}>
            <img src={image.imageUrl} alt={image.title} className={styles.thumb} />
            <div className={styles.itemFields}>
              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label className={styles.label}>Title</label>
                  <input name="title" defaultValue={image.title} className={styles.input} required />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>Display order</label>
                  <input
                    name="displayOrder"
                    type="number"
                    defaultValue={image.displayOrder}
                    className={styles.input}
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Description</label>
                <input
                  name="description"
                  defaultValue={image.description ?? ""}
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label className={styles.label}>Link URL (optional)</label>
                <input name="linkUrl" defaultValue={image.linkUrl ?? ""} className={styles.input} />
              </div>

              <div className={styles.grid2}>
                <div className={styles.field}>
                  <label className={styles.label}>Replace image (upload)</label>
                  <input name="imageFile" type="file" accept="image/*" className={styles.input} />
                </div>
                <div className={styles.field}>
                  <label className={styles.label}>...or replace via URL</label>
                  <input name="imageUrl" placeholder={image.imageUrl} className={styles.input} />
                </div>
              </div>
            </div>
          </div>

          <div className={styles.rowActions}>
            <button
              type="submit"
              formAction={deleteShowcaseImage.bind(null, image.id)}
              className={styles.buttonDanger}
              style={{ width: "auto" }}
            >
              Delete
            </button>
            <button type="submit" className={styles.button} style={{ width: "auto" }}>
              Save
            </button>
          </div>
        </form>
      ))}

      <form action={createShowcaseImage} className={styles.addCard}>
        <h3 style={{ marginTop: 0 }}>Add image</h3>
        <div className={styles.grid2}>
          <div className={styles.field}>
            <label className={styles.label}>Title</label>
            <input name="title" className={styles.input} required />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>Link URL (optional)</label>
            <input name="linkUrl" className={styles.input} />
          </div>
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Description</label>
          <input name="description" className={styles.input} />
        </div>
        <div className={styles.grid2}>
          <div className={styles.field}>
            <label className={styles.label}>Image (upload)</label>
            <input name="imageFile" type="file" accept="image/*" className={styles.input} />
          </div>
          <div className={styles.field}>
            <label className={styles.label}>...or image URL</label>
            <input name="imageUrl" className={styles.input} />
          </div>
        </div>
        <div className={styles.rowActions}>
          <button type="submit" className={styles.button} style={{ width: "auto" }}>
            Add image
          </button>
        </div>
      </form>
    </div>
  );
}
