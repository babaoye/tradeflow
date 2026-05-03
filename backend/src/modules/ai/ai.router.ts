import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as aiController from './ai.controller';

export const aiRouter = Router();

aiRouter.use(authenticate);

aiRouter.post('/classify-intake', aiController.classifyIntakeHandler);
aiRouter.post('/summarize-notes', aiController.summarizeNotesHandler);
aiRouter.post('/scheduling-suggestions', aiController.schedulingSuggestionsHandler);
