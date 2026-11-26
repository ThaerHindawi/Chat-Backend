const User = require('../services/User.service');
const users = new User();

module.exports = async (req, res, next) => {
    const loggedUser = req.user;
    try {   
        // check if user is blocked             
        const exists = await users.findBlockedUser(loggedUser._id);
        console.log(exists);
        if (!exists) {
            return next();
        }
        // if user is blocked return access denied
        return res.status(401).send({ 
            error: 'access denied user is blocked'
        });
    } catch (err) {
        return res.status(401).send({
            error: 'access denied user is blocked'
        });
    }
};