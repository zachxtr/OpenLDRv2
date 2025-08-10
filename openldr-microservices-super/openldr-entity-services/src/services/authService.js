const keycloakUtil = require("../utils/keycloakUtil");
const userService = require("./userService");

async function createUser({email, firstName, lastName, phoneNumber, temporaryPassword}) {

  try {
    const keycloakUser = await keycloakUtil.createUser({
      email, firstName, lastName, phoneNumber, temporaryPassword
    })
    return await userService.createUser({
      userId: keycloakUser['id'],
      email, firstName, lastName, phoneNumber
    })

  } catch (error) {
    throw error;
  }
}

async function updateUser({userId, email, firstName, lastName, phoneNumber}) {

  try {
    await keycloakUtil.updateUser({
      userId, email, firstName, lastName, phoneNumber
    })
    await userService.updateUser({userId, email, firstName, lastName, phoneNumber})
  } catch (error) {
    throw error;
  }
}

async function deleteUser(id) {

  try {
    await keycloakUtil.deleteUser(id)
    await userService.deleteUser(id)
  } catch (error) {
    throw error;
  }
}

module.exports = {
  createUser,
  updateUser,
  deleteUser
}