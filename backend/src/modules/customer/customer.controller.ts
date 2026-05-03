import { Request, Response, NextFunction } from 'express';
import { createCustomerSchema, updateCustomerSchema, checkDuplicateSchema, mergeCustomerSchema } from './customer.schema';
import * as customerService from './customer.service';

export async function createCustomerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const data = createCustomerSchema.parse(req.body);

    const customer = await customerService.createCustomer(businessId, data);
    res.status(201).json({ success: true, data: customer });
  } catch (error) {
    next(error);
  }
}

export async function getCustomersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { search, isArchived, hasBalance, tag } = req.query;

    const customers = await customerService.getCustomers(businessId, { search, isArchived, hasBalance, tag });
    res.json({ success: true, data: customers });
  } catch (error) {
    next(error);
  }
}

export async function getCustomerByIdHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { customerId } = req.params;

    const customer = await customerService.getCustomerById(businessId, customerId);
    res.json({ success: true, data: customer });
  } catch (error) {
    next(error);
  }
}

export async function updateCustomerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { customerId } = req.params;
    const data = updateCustomerSchema.parse(req.body);

    const updatedCustomer = await customerService.updateCustomer(businessId, customerId, data);
    res.json({ success: true, data: updatedCustomer });
  } catch (error) {
    next(error);
  }
}

export async function deleteCustomerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { customerId } = req.params;

    await customerService.deleteCustomer(businessId, customerId);
    res.json({ success: true, message: 'Customer archived successfully' });
  } catch (error) {
    next(error);
  }
}

export async function checkDuplicatesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const data = checkDuplicateSchema.parse(req.body);

    const duplicates = await customerService.checkDuplicates(businessId, data);
    res.json({ success: true, data: duplicates });
  } catch (error) {
    next(error);
  }
}

export async function mergeCustomerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { businessId } = res.locals.user;
    const { primaryCustomerId, secondaryCustomerId } = mergeCustomerSchema.parse(req.body);

    const result = await customerService.mergeCustomers(businessId, primaryCustomerId, secondaryCustomerId);
    res.json({ success: true, data: result, message: 'Customers merged successfully' });
  } catch (error) {
    next(error);
  }
}
