import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Application } from 'express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'TradeFlow API',
      version: '1.0.0',
      description: 'API documentation for TradeFlow — Field Service Management Platform',
    },
    servers: [
      {
        url: 'http://localhost:3000/api/v1',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/modules/**/*.router.ts', './src/modules/**/*.schema.ts'],
};

const specs = swaggerJsdoc(options);

export function setupSwagger(app: Application) {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(specs));
}
