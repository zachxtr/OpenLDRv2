const { sequelize } = require('../utils/databaseUtil');

// Import models
const FacilityModel = require('./facilityModel');
const PluginModel = require('./pluginModel');
const UserModel = require('./userModel');
const DataFeedModel = require('./dataFeedModel');
const NotificationModel = require('./notificationModel');
const ProjectModel = require('./projectModel');
const UseCaseModel = require('./useCaseModel');

// Import and apply relationships
require('./relationships')();

// Export models and sequelize instance
module.exports = {
  sequelize,
  models: {
    FacilityModel,
    PluginModel,
    UserModel,
    DataFeedModel,
    NotificationModel,
    ProjectModel,
    UseCaseModel
  }
};
