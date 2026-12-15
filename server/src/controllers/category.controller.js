import * as categoryService from '../services/category.service.js';

export async function list(req, res, next) {
  try {
    const categories = await categoryService.listCategories(req.user.id, req.query.type);
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const category = await categoryService.createCategory(req.user.id, req.body);
    res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await categoryService.deleteCategory(req.user.id, req.params.id);
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
}
