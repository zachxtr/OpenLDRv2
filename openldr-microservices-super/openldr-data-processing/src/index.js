const express = require('express');
const { sequelize, models } = require('@openldr/database');
const dataProcessingController = require('./controllers/dataProcessingController');
const app = express()

app.use(express.json());
app.use('/data-processing', dataProcessingController)

// Initialize database and start app
sequelize.authenticate()
  .then(() => {
    console.log('Database connection established successfully.');
    
    // Start the server
    const port = process.env.DATA_PROCESSING_PORT || 3001;
    app.listen(port, () => {
      console.log(`OpenLDR Data Processing service running on port ${port}`);
    });
  })
  .catch(err => {
    console.error('Service initialization failed:', err);
    process.exit(1);
  });