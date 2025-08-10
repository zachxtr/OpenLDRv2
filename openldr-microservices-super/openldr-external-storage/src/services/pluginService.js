const { models } = require('@openldr/database');
const { PluginModel } = models;

// get the plugin by id
async function getPluginById({ pluginID }) {
  const plugin = await PluginModel.findByPk(pluginID);
  return plugin;
}

module.exports = {
  getPluginById
}; 