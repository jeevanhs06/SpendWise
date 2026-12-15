import * as dashboardService from '../services/dashboard.service.js';

export async function summary(req, res, next) {
  try {
    const data = await dashboardService.getDashboardSummary(req.user.id, req.query.month);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
