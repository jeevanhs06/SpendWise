import * as reportService from '../services/report.service.js';

export async function monthly(req, res, next) {
  try {
    const data = await reportService.getMonthlyReport(req.user.id, req.query.month);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function monthlyCsv(req, res, next) {
  try {
    const csv = await reportService.exportMonthlyReportCsv(req.user.id, req.query.month);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="spendwise-report-${req.query.month || 'current'}.csv"`
    );
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
