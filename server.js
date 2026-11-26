const server = require("./index.js");
const connection = require("./connect");
const PORT = process.env.PORT || 3001;

const {createSuperAdmin, createMaxFileSize, createOTPEmailInfo, createWebsiteSettings, createPageSEO, createWebsiteInfo} = require("./src/seeders/seeders.js");

// connect to mongo and start server on port 3001
connection
  .connect()
  .then(
    server.listen(PORT, '0.0.0.0', () => {
      createSuperAdmin();
      createMaxFileSize();
      createOTPEmailInfo();
      createWebsiteSettings();
      createPageSEO();
      createWebsiteInfo();
      console.log(`Listening to server http://localhost:${PORT}`);
    })
  )
  .catch(() => console.log("Didn't open port"));

module.exports = {
  connection,
};
