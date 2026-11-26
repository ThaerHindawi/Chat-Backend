const BanIP = require('../services/banIP.service');
const User = require('../services/User.service');

const banIP = new BanIP();
const users = new User();

module.exports = async (req, res, next) => {
    const IP = req.ip;
    try {
        // check if IP is blocked
        const exists = await banIP.exists(IP);
        if (!exists) {
            // if not go next
            return next();
        }
        // if blocked return access denied
        return res.status(401).send({
            error: 'access denied IP is blocked'
        });
    } catch (err) {
        return res.status(401).send({
            error: 'access denied IP is blocked'
        });
    }
};