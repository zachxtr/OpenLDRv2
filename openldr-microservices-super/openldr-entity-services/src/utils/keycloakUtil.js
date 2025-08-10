const KcAdminClient = require('@keycloak/keycloak-admin-client').default;
// import KcAdminClient from '@keycloak/keycloak-admin-client';

// Check for required environment variables
if (!process.env.KEYCLOAK_CLIENT_ID || !process.env.KEYCLOAK_CLIENT_SECRET || !process.env.KEYCLOAK_REALM) {
  throw new Error('Keycloak credentials not found in environment variables');
}

// connect to keycloak service using Docker network name
const kcAdminClient = new KcAdminClient({
  baseUrl: `http://keycloak:${process.env.KEYCLOAK_PORT}`,
  realmName: process.env.KEYCLOAK_REALM,
});

kcAdminClient.auth({
  grantType: 'client_credentials',
  clientId: process.env.KEYCLOAK_CLIENT_ID,
  clientSecret: process.env.KEYCLOAK_CLIENT_SECRET,
}).then();

setInterval(async () => kcAdminClient.auth({
  grantType: 'client_credentials',
  clientId: process.env.KEYCLOAK_CLIENT_ID,
  clientSecret: process.env.KEYCLOAK_CLIENT_SECRET,
}), 300 * 1000) // 600 seconds

async function createUser({userName, email, firstName, lastName, phoneNumber, temporaryPassword}) {

  try {
    return await kcAdminClient.users.create({
      username: email,
      email: email,
      firstName: firstName,
      lastName: lastName,
      attributes: {
        phoneNumber: phoneNumber,
      },
      credentials: [{
        temporary: true,
        type: "password",
        value: temporaryPassword,
      }],
      enabled: true
    });
  } catch (error) {
    throw error;
  }
}

async function updateUser({userId, email, firstName, lastName, phoneNumber}) {

  try {
    return await kcAdminClient.users.update(
      {id: userId},
      {
        id: userId,
        firstName: firstName,
        lastName: lastName,
        email: email,
        attributes: {
          phoneNumber: phoneNumber
        },
      })
  } catch (error) {
    throw error;
  }
}

async function createClient({id, name}) {

  try {
    return await kcAdminClient.clients.create({
      id: id,
      name: name,
      authorizationServicesEnabled: true,
      serviceAccountsEnabled: true
    });
  } catch (error) {
    throw error;
  }
}

async function deleteClient(id) {
  try {
    return await kcAdminClient.clients.del({
      id: id
    });
  } catch (error) {
    throw error;
  }
}

async function getClientSecret(id) {

  try {
    return await kcAdminClient.clients.getClientSecret({
      id: id
    })
  } catch (error) {
    throw error;
  }
}

async function resetClientSecret(id) {

  try {
    return await kcAdminClient.clients.generateNewClientSecret({
      id: id
    })
  } catch (error) {
    throw error;
  }
}

async function deleteUser(id) {

  try {
    await kcAdminClient.users.del({
      id: id,
      realm: kcAdminClient.realmName
    })
  } catch (error) {
    throw error;
  }
}

module.exports = {
  createUser,
  updateUser,
  createClient,
  deleteClient,
  getClientSecret,
  resetClientSecret,
  deleteUser,
}

