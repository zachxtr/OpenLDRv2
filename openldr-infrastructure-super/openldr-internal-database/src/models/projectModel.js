const { DataTypes } = require("sequelize");
const { sequelize } = require('../utils/databaseUtil');

const ProjectModel = sequelize.define('Project', {
  projectId: {
    type: DataTypes.STRING(36),
    allowNull: false,
    primaryKey: true
  },
  projectName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  isEnabled: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true
  }
}, {
  tableName: 'Project'
});

module.exports = ProjectModel;