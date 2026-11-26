const mongoose = require('mongoose');
const uri = 'mongodb://localhost:27017/Chatting';

// connect to mongo if connected successfully it will return resolve promise otherwise return reject 
function connect() {
  return new Promise((resolve, reject) => {
    mongoose.connect(uri)
      .then((res, err) => {
        mongoose.set('toJSON', {
          virtuals: true,
          transform: (doc, converted) => {
            delete converted.__v;
            delete converted._id;
          }
        });
        console.log("Mongoose default connection is open to ", uri);
        if (err) return reject(err);
        resolve();
      })
      .catch(err => console.log(err));
  });
}

// close monge it will disconnect 
function close() {
  console.log("disconnect to db")
  return mongoose.disconnect();
}

module.exports = {
  connect,
  close
};