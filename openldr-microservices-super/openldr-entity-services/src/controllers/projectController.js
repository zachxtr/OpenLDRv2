const express = require('express');
const projectService = require("../services/projectService");
const {v4: uuidv4} = require("uuid");
const router = express.Router();

router.post('/create-project', async (req, res) => {

  const {projectName, description, isEnabled} = req.body;

  try {
    const projectId = await uuidv4();

    const project = await projectService.createProject({
      projectId,
      projectName,
      description,
      isEnabled
    });

    res.status(200).json(project);
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).send(`Failed to create project: ${error.message}`);
  }
});

router.get("", async (req, res) => {
  const isEnabled = req.query.isEnabled;
  const projects = await projectService.getAllProjects(isEnabled)

  res.status(200).json(projects)
});

router.put("/update-project/:id", async (req, res) => {

  const { id } = req.params;
  const {projectName, description, isEnabled} = req.body;

  try {
    await projectService.updateProject({
      projectId: id,
      projectName: projectName,
      description: description,
      isEnabled: isEnabled,
    })

    res.status(200).send(`Project updated successfully.`);
  } catch (error) {
    console.error(error);

    res.status(500).send(`Failed to update project (${JSON.stringify(error.response ? error.response.data : error.message, null, 2)})`);
  }

})

router.delete("/delete-project/:id", async (req, res) => {

  const { id } = req.params;

  try {
    await projectService.deleteProject(id)

    res.status(200).send(`Project deleted successfully.`);
  } catch (error) {
    console.error(error);

    res.status(500).send(`Failed to delete project (${JSON.stringify(error.response ? error.response.data : error.message, null, 2)})`);
  }
})

module.exports = router;