const { Sequelize } = require('sequelize');

/**
 * Flag to determine if the application is running inside a Docker container.
 * This affects how we connect to the database:
 * - Inside container: Use Docker service name (openldr-db)
 * - Outside container: Use localhost
 */
const isRunningInContainer = process.env.RUNNING_IN_CONTAINER === 'true';

/**
 * Sequelize instance for database connection
 */
const sequelize = new Sequelize('openldr', process.env.MYSQL_USER || 'admin', process.env.MYSQL_PASSWORD || 'admin', {
  host: isRunningInContainer ? 'openldr-db' : 'localhost',
  port: process.env.MYSQL_PORT || 3306,
  dialect: 'mysql',
  logging: false,
  pool: {
    max: 5,      // Maximum number of connection in pool
    min: 0,      // Minimum number of connection in pool
    acquire: 30000, // Maximum time (ms) that pool will try to get connection before throwing error
    idle: 10000    // Maximum time (ms) that a connection can be idle before being released
  }
});

/**
 * Initialize the database connection
 * @throws {Error} If connection cannot be established
 * @returns {Promise<void>}
 */
async function initDatabase() {
  try {
    await sequelize.authenticate();
    console.log('Database connection established successfully.');
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    throw error;
  }
}

module.exports = {
  sequelize,
  initDatabase
};
