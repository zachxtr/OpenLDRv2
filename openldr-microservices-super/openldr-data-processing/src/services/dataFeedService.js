const { models } = require('@openldr/database');
const { Sequelize } = require('sequelize');
const { DataFeedModel, ProjectModel, UseCaseModel } = models;

// get the data feed by id and include the associated project and use case
async function getDataFeedById(dataFeedId) {

  const dataFeed = await DataFeedModel.findByPk(dataFeedId, {
    include: [
      {
        model: ProjectModel,
        as: 'Project',
        attributes: ['projectId', 'projectName', 'description', 'isEnabled']
      },
      {
        model: UseCaseModel,
        as: 'UseCase',
        attributes: ['useCaseId', 'useCaseName', 'description', 'isEnabled']
      }
    ]
  });

  return dataFeed;
}

// get the default manual entry data feed for a facility
// finds the most recent data feed for the facility with use case containing "Manual"
async function getDefaultManualEntryDataFeed(facilityId) {
  const dataFeed = await DataFeedModel.findOne({
    where: {
      facilityId: facilityId,
      isEnabled: true
    },
    include: [
      {
        model: ProjectModel,
        as: 'Project',
        attributes: ['projectId', 'projectName', 'description', 'isEnabled']
      },
      {
        model: UseCaseModel,
        as: 'UseCase',
        where: {
          useCaseName: {
            [Sequelize.Op.like]: '%Manual%'
          },
          isEnabled: true
        },
        attributes: ['useCaseId', 'useCaseName', 'description', 'isEnabled']
      }
    ],
    order: [['createdAt', 'DESC']]
  });

  return dataFeed;
}

module.exports = {
  getDataFeedById,
  getDefaultManualEntryDataFeed
}; 