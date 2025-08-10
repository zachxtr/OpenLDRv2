const { models } = require('@openldr/database');
const { FacilityModel } = models;

// get the facility by id
async function getFacilityById(facilityId) {
  const facility = await FacilityModel.findByPk(facilityId);
  return facility;
}

module.exports = {
  getFacilityById
}; 