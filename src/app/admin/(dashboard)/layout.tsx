import Link from "next/link";
import { logoutAction } from "../actions";
import styles from "../admin.module.css";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/showcase", label: "Showcase" },
  { href: "/admin/courses", label: "Courses" },
  { href: "/admin/about", label: "About" },
  { href: "/admin/convergence", label: "Convergence" },
  { href: "/admin/contact", label: "Contact" },
  { href: "/admin/footer", label: "Footer" },
];

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerTitle}>
          <Link href="/admin">Semikolen Admin</Link>
        </div>
        <nav className={styles.nav}>
          {NAV_ITEMS.map((item) => (
            <Link key={item.href} href={item.href} className={styles.navLink}>
              {item.label}
            </Link>
          ))}
        </nav>
        <form action={logoutAction}>
          <button type="submit" className={styles.buttonSecondary} style={{ width: "auto" }}>
            Sign out
          </button>
        </form>
      </div>
      {children}
    </div>
  );
}
