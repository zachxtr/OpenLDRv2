const express = require('express');
const { sequelize } = require('@openldr/database');
const userController = require("./controllers/userController");
const facilityController = require("./controllers/facilityController");
const projectController = require("./controllers/projectController");
const useCaseController = require("./controllers/useCaseController");
const dataFeedController = require("./controllers/dataFeedController");
const opensearchController = require("./controllers/opensearchController");

const app = express();
app.use(express.json());

// Routes
app.use('/user', userController);
app.use('/facility', facilityController);
app.use('/project', projectController);
app.use('/useCase', useCaseController);
app.use('/dataFeed', dataFeedController);
app.use('/openSearch', opensearchController);

// Initialize database and start app
sequelize.authenticate()
  .then(() => {
    console.log('Database connection established successfully.');
    
    // Start the server
    const port = process.env.ENTITY_SERVICES_PORT || 3002;
    app.listen(port, () => {
      console.log(`OpenLDR Entity Services running on port ${port}`);
    });
  })
  .catch(err => {
    console.error('Service initialization failed:', err);
    process.exit(1);
  });