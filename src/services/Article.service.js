const ArticleModel = require("../models/Article.model");

module.exports = class Article {
  constructor() {}

  // create Article
  createArticle(Article) {
    const result = ArticleModel.create(Article);
    return result;
  }

  // find Articles
  findArticles(limit = 20, skip = 0) {
    const result = ArticleModel.find({})
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip);
    return result;
  }

  // find all sling articles
  findAllSlingArticles() {
    const result = ArticleModel.find({}, {
      sling: 1
    });
    return result;
  } 

  // find Articles
  findSuggestedArticles(ArticleId, limit = 8, skip = 0) {
    const result = ArticleModel.find({ _id: { $ne: ArticleId } })
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip);
    return result;
  }

  // find Article
  findArticleById(id) {
    const result = ArticleModel.findOne({
      _id: id,
    });
    return result;
  }

  // find Article
  findArticle(sling) {
    const result = ArticleModel.findOne({
      sling: sling,
    });
    return result;
  }

  // update Article
  updateArticle(id, article) {
    console.log(article);
    const result = ArticleModel.findOneAndUpdate(
      {
        _id: id,
      },
      article,
      {
        new: true,
      }
    );
    return result;
  }

  // delete Article
  deleteArticle(id) {
    const result = ArticleModel.findOneAndDelete({
      _id: id,
    });
    return result;
  }

  countAllArticles() {
    const result = ArticleModel.countDocuments({});
    return result;
  }
};
