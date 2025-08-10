module.exports = () => {
  const FacilityModel = require('./facilityModel');
  const DataFeedModel = require('./dataFeedModel');
  const PluginModel = require('./pluginModel');
  const ProjectModel = require('./projectModel');
  const UseCaseModel = require('./useCaseModel');
  
  // Define relationships
  FacilityModel.hasMany(DataFeedModel, {
    foreignKey: 'facilityId',
    as: 'dataFeeds'
  });
  
  DataFeedModel.belongsTo(FacilityModel, {
    foreignKey: 'facilityId',
    as: 'facility'
  });

  // Define relationships between DataFeed and Plugin models
  DataFeedModel.belongsTo(PluginModel, {
    foreignKey: 'schemaPluginId',
    as: 'schemaPlugin',
    constraints: false
  });

  DataFeedModel.belongsTo(PluginModel, {
    foreignKey: 'mapperPluginId',
    as: 'mapperPlugin',
    constraints: false
  });

  DataFeedModel.belongsTo(PluginModel, {
    foreignKey: 'recipientPluginId',
    as: 'recipientPlugin',
    constraints: false
  });

  // Define relationships from Plugin to DataFeed
  PluginModel.hasMany(DataFeedModel, {
    foreignKey: 'schemaPluginId',
    as: 'schemaDataFeeds',
    constraints: false
  });

  PluginModel.hasMany(DataFeedModel, {
    foreignKey: 'mapperPluginId',
    as: 'mapperDataFeeds',
    constraints: false
  });

  PluginModel.hasMany(DataFeedModel, {
    foreignKey: 'recipientPluginId',
    as: 'recipientDataFeeds',
    constraints: false
  });

  // Revert to one-to-many relationships between DataFeed and Project
  DataFeedModel.belongsTo(ProjectModel, {
    foreignKey: 'projectId',
    as: 'Project'
  });
  ProjectModel.hasMany(DataFeedModel, {
    foreignKey: 'projectId',
    as: 'dataFeeds'
  });

  // Revert to one-to-many relationships between DataFeed and UseCase
  DataFeedModel.belongsTo(UseCaseModel, {
    foreignKey: 'useCaseId',
    as: 'UseCase'
  });
  UseCaseModel.hasMany(DataFeedModel, {
    foreignKey: 'useCaseId',
    as: 'dataFeeds'
  });
};
