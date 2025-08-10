const {DataTypes} = require("sequelize");
const {sequelize} = require('../utils/databaseUtil');

const PluginModel = sequelize.define('Plugin', {
  pluginId: {
    type: DataTypes.STRING(36),
    allowNull: false,
    primaryKey: true
  },
  pluginType: {
    type: DataTypes.ENUM('schema', 'mapper', 'recipient'),
    allowNull: false,
    validate: {
      isValidType(value) {
        if (value !== 'schema' && value !== 'mapper' && value !== 'recipient') {
          throw new Error('Invalid plugin type. Must be "schema", "mapper", or "recipient".');
        }
      },
    },
  },
  pluginName: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  pluginVersion: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  pluginMinioObjectPath: {
    type: DataTypes.STRING,
    allowNull: false,
    comment: 'Path to the plugin file in MinIO storage'
  },
  securityLevel: {
    type: DataTypes.ENUM('low', 'medium', 'high'),
    allowNull: false,
    defaultValue: 'high',
    validate: {
      isValidSecurityLevel(value) {
        if (value !== 'low' && value !== 'medium' && value !== 'high') {
          throw new Error('Invalid security level. Must be "low", "medium", or "high".');
        }
      },
    },
  },
  config: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  notes: {
    type: DataTypes.STRING(2000),
    allowNull: true
  }
}, {
  tableName: 'Plugin'
});

module.exports = PluginModel;