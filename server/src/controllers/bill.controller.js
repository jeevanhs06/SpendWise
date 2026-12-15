import * as billService from '../services/bill.service.js';

export async function listBills(req, res, next) {
  try {
    const bills = await billService.listRecurringBills(req.user.id);
    res.json({ success: true, data: bills });
  } catch (err) {
    next(err);
  }
}

export async function listInstances(req, res, next) {
  try {
    const instances = await billService.listBillInstances(req.user.id, req.query);
    res.json({ success: true, data: instances });
  } catch (err) {
    next(err);
  }
}

export async function createBill(req, res, next) {
  try {
    const bill = await billService.createRecurringBill(req.user.id, req.body);
    res.status(201).json({ success: true, data: bill });
  } catch (err) {
    next(err);
  }
}

export async function updateBill(req, res, next) {
  try {
    const bill = await billService.updateRecurringBill(req.user.id, req.params.id, req.body);
    res.json({ success: true, data: bill });
  } catch (err) {
    next(err);
  }
}

export async function deleteBill(req, res, next) {
  try {
    await billService.deleteRecurringBill(req.user.id, req.params.id);
    res.json({ success: true, message: 'Recurring bill deleted' });
  } catch (err) {
    next(err);
  }
}

export async function payInstance(req, res, next) {
  try {
    const result = await billService.markBillInstancePaid(
      req.user.id,
      req.params.instanceId,
      req.body
    );
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
