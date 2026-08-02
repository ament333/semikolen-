"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/upload";

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin/showcase");
}

async function resolveImageUrl(formData: FormData, existingUrl?: string) {
  const file = formData.get("imageFile");
  if (file instanceof File && file.size > 0) {
    return saveUploadedImage(file);
  }
  const url = String(formData.get("imageUrl") ?? "").trim();
  return url || existingUrl || "";
}

export async function createShowcaseImage(formData: FormData) {
  await requireAdminSession();

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const linkUrl = String(formData.get("linkUrl") ?? "").trim();
  const imageUrl = await resolveImageUrl(formData);

  if (!title || !imageUrl) throw new Error("Title and image are required.");

  const last = await prisma.showcaseImage.findFirst({ orderBy: { displayOrder: "desc" } });

  await prisma.showcaseImage.create({
    data: {
      title,
      description: description || null,
      linkUrl: linkUrl || null,
      imageUrl,
      displayOrder: (last?.displayOrder ?? -1) + 1,
    },
  });

  refresh();
}

export async function updateShowcaseImage(id: string, formData: FormData) {
  await requireAdminSession();

  const existing = await prisma.showcaseImage.findUniqueOrThrow({ where: { id } });
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const linkUrl = String(formData.get("linkUrl") ?? "").trim();
  const imageUrl = await resolveImageUrl(formData, existing.imageUrl);
  const displayOrder = Number(formData.get("displayOrder") ?? existing.displayOrder);

  await prisma.showcaseImage.update({
    where: { id },
    data: {
      title: title || existing.title,
      description: description || null,
      linkUrl: linkUrl || null,
      imageUrl,
      displayOrder: Number.isFinite(displayOrder) ? displayOrder : existing.displayOrder,
    },
  });

  refresh();
}

export async function deleteShowcaseImage(id: string) {
  await requireAdminSession();
  await prisma.showcaseImage.delete({ where: { id } });
  refresh();
}
