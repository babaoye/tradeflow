import { client } from './client';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface Attachment {
  id: string;
  originalName: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  url: string;
  uploadedBy: string;
  createdAt: string;
}

export const attachmentsApi = {
  upload: async (jobId: string, fileUri: string, fileName: string, mimeType: string) => {
    const formData = new FormData();
    formData.append('jobId', jobId);
    
    // In React Native, we need a special object for file uploads
    formData.append('file', {
      uri: fileUri,
      name: fileName,
      type: mimeType,
    } as any);

    return client.post<ApiResponse<Attachment>>('/attachments/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  getJobAttachments: async (jobId: string) => {
    return client.get<ApiResponse<Attachment[]>>(`/attachments/job/${jobId}`);
  },

  deleteAttachment: async (id: string) => {
    return client.delete<ApiResponse<void>>(`/attachments/${id}`);
  }
};
