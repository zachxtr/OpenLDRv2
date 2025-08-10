const { models } = require('@openldr/database');
const { PluginModel } = models;

async function getPluginById({pluginID}) {
  return await PluginModel.findByPk(pluginID);
}

module.exports = {
  getPluginById,
}