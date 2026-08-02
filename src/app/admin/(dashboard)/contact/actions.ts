"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth";

export async function updateContactInfo(formData: FormData) {
  await requireAdminSession();

  const heading = String(formData.get("heading") ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");

  await prisma.contactInfo.upsert({
    where: { id: 1 },
    update: {
      tag: String(formData.get("tag") ?? "").trim(),
      heading,
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      headOfficeLabel: String(formData.get("headOfficeLabel") ?? "").trim(),
      headOfficeText: String(formData.get("headOfficeText") ?? "").trim(),
      branchOfficeLabel: String(formData.get("branchOfficeLabel") ?? "").trim(),
      branchOfficeText: String(formData.get("branchOfficeText") ?? "").trim(),
    },
    create: {
      id: 1,
      tag: String(formData.get("tag") ?? "").trim(),
      heading,
      email: String(formData.get("email") ?? "").trim(),
      phone: String(formData.get("phone") ?? "").trim(),
      headOfficeLabel: String(formData.get("headOfficeLabel") ?? "").trim(),
      headOfficeText: String(formData.get("headOfficeText") ?? "").trim(),
      branchOfficeLabel: String(formData.get("branchOfficeLabel") ?? "").trim(),
      branchOfficeText: String(formData.get("branchOfficeText") ?? "").trim(),
    },
  });

  revalidatePath("/");
  revalidatePath("/admin/contact");
}
