module.exports = (req, res, next) => {
    // random UUID
    if (req.header('api-key') === '903ce40b-e1f5-4cf0-8dd6-8a0955a8be85') {
        return next();
    }
    return res.status(401).send({
        error: 'access denied api key is wrong'
    });
}