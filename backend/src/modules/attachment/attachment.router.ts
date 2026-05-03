import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate';
import * as attachmentController from './attachment.controller';
import multer from 'multer';
import fs from 'fs';
import path from 'path';

// Setup local filesystem storage
const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'video/mp4', 'video/quicktime',
      'application/pdf', 'application/msword', 
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed. Only images, videos, and documents are supported.`));
    }
  }
});

export const attachmentRouter = Router();

attachmentRouter.use(authenticate);

attachmentRouter.post('/upload', upload.single('file'), attachmentController.uploadAttachmentHandler);
attachmentRouter.get('/job/:jobId', attachmentController.getJobAttachmentsHandler);
attachmentRouter.delete('/:attachmentId', attachmentController.deleteAttachmentHandler);
