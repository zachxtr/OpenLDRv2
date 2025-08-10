const {models} = require('@openldr/database');
const {UserModel} = models;

async function createUser({userId, username, email, firstName, lastName, phoneNumber, role, facilityId}) {
  try {
    return await UserModel.create({
      userId,
      username,
      email,
      firstName,
      lastName,
      phoneNumber,
      role,
      facilityId
    });
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
}

async function getUserById(userId) {
  try {
    return await UserModel.findByPk(userId);
  } catch (error) {
    console.error('Error getting user by ID:', error);
    throw error;
  }
}

async function getUserByUsername(username) {
  try {
    return await UserModel.findOne({
      where: {
        username
      }
    });
  } catch (error) {
    console.error('Error getting user by username:', error);
    throw error;
  }
}

async function getAllUsers() {

  try {
    return UserModel.findAll();
  } catch (error) {
    console.error('Error getting all users:', error);
    throw error;
  }
}

async function updateUser({userId, firstName, lastName, email, phoneNumber}) {

  try {
    return await UserModel.update({firstName, lastName, email, phoneNumber}, {
      where: {userId}
    });
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
}

async function deleteUser(userId) {

  try {
    return await UserModel.destroy({
      where: {userId}
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    throw error;
  }
}

module.exports = {
  createUser,
  getUserById,
  getUserByUsername,
  getAllUsers,
  updateUser,
  deleteUser
};