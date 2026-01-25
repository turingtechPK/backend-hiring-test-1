import express from 'express';
import cors from 'cors';
import routes from './routes';

const app = express();

//middlwares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

//routes
app.use(routes);

//swagger Documentation
import swaggerUi from 'swagger-ui-express';
import { specs } from './config/swagger';
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

//root call
app.get('/', (req, res) => {
    res.send('Twilio Call Forwarding Service is running.');
});

export default app;
