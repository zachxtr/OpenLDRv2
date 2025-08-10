const { DataTypes } = require("sequelize");
const { sequelize } = require('../utils/databaseUtil');

const UseCaseModel = sequelize.define('UseCase', {
  useCaseId: {
    type: DataTypes.STRING(36),
    allowNull: false,
    primaryKey: true
  },
  useCaseName: {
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
  tableName: 'UseCase'
});

module.exports = UseCaseModel;