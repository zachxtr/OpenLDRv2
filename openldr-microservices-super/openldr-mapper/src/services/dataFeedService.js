const { models } = require('@openldr/database');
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

module.exports = {
  getDataFeedById
}; 