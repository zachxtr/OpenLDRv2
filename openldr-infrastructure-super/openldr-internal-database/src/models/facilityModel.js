const {DataTypes} = require("sequelize");
const {sequelize} = require('../utils/databaseUtil');

const FacilityModel = sequelize.define('Facility', {
  facilityId: {
    type: DataTypes.STRING(36),
    allowNull: false,
    primaryKey: true
  },
  facilityCode: {
    type: DataTypes.STRING,
    allowNull: false
  },
  facilityName: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  facilityType: {
    type: DataTypes.STRING,
    allowNull: false
  },
  description: {
    type: DataTypes.STRING,
    allowNull: false
  },
  countryCode: {
    type: DataTypes.STRING,
    allowNull: false
  },
  provinceCode: {
    type: DataTypes.STRING,
    allowNull: false
  },
  regionCode: {
    type: DataTypes.STRING,
    allowNull: false
  },
  districtCode: {
    type: DataTypes.STRING,
    allowNull: false
  },
  subDistrictCode: {
    type: DataTypes.STRING,
    allowNull: false
  },
  lattLong: {
    type: DataTypes.STRING,
    allowNull: false
  },
}, {
  tableName: 'Facility'
});

module.exports = FacilityModel;