import { prisma } from '../config/db.js';
import { AppError } from '../utils/errors.js';

export async function listCategories(userId, type) {
  return prisma.category.findMany({
    where: {
      userId,
      ...(type ? { type } : {}),
    },
    orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
  });
}

export async function createCategory(userId, data) {
  const existing = await prisma.category.findFirst({
    where: {
      userId,
      name: data.name,
      type: data.type,
    },
  });

  if (existing) {
    throw new AppError(`Category "${data.name}" already exists for ${data.type.toLowerCase()}`, 409);
  }

  return prisma.category.create({
    data: {
      userId,
      name: data.name,
      type: data.type,
      icon: data.icon,
      color: data.color,
      isDefault: false,
    },
  });
}

export async function deleteCategory(userId, categoryId) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
  });

  if (!category) {
    throw new AppError('Category not found', 404);
  }

  if (category.isDefault) {
    throw new AppError('Default categories cannot be deleted', 400);
  }

  const txCount = await prisma.transaction.count({
    where: { categoryId, userId },
  });

  if (txCount > 0) {
    throw new AppError(
      'Cannot delete a category that has existing transactions. Reassign or delete those transactions first.',
      400
    );
  }

  await prisma.category.delete({ where: { id: categoryId } });
}
