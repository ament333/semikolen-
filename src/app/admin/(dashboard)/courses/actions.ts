"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/auth";

function refresh() {
  revalidatePath("/");
  revalidatePath("/admin/courses");
}

function parseList(value: FormDataEntryValue | null) {
  return String(value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function createCourse(formData: FormData) {
  await requireAdminSession();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new Error("Name is required.");

  const last = await prisma.course.findFirst({ orderBy: { displayOrder: "desc" } });

  await prisma.course.create({
    data: {
      name,
      tag: String(formData.get("tag") ?? "").trim() || null,
      description: String(formData.get("description") ?? "").trim() || null,
      skills: parseList(formData.get("skills")),
      careers: parseList(formData.get("careers")),
      displayOrder: (last?.displayOrder ?? -1) + 1,
    },
  });

  refresh();
}

export async function updateCourse(id: string, formData: FormData) {
  await requireAdminSession();

  const existing = await prisma.course.findUniqueOrThrow({ where: { id } });
  const name = String(formData.get("name") ?? "").trim();
  const displayOrder = Number(formData.get("displayOrder") ?? existing.displayOrder);

  await prisma.course.update({
    where: { id },
    data: {
      name: name || existing.name,
      tag: String(formData.get("tag") ?? "").trim() || null,
      description: String(formData.get("description") ?? "").trim() || null,
      skills: parseList(formData.get("skills")),
      careers: parseList(formData.get("careers")),
      displayOrder: Number.isFinite(displayOrder) ? displayOrder : existing.displayOrder,
    },
  });

  refresh();
}

export async function deleteCourse(id: string) {
  await requireAdminSession();
  await prisma.course.delete({ where: { id } });
  refresh();
}
