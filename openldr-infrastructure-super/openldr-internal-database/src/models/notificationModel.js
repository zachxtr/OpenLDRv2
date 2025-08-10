const {DataTypes} = require("sequelize");
const {sequelize} = require('../utils/databaseUtil');

const NotificationModel = sequelize.define('Notification', {
  notificationId: {
    type: DataTypes.UUID,
    allowNull: false,
    primaryKey: true,
    defaultValue: DataTypes.UUIDV4
  },
  notificationType: {
    type: DataTypes.STRING,
    allowNull: false
  },
  timestamp: {
    type: DataTypes.DATE
  },
  title: {
    type: DataTypes.STRING
  },
  content: {
    type: DataTypes.STRING
  },
  isRead: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  expireOn: {
    type: DataTypes.DATE
  }
}, {
  tableName: 'Notification'
});

module.exports = NotificationModel;