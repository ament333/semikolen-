import { prisma } from "@/lib/db";
import HomeClient from "./HomeClient";

// Content is admin-editable and should never be served from a stale build-time
// cache — always read the current rows from the database.
export const dynamic = "force-dynamic";

export default async function Home() {
  const [showcaseImages, courses, aboutPanels, convergenceCards, contact, footer] = await Promise.all([
    prisma.showcaseImage.findMany({ orderBy: { displayOrder: "asc" } }),
    prisma.course.findMany({ orderBy: { displayOrder: "asc" } }),
    prisma.aboutPanel.findMany({ orderBy: { displayOrder: "asc" } }),
    prisma.convergenceCard.findMany({ orderBy: { displayOrder: "asc" } }),
    prisma.contactInfo.findUnique({ where: { id: 1 } }),
    prisma.footerSettings.findUnique({ where: { id: 1 } }),
  ]);

  return (
    <HomeClient
      showcaseImages={showcaseImages}
      courses={courses}
      aboutPanels={aboutPanels}
      convergenceCards={convergenceCards}
      contact={
        contact ?? {
          tag: "",
          heading: "",
          email: "",
          phone: "",
          headOfficeLabel: "",
          headOfficeText: "",
          branchOfficeLabel: "",
          branchOfficeText: "",
        }
      }
      footerTagline={footer?.tagline ?? ""}
    />
  );
}
