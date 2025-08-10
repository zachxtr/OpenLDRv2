const {models} = require('@openldr/database');
const {FacilityModel, DataFeedModel} = models;

async function createFacility({
                                facilityId,
                                facilityCode,
                                facilityName,
                                facilityType,
                                description,
                                countryCode,
                                provinceCode,
                                regionCode,
                                districtCode,
                                subDistrictCode,
                                lattLong
                              }) {
  try {
    return await FacilityModel.create({
      facilityId,
      facilityCode,
      facilityName,
      facilityType,
      description,
      countryCode,
      provinceCode,
      regionCode,
      districtCode,
      subDistrictCode,
      lattLong
    });
  } catch (error) {
    console.error('Error creating facility:', error);
    throw error;
  }
}

async function getFacilityById(facilityId) {
  try {
    return await FacilityModel.findByPk(facilityId, {
      include: [
        {
          model: DataFeedModel,
          as: 'dataFeeds',
          attributes: ['dataFeedId']
        }
      ]
    });
  } catch (error) {
    console.error('Error getting facility by ID:', error);
    throw error;
  }
}

async function getAllFacilities() {
  try {
    return await FacilityModel.findAll({
      include: [
        {
          model: DataFeedModel,
          as: 'dataFeeds',
          attributes: ['dataFeedId']
        }
      ]
    });
  } catch (error) {
    console.error('Error getting all facilities:', error);
    throw error;
  }
}

async function updateFacility({
                                facilityId,
                                facilityCode,
                                facilityName,
                                facilityType,
                                description,
                                countryCode,
                                provinceCode,
                                regionCode,
                                districtCode,
                                subDistrictCode,
                                lattLong
                              }) {

  try {
    return await FacilityModel.update({
      facilityCode,
      facilityName,
      facilityType,
      description,
      countryCode,
      provinceCode,
      regionCode,
      districtCode,
      subDistrictCode,
      lattLong
    }, {
      where: {facilityId}
    })
  } catch (error) {
    console.error('Error updating facility:', error);
    throw error;
  }
}

async function deleteFacility(facilityId) {

  try {
    return await FacilityModel.destroy({
      where: {facilityId}
    })
  } catch (error) {
    console.error('Error deleting facility:', error);
    throw error;
  }
}

module.exports = {
  createFacility,
  getFacilityById,
  getAllFacilities,
  updateFacility,
  deleteFacility
};