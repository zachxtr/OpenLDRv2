const {DataTypes} = require("sequelize");
const {sequelize} = require('../utils/databaseUtil');

const UserModel = sequelize.define('User', {
  userId: {
    type: DataTypes.STRING(36),
    allowNull: false,
    primaryKey: true
  },
  firstName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  lastName: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  phoneNumber: {
    type: DataTypes.STRING,
    allowNull: false
  },
}, {
  tableName: 'User'
});

module.exports = UserModel;