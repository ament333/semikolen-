"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth";

export async function updateConvergenceCard(id: string, formData: FormData) {
  await requireAdminSession();

  const existing = await prisma.convergenceCard.findUniqueOrThrow({ where: { id } });

  await prisma.convergenceCard.update({
    where: { id },
    data: {
      num: String(formData.get("num") ?? "").trim() || existing.num,
      title: String(formData.get("title") ?? "").trim() || existing.title,
      description: String(formData.get("description") ?? "").trim() || existing.description,
    },
  });

  revalidatePath("/");
  revalidatePath("/admin/convergence");
}
