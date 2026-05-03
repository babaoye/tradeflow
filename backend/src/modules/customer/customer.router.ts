import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as customerController from './customer.controller';

export const customerRouter = Router();

// All customer routes require authentication
customerRouter.use(authenticate);

customerRouter.post('/', customerController.createCustomerHandler);
customerRouter.get('/', customerController.getCustomersHandler);
customerRouter.post('/check-duplicate', customerController.checkDuplicatesHandler);
customerRouter.post('/merge', customerController.mergeCustomerHandler);
customerRouter.get('/:customerId', customerController.getCustomerByIdHandler);
customerRouter.put('/:customerId', customerController.updateCustomerHandler);
customerRouter.delete('/:customerId', customerController.deleteCustomerHandler);
