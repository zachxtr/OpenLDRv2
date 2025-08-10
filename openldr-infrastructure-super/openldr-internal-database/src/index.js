// Import everything from models
const { sequelize, models } = require('./models');
const { generateMessageMetadata } = require('./schemas/messageMetadataSchema');

// Sync function for development
async function syncDatabase() {
  try {
    await sequelize.sync({ force: false });
    console.log('All models were synchronized successfully.');
  } catch (error) {
    console.error('Error synchronizing database:', error);
    throw error;
  }
}

// Export everything
module.exports = {
  sequelize,
  syncDatabase,
  models,
  schemas: {
    messageMetadata: {
      generateMessageMetadata
    }
  }
};