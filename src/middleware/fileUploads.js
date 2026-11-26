const multer = require("multer");
const fs = require("fs");
const MaxFileSize = require("../services/MaxFileSize.service");
const maxFileSize = new MaxFileSize();

function fileUploads(fileName) {
  const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      const folderName = `./uploads/${fileName}/${req.user.id}`;
      try {
        file.originalname = Buffer.from(file.originalname, 'latin1').toString('utf-8');
        //check folder if exist if not create new one
        if (!fs.existsSync(folderName)) {
          fs.mkdirSync(folderName, {recursive: true});
        }
      } catch (err) {
        console.error(err);
      } finally {
        cb(null, folderName);
      }
    },
    filename: function (req, file, cb) {
      cb(null, Date.now() + "_" + file.originalname.split(" ").join("_"));
    },
  });
  const fileFilter = async (req, file, cb) => {
    let fileSize = await maxFileSize.findMaxFileSize();
    // reject a file if it is not in this list and return cb(null, false)
    // console.log(file);

    if (req.header("Content-Length") <= fileSize.maxFileSize) {
      if (
        file.mimetype === "image/jpeg" ||
        file.mimetype === "image/webp" ||
        file.mimetype === "image/png" ||
        file.mimetype === "image/jpg" ||
        file.mimetype === "image/gif" ||
        file.mimetype === "video/mp4" ||
        file.mimetype === "audio/mp3" ||
        file.mimetype === "audio/mpeg" ||
        file.mimetype === "audio/mp4" ||
        file.mimetype === "audio/wav" ||
        file.mimetype === "application/pdf" ||
        file.mimetype === "application/doc" ||
        file.mimetype === "application/docx" ||
        file.mimetype === "application/elx" ||
        file.mimetype === "application/elsx" ||
        file.mimetype === "image/svg" ||
        file.mimetype === "image/svg+xml" ||
        file.mimetype === "application/octet-stream" ||
        file.mimetype === "application/zip" ||
        file.mimetype === "application/rar"
      ) {
        console.log(req.body);
        console.log(file);
        cb(null, true);
      } else {
        cb(null, false);
      }
    } else {
      cb(
        {
          error: `File are too big max size allowed is ${
            fileSize.maxFileSize / (1024 * 1024)
          } MB`,
        },
        false
      );
    }
  };
  return multer({
    storage: storage,
    fileFilter: fileFilter,
  });
}

module.exports = fileUploads;
