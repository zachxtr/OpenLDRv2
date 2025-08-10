const express = require('express');
const { sequelize, models } = require('@openldr/database');
const pluginController = require('./controllers/pluginController');
const app = express();

app.use(express.json());
app.use('/plugin', pluginController);

// Initialize database and start app
sequelize.authenticate()
  .then(() => {
    console.log('Database connection established successfully.');
    
    // Start the server
    const port = process.env.PLUGIN_PORT || 3006;
    app.listen(port, () => {
      console.log(`OpenLDR Plugins service running on port ${port}`);
    });
  })
  .catch(err => {
    console.error('Service initialization failed:', err);
    process.exit(1);
  });