
import express from 'express';
import cors from 'cors';
import routes from './routes';
import { errorHandler } from './middlewares/errorHandler'

export function createServer() {

    const app = express();

    // Enable CORS for any localhost port
    app.use(cors({
        origin: /^http:\/\/localhost:\d+$/,
        credentials: true
    }));

    app.use(routes);
    app.use(errorHandler);
    
    return app;
}
