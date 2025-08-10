# Setting Up a New Datafeed and Configuring HL7 Message Creation

This document provides step-by-step instructions for creating the necessary resources to set up a new datafeed in the system, retrieving client credentials, and updating a script to generate HL7 messages. These steps assume you have access to the administrative interface and the relevant script files.

## Prerequisites
- Administrative access to the system's dashboard or management console.
- Access to the script file `createHL7MessagesMulti.sh` (typically located in your project's scripts directory).
- Basic familiarity with the system's resource creation workflow (e.g., facilities, projects, use cases, plugins, and datafeeds).

## Step-by-Step Guide

1. **Create a Facility**  
   Navigate to the Facilities section in the dashboard.
    - Click "Create New Facility."
    - Enter the required details (e.g., name, description, location).
    - Save the facility. Note the facility ID for later use.

2. **Create a Project**  
   Go to the Projects section.
    - Click "Create New Project."
    - Provide project details (e.g., name, associated facility from Step 1, objectives).
    - Save the project. Note the project ID.

3. **Create a Use Case**  
   Access the Use Cases section.
    - Click "Create New Use Case."
    - Input use case information (e.g., name, description, linked project from Step 2).
    - Save the use case. Note the use case ID.

4. **Create New Schema, Recipient, and Mapper Plugins**  
   Proceed to the Plugins or Extensions section.
    - **Schema Plugin:** Create a new schema plugin tailored to your data structure (e.g., define fields, validations). Save and note the schema ID.
    - **Recipient Plugin:** Create a recipient plugin for handling data destinations (e.g., endpoints, formats). Save and note the recipient ID.
    - **Mapper Plugin:** Create a mapper plugin to transform data between formats (e.g., mapping rules). Save and note the mapper ID.

5. **Create a New Datafeed Using the Newly Created Resources**  
   Navigate to the Datafeeds section.
    - Click "Create New Datafeed."
    - Associate the datafeed with:
        - The facility from Step 1.
        - The project from Step 2.
        - The use case from Step 3.
        - The schema, recipient, and mapper plugins from Step 4.
    - Configure any additional settings (e.g., data sources, frequency).
    - Save the datafeed.

6. **Retrieve Client ID and Client Secret**  
   After creating the datafeed:
    - Locate the new datafeed in the list.
    - Click the ellipsis (...) menu next to it.
    - Select "Client Details."
    - Copy the displayed Client ID and Client Secret. These credentials are required for authentication in subsequent steps.  
      **Note:** Store these securely, as they may not be retrievable later.

7. **Update the HL7 Message Creation Script**  
   Open the script file `createHL7MessagesMulti.sh` in a text editor.
    - Locate the line: `declare -a credential_pairs=(`.
    - Add a new entry to the array in the format: `"client_id:client_secret"`, replacing `client_id` and `client_secret` with the values from Step 6.  
      Example:
      ```
      declare -a credential_pairs=(
          "existing_id1:existing_secret1"
          "your_new_client_id:your_new_client_secret"
      )
      ```  
    - Save the file.

8. **Run the Script**  
   Execute the script in your terminal or command prompt:
   ```
   ./createHL7MessagesMulti.sh
   ```  
    - Monitor the output for any errors. The script will now use the new credentials to generate HL7 messages.

## Troubleshooting
- If resource creation fails, check for missing dependencies or permissions.
- Ensure the script is executable (run `chmod +x createHL7MessagesMulti.sh` if needed).
- For script errors, verify the credential format and array syntax.
- If Client ID/Secret are invalid, recreate the datafeed or check system logs.

## Additional Notes
- This process integrates resources for data processing in HL7 format, commonly used in healthcare interoperability.
- Always test in a staging environment before production.
- For advanced configurations, refer to the system's API documentation or contact support.

Last Updated: July 30, 2025