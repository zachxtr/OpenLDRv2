const { models } = require('@openldr/database');
const { DataFeedModel } = models;


async function getDataFeedById(dataFeedId) {
  try {
    return await DataFeedModel.findByPk(dataFeedId);
  } catch (error) {
    console.error('Error getting data feed by ID:', error);
    throw error;
  }
}

async function getDataFeedByPluginIds({facilityId, schemaPluginId, mapperPluginId}) {
  try {
    return await DataFeedModel.findAll({
      where: {
        facilityId,
        schemaPluginId,
        mapperPluginId
      }
    });
  } catch (error) {
    console.error('Error getting data feed by plugin IDs:', error);
    throw error;
  }
}

module.exports = {
  getDataFeedById,
  getDataFeedByPluginIds,
};