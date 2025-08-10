const express = require('express');
const authService = require("../services/authService");
const {getAllUsers} = require("../services/userService");
const router = express.Router();

router.post('/create-user', async (req, res) => {

  const {firstName, lastName, email, phoneNumber, temporaryPassword} = req.body;

  try {
    const newUser = await authService.createUser({
      firstName: firstName,
      lastName: lastName,
      email: email,
      phoneNumber: phoneNumber,
      temporaryPassword: temporaryPassword
    })

    res.status(200).json(newUser);
  } catch (error) {
    res.status(500).send(error.response.data || error.message);
  }
})

router.get("", async (req, res) => {
  const users = await getAllUsers();

  res.status(200).json(users);
})

router.put("/update-user/:id", async (req, res) => {

  const { id } = req.params;
  const { firstName, lastName, email, phoneNumber } = req.body;

  try {

    await authService.updateUser({
      userId: id,
      firstName: firstName,
      lastName: lastName,
      email: email,
      phoneNumber: phoneNumber,
    })

    res.status(200).send(`User updated successfully`);
  } catch (error) {
    console.error(error);

    res.status(500).send(error.message);
  }

})

router.delete("/delete-user/:id", async (req, res) => {

  const { id } = req.params;

  try {
    await authService.deleteUser(id)
    res.status(200).send(`User deleted successfully`);
  } catch (error) {
    console.error(error);

    res.status(500).send(error.message);
  }
})

module.exports = router;