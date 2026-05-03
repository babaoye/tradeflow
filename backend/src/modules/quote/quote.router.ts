import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as quoteController from './quote.controller';

export const quoteRouter = Router();

quoteRouter.use(authenticate);

quoteRouter.post('/', quoteController.createQuoteHandler);
quoteRouter.get('/', quoteController.getQuotesHandler);
quoteRouter.get('/:quoteId', quoteController.getQuoteByIdHandler);
quoteRouter.put('/:quoteId', quoteController.updateQuoteHandler);
quoteRouter.delete('/:quoteId', quoteController.deleteQuoteHandler);
quoteRouter.post('/:quoteId/send', quoteController.sendQuoteHandler);
quoteRouter.post('/:quoteId/convert', quoteController.convertQuoteToJobHandler);
