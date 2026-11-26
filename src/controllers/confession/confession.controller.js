const fs = require("fs/promises");
const path = require("path");
const Confession = require("../../services/Confession.service");
const ConfessionCategory = require("../../services/ConfessionCategory.service");
const limitAndSkipValidation = require("../../utils/limitAndSkipValidation");

const confessions = new Confession();
const categories = new ConfessionCategory();

// GET all confessions (public)
exports.getConfessions = async (req, res) => {
  try {
    const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );

    const allConfessions = await confessions.findAllConfessions(limit, skip);
    const total = await confessions.countConfessions();

    res.send({
      confessions: allConfessions,
      total,
      limit,
      skip,
    });
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to retrieve confessions" });
  }
};

// GET single confession (public, increments view count)
exports.getConfession = async (req, res) => {
  try {
    const { id } = req.params;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    // Increment view count
    await confessions.incrementViewCount(id);

    res.send(confession);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to retrieve confession" });
  }
};

// GET all categories (public)
exports.getCategories = async (req, res) => {
  try {
    const allCategories = await categories.findAllCategories();
    res.send({ categories: allCategories });
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to retrieve categories" });
  }
};

// GET category by name (public)
exports.getCategoryByName = async (req, res) => {
  try {
    const { name } = req.params;

    const category = await categories.findCategoryByName(name);
    if (!category) {
      return res.status(404).send({ error: "Category not found" });
    }

    res.send(category);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to retrieve category" });
  }
};

// POST create category (super admin only)
exports.createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).send({ error: "Category name is required" });
    }

    // Check if category already exists
    const existingCategory = await categories.findCategoryByName(name);
    if (existingCategory) {
      return res.status(400).send({ error: "Category already exists" });
    }

    const categoryData = {
      name,
      description: description || "",
    };

    const newCategory = await categories.createCategory(categoryData);
    res.send(newCategory);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to create category" });
  }
};

// PUT update category (super admin only)
exports.updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const category = await categories.findCategoryById(id);
    if (!category) {
      return res.status(404).send({ error: "Category not found" });
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;

    const updatedCategory = await categories.updateCategory(id, updateData);
    res.send(updatedCategory);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to update category" });
  }
};

// DELETE category (super admin only)
exports.deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const category = await categories.findCategoryById(id);
    if (!category) {
      return res.status(404).send({ error: "Category not found" });
    }

    // Remove category from all confessions that use it
    await confessions.removeCategoryFromConfessions(id);

    const deleted = await categories.deleteCategory(id);
    res.send({ message: "Category deleted successfully", category: deleted });
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to delete category" });
  }
};

// GET confessions by category ID (public)
exports.getConfessionsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );

    // Verify category exists
    const category = await categories.findCategoryById(categoryId);
    if (!category) {
      return res.status(404).send({ error: "Category not found" });
    }

    const categoryConfessions = await confessions.findConfessionsByCategory(
      categoryId,
      limit,
      skip
    );
    const total = await confessions.countConfessionsByCategoryId(categoryId);

    res.send({
      confessions: categoryConfessions,
      total,
      limit,
      skip,
    });
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to retrieve confessions" });
  }
};

// GET user's own confessions (authenticated)
exports.getMyConfessions = async (req, res) => {
  try {
    const userId = req.user._id;
    const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );

    const myConfessions = await confessions.findConfessionsByAuthor(
      userId,
      limit,
      skip
    );
    const total = await confessions.countConfessionsByAuthor(userId);

    res.send({
      confessions: myConfessions,
      total,
      limit,
      skip,
    });
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to retrieve confessions" });
  }
};

// POST create confession (guest+)
exports.createConfession = async (req, res) => {
  try {
    const { title, categoryId, isReal, story } = req.body;
    console.log("req.body: ", req.body);
    const userId = req.user._id;

    if (!title || !categoryId || !story) {
      return res
        .status(400)
        .send({ error: "Title, categoryId, and story are required" });
    }

    // Validate category exists
    const existingCategory = await categories.findCategoryById(categoryId);
    if (!existingCategory) {
      return res.status(400).send({ error: "Invalid category" });
    }

    let photo = "";
    if (req.file) {
      photo = `/confessions/${userId}/${req.file.filename}`;
    }

    const confessionData = {
      title,
      category: categoryId,
      isReal: isReal === true || isReal === "true",
      story,
      photo,
      author: userId,
      likes: [],
      dislikes: [],
      viewCount: 0,
      comments: [],
    };

    const newConfession = await confessions.createConfession(confessionData);
    const populatedConfession = await confessions.findConfessionById(
      newConfession._id
    );

    res.send(populatedConfession);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to create confession" });
  }
};

// PUT update confession (author only)
exports.updateConfession = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, categoryId, isReal, story } = req.body;
    const userId = req.user._id;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    // Check if user is the author
    if (confession.author._id.toString() !== userId.toString()) {
      return res
        .status(401)
        .send({ error: "Not authorized to update this confession" });
    }

    const updateData = {};
    if (title) updateData.title = title;
    if (categoryId) {
      // Validate category exists
      const existingCategory = await categories.findCategoryById(categoryId);
      if (!existingCategory) {
        return res.status(400).send({ error: "Invalid category" });
      }
      updateData.category = categoryId;
    }
    if (isReal !== undefined)
      updateData.isReal = isReal === true || isReal === "true";
    if (story) updateData.story = story;

    if (req.file) {
      updateData.photo = `/confessions/${userId}/${req.file.filename}`;
    }

    const updatedConfession = await confessions.updateConfession(id, updateData);
    res.send(updatedConfession);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to update confession" });
  }
};

// PUT update confession by admin (super admin only)
exports.adminUpdateConfession = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, categoryId, isReal, story } = req.body;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    const updateData = {};
    if (title) updateData.title = title;
    if (categoryId) {
      // Validate category exists
      const existingCategory = await categories.findCategoryById(categoryId);
      if (!existingCategory) {
        return res.status(400).send({ error: "Invalid category" });
      }
      updateData.category = categoryId;
    }
    if (isReal !== undefined)
      updateData.isReal = isReal === true || isReal === "true";
    if (story) updateData.story = story;

    // Handle photo upload
    if (req.file) {
      // Delete old photo if exists
      if (confession.photo) {
        try {
          const oldImagePath = path.join(__dirname, `../../../uploads${confession.photo}`);
          await fs.unlink(oldImagePath);
        } catch (e) {} // Ignore if file doesn't exist
      }
      updateData.photo = `/confessions/${confession.author._id}/${req.file.filename}`;
    }

    const updatedConfession = await confessions.updateConfession(id, updateData);
    res.send(updatedConfession);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to update confession" });
  }
};

// DELETE confession (author or admin)
exports.deleteConfession = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    const userRole = req.user.role;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    // Check if user is author or admin
    const isAuthor = confession.author._id.toString() === userId.toString();
    const isAdmin = userRole === "ADMIN" || userRole === "SUPER_ADMIN";

    if (!isAuthor && !isAdmin) {
      return res
        .status(401)
        .send({ error: "Not authorized to delete this confession" });
    }

    // Delete photo file if exists
    if (confession.photo) {
      try {
        const imagePath = path.join(__dirname, `../../../uploads${confession.photo}`);
        await fs.unlink(imagePath);
      } catch (e) {} // Ignore if file doesn't exist
    }

    const deleted = await confessions.deleteConfession(id);
    res.send({ message: "Confession deleted successfully", confession: deleted });
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to delete confession" });
  }
};

// POST like confession (guest+)
exports.likeConfession = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    const updated = await confessions.addLike(id, userId);
    res.send(updated);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to like confession" });
  }
};

// DELETE like (unlike) confession (guest+)
exports.unlikeConfession = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    const updated = await confessions.removeLike(id, userId);
    res.send(updated);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to unlike confession" });
  }
};

// POST dislike confession (guest+)
exports.dislikeConfession = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    const updated = await confessions.addDislike(id, userId);
    res.send(updated);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to dislike confession" });
  }
};

// DELETE dislike (undislike) confession (guest+)
exports.undislikeConfession = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    const updated = await confessions.removeDislike(id, userId);
    res.send(updated);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to undislike confession" });
  }
};

// GET single comment (public)
exports.getComment = async (req, res) => {
  try {
    const { id, commentId } = req.params;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    const comment = confession.comments.find(
      (c) => c._id.toString() === commentId
    );
    if (!comment) {
      return res.status(404).send({ error: "Comment not found" });
    }

    res.send(comment);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to retrieve comment" });
  }
};

// GET comments for confession (public, paginated)
exports.getComments = async (req, res) => {
  try {
    const { id } = req.params;
    const { limit, skip } = limitAndSkipValidation.limitAndSkipValues(
      req.query.limit,
      req.query.skip
    );

    const result = await confessions.getCommentsPaginated(id, limit, skip);
    if (!result) {
      return res.status(404).send({ error: "Confession not found" });
    }

    res.send({
      comments: result.comments,
      total: result.total,
      limit,
      skip,
    });
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to retrieve comments" });
  }
};

// POST add comment to confession (guest+)
exports.addComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;
    const userId = req.user._id;

    if (!text) {
      return res.status(400).send({ error: "Comment text is required" });
    }

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    const commentData = {
      author: userId,
      text,
      createdAt: new Date(),
    };

    const updated = await confessions.addComment(id, commentData);

    // Return only the newly added comment (last one in array)
    const newComment = updated.comments[updated.comments.length - 1];
    res.send(newComment);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to add comment" });
  }
};

// DELETE comment from confession (comment author or admin)
exports.deleteComment = async (req, res) => {
  try {
    const { id, commentId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    const confession = await confessions.findConfessionById(id);
    if (!confession) {
      return res.status(404).send({ error: "Confession not found" });
    }

    // Find the comment
    const comment = confession.comments.find(
      (c) => c._id.toString() === commentId
    );
    if (!comment) {
      return res.status(404).send({ error: "Comment not found" });
    }

    // Check if user is comment author or admin
    const isCommentAuthor = comment.author._id.toString() === userId.toString();
    const isAdmin = userRole === "ADMIN" || userRole === "SUPER_ADMIN";

    if (!isCommentAuthor && !isAdmin) {
      return res
        .status(401)
        .send({ error: "Not authorized to delete this comment" });
    }

    const updated = await confessions.removeComment(id, commentId);
    res.send(updated);
  } catch (err) {
    console.error(err);
    res.status(400).send({ error: "Failed to delete comment" });
  }
};
