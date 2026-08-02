import { prisma } from "@/lib/db";
import { createCourse, deleteCourse, updateCourse } from "./actions";
import styles from "../../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminCoursesPage() {
  const courses = await prisma.course.findMany({ orderBy: { displayOrder: "asc" } });

  return (
    <div className={styles.content}>
      <h1 className={styles.sectionTitle}>Courses</h1>
      <p className={styles.sectionHint}>
        Shown in the orbiting course wheel. Skills and careers are comma-separated lists.
      </p>

      {courses.map((course) => (
        <form key={course.id} action={updateCourse.bind(null, course.id)} className={styles.itemCard}>
          <div className={styles.itemFields}>
            <div className={styles.grid2}>
              <div className={styles.field}>
                <label className={styles.label}>Name</label>
                <input name="name" defaultValue={course.name} className={styles.input} required />
              </div>
              <div className={styles.field}>
                <label className={styles.label}>Display order</label>
                <input
                  name="displayOrder"
                  type="number"
                  defaultValue={course.displayOrder}
                  className={styles.input}
                />
              </div>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Tag</label>
              <input name="tag" defaultValue={course.tag ?? ""} className={styles.input} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Description</label>
              <textarea name="description" defaultValue={course.description ?? ""} className={styles.textarea} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Skills (comma-separated)</label>
              <input name="skills" defaultValue={course.skills.join(", ")} className={styles.input} />
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Careers (comma-separated)</label>
              <input name="careers" defaultValue={course.careers.join(", ")} className={styles.input} />
            </div>
          </div>

          <div className={styles.rowActions}>
            <button
              type="submit"
              formAction={deleteCourse.bind(null, course.id)}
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

      <form action={createCourse} className={styles.addCard}>
        <h3 style={{ marginTop: 0 }}>Add course</h3>
        <div className={styles.field}>
          <label className={styles.label}>Name</label>
          <input name="name" className={styles.input} required />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Tag</label>
          <input name="tag" className={styles.input} />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Description</label>
          <textarea name="description" className={styles.textarea} />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Skills (comma-separated)</label>
          <input name="skills" className={styles.input} />
        </div>
        <div className={styles.field}>
          <label className={styles.label}>Careers (comma-separated)</label>
          <input name="careers" className={styles.input} />
        </div>
        <div className={styles.rowActions}>
          <button type="submit" className={styles.button} style={{ width: "auto" }}>
            Add course
          </button>
        </div>
      </form>
    </div>
  );
}
