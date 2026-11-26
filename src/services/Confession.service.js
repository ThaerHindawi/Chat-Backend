const ConfessionModel = require("../models/Confession.model");

module.exports = class Confession {
  constructor() {}

  // Create a new confession
  createConfession(confessionData) {
    return ConfessionModel.create(confessionData);
  }

  // Find all confessions with pagination
  findAllConfessions(limit = 20, skip = 0) {
    return ConfessionModel.find({ status: 1 })
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip)
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Find confession by ID
  findConfessionById(id) {
    return ConfessionModel.findOne({ _id: id })
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Find confessions by category ID
  findConfessionsByCategory(categoryId, limit = 20, skip = 0) {
    return ConfessionModel.find({ category: categoryId, status: 1 })
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip)
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Find confessions by author
  findConfessionsByAuthor(userId, limit = 20, skip = 0) {
    return ConfessionModel.find({ author: userId })
      .sort({ _id: -1 })
      .limit(limit)
      .skip(skip)
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Remove category from all confessions (set to null)
  removeCategoryFromConfessions(categoryId) {
    return ConfessionModel.updateMany(
      { category: categoryId },
      { $unset: { category: "" } }
    );
  }

  // Count confessions by category ID
  countConfessionsByCategoryId(categoryId) {
    return ConfessionModel.countDocuments({ category: categoryId, status: 1 });
  }

  // Add like to confession
  addLike(confessionId, userId) {
    return ConfessionModel.findByIdAndUpdate(
      confessionId,
      {
        $addToSet: { likes: userId },
        $pull: { dislikes: userId },
      },
      { new: true }
    )
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Remove like from confession
  removeLike(confessionId, userId) {
    return ConfessionModel.findByIdAndUpdate(
      confessionId,
      { $pull: { likes: userId } },
      { new: true }
    )
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Add dislike to confession
  addDislike(confessionId, userId) {
    return ConfessionModel.findByIdAndUpdate(
      confessionId,
      {
        $addToSet: { dislikes: userId },
        $pull: { likes: userId },
      },
      { new: true }
    )
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Remove dislike from confession
  removeDislike(confessionId, userId) {
    return ConfessionModel.findByIdAndUpdate(
      confessionId,
      { $pull: { dislikes: userId } },
      { new: true }
    )
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Increment view count
  incrementViewCount(confessionId) {
    return ConfessionModel.findByIdAndUpdate(
      confessionId,
      { $inc: { viewCount: 1 } },
      { new: true }
    );
  }

  // Add comment to confession
  addComment(confessionId, commentData) {
    return ConfessionModel.findByIdAndUpdate(
      confessionId,
      { $push: { comments: commentData } },
      { new: true }
    )
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Remove comment from confession
  removeComment(confessionId, commentId) {
    return ConfessionModel.findByIdAndUpdate(
      confessionId,
      { $pull: { comments: { _id: commentId } } },
      { new: true }
    )
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Update confession
  updateConfession(id, confessionData) {
    return ConfessionModel.findByIdAndUpdate(
      id,
      { ...confessionData, updatedAt: new Date() },
      { new: true }
    )
      .populate("author", { username: 1, icon: 1, role: 1 })
      .populate("category", { name: 1, description: 1 })
      .populate("comments.author", { username: 1, icon: 1 });
  }

  // Delete confession
  deleteConfession(id) {
    return ConfessionModel.findByIdAndDelete(id);
  }

  // Count all confessions
  countConfessions() {
    return ConfessionModel.countDocuments({ status: 1 });
  }

  // Count confessions by category
  countConfessionsByCategory(category) {
    return ConfessionModel.countDocuments({ category: category, status: 1 });
  }

  // Count confessions by author
  countConfessionsByAuthor(userId) {
    return ConfessionModel.countDocuments({ author: userId });
  }

  // Find comment by ID within a confession
  findCommentById(confessionId, commentId) {
    return ConfessionModel.findOne(
      { _id: confessionId, "comments._id": commentId },
      { "comments.$": 1 }
    );
  }

  // Get all unique categories
  getAllCategories() {
    return ConfessionModel.distinct("category", { status: 1 });
  }

  // Get paginated comments for a confession
  async getCommentsPaginated(confessionId, limit = 20, skip = 0) {
    const result = await ConfessionModel.aggregate([
      { $match: { _id: new (require("mongoose").Types.ObjectId)(confessionId) } },
      {
        $project: {
          totalComments: { $size: "$comments" },
          comments: {
            $slice: [
              { $sortArray: { input: "$comments", sortBy: { createdAt: -1 } } },
              skip,
              limit,
            ],
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "comments.author",
          foreignField: "_id",
          as: "commentAuthors",
          pipeline: [{ $project: { username: 1, icon: 1 } }],
        },
      },
    ]);

    if (!result || result.length === 0) {
      return null;
    }

    // Map authors to comments
    const { comments, totalComments, commentAuthors } = result[0];
    const authorMap = new Map(
      commentAuthors.map((author) => [author._id.toString(), author])
    );

    const populatedComments = comments.map((comment) => ({
      ...comment,
      author: authorMap.get(comment.author.toString()) || comment.author,
    }));

    return {
      comments: populatedComments,
      total: totalComments,
    };
  }

  // Delete all confessions by author
  deleteConfessionsByAuthor(userId) {
    return ConfessionModel.deleteMany({ author: userId });
  }

  // Find confessions with photos by author (for cleanup)
  findConfessionsByAuthorWithPhotos(userId) {
    return ConfessionModel.find(
      { author: userId, photo: { $ne: "" } },
      { photo: 1 }
    );
  }
};
