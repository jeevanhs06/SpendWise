import * as transactionService from '../services/transaction.service.js';

export async function list(req, res, next) {
  try {
    const result = await transactionService.listTransactions(req.user.id, req.query);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function exportCsv(req, res, next) {
  try {
    const csv = await transactionService.exportTransactionsCsv(req.user.id, req.query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="spendwise-transactions.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const tx = await transactionService.createTransaction(req.user.id, req.body);
    res.status(201).json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const tx = await transactionService.updateTransaction(req.user.id, req.params.id, req.body);
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    await transactionService.deleteTransaction(req.user.id, req.params.id);
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (err) {
    next(err);
  }
}
