"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/upload";

export async function updateAboutPanel(id: string, formData: FormData) {
  await requireAdminSession();

  const existing = await prisma.aboutPanel.findUniqueOrThrow({ where: { id } });

  const file = formData.get("imageFile");
  const imageUrl =
    file instanceof File && file.size > 0
      ? await saveUploadedImage(file)
      : String(formData.get("imageUrl") ?? "").trim() || existing.imageUrl;

  await prisma.aboutPanel.update({
    where: { id },
    data: {
      metaLabel: String(formData.get("metaLabel") ?? "").trim() || existing.metaLabel,
      heading: String(formData.get("heading") ?? "").trim() || existing.heading,
      description: String(formData.get("description") ?? "").trim() || existing.description,
      imageUrl,
    },
  });

  revalidatePath("/");
  revalidatePath("/admin/about");
}
