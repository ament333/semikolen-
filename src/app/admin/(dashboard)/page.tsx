import Link from "next/link";
import { prisma } from "@/lib/db";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [showcaseCount, courseCount, aboutCount, convergenceCount] = await Promise.all([
    prisma.showcaseImage.count(),
    prisma.course.count(),
    prisma.aboutPanel.count(),
    prisma.convergenceCard.count(),
  ]);

  const sections = [
    { href: "/admin/showcase", label: "Showcase gallery", detail: `${showcaseCount} images` },
    { href: "/admin/courses", label: "Courses", detail: `${courseCount} courses` },
    { href: "/admin/about", label: "About panels", detail: `${aboutCount} panels` },
    { href: "/admin/convergence", label: "Convergence cards", detail: `${convergenceCount} cards` },
    { href: "/admin/contact", label: "Contact info", detail: "email, phone, offices" },
    { href: "/admin/footer", label: "Footer", detail: "tagline" },
  ];

  return (
    <div className={styles.content}>
      <h1 className={styles.sectionTitle}>Dashboard</h1>
      <p className={styles.sectionHint}>Pick a section to edit its content.</p>

      {sections.map((s) => (
        <Link key={s.href} href={s.href} className={styles.itemCard} style={{ display: "block" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>{s.label}</strong>
            <span className={styles.helpText}>{s.detail}</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
