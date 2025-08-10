const NotificationModel = require('../models/notificationModel');

async function createNotification({
    type,
    timestamp,
    title,
    content
}) {

  return NotificationModel.create({
    notificationType: type,
    timestamp,
    title,
    content
  })
}

module.exports = {
    createNotification
  }