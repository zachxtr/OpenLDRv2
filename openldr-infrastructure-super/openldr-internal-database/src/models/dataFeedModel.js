const {DataTypes} = require("sequelize");
const {sequelize} = require('../utils/databaseUtil');
const FacilityModel = require('../models/facilityModel');
const PluginModel = require('../models/pluginModel');
const ProjectModel = require('../models/projectModel');
const UseCaseModel = require('../models/useCaseModel'); 

const DataFeedModel = sequelize.define('DataFeed', {
  dataFeedId: {
    type: DataTypes.STRING(36),
    allowNull: false,
    primaryKey: true
  },
  dataFeedName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  facilityId: {
    type: DataTypes.STRING(36),
    allowNull: false,
    references: {
      model: FacilityModel,
      key: 'facilityId',
    }
  },
  schemaPluginId: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      async isSchemaPlugin(value) {
        if (value === null || value === undefined || value === '') {
          return;
        }
        const plugin = await PluginModel.findByPk(value);
        if (!plugin || plugin.pluginType !== 'schema') {
          throw new Error('schemaPluginId must reference a plugin of type "schema"');
        }
      }
    }
  },
  mapperPluginId: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      async isMapperPlugin(value) {
        if (value === null || value === undefined || value === '') {
          return;
        }
        const plugin = await PluginModel.findByPk(value);
        if (!plugin || plugin.pluginType !== 'mapper') {
          throw new Error('mapperPluginId must reference a plugin of type "mapper"');
        }
      }
    }
  },
  recipientPluginId: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: {
      async isRecipientPlugin(value) {
        if (value === null || value === undefined || value === '') {
          return;
        }
        const plugin = await PluginModel.findByPk(value);
        if (!plugin || plugin.pluginType !== 'recipient') {
          throw new Error('recipientPluginId must reference a plugin of type "recipient"');
        }
      }
    }
  },
  projectId: {
    type: DataTypes.STRING(36),
    allowNull: false,
    references: {
      model: ProjectModel,
      key: 'projectId',
    }
  },
  useCaseId: {
    type: DataTypes.STRING(36),
    allowNull: false,
    references: {
      model: UseCaseModel,
      key: 'useCaseId',
    }
  },
  isEnabled: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  },
  isProtected: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false
  }
}, {
  tableName: 'DataFeed'
});

module.exports = DataFeedModel;