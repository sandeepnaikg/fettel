const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const routes = require('./src/routes');
const {
  notFoundHandler,
  errorHandler
} = require('./src/middlewares/error.middleware');
const logger = require('./src/config/logger');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(
  morgan('combined', {
    stream: { write: (message) => logger.http(message.trim()) }
  })
);

app.use('/v1', routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
