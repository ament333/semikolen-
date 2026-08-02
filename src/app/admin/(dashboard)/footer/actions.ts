"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth";

export async function updateFooterSettings(formData: FormData) {
  await requireAdminSession();

  const tagline = String(formData.get("tagline") ?? "").trim();

  await prisma.footerSettings.upsert({
    where: { id: 1 },
    update: { tagline },
    create: { id: 1, tagline },
  });

  revalidatePath("/");
  revalidatePath("/admin/footer");
}
