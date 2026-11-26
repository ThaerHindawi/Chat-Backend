const ConfessionCategoryModel = require("../models/ConfessionCategory.model");

module.exports = class ConfessionCategory {
  constructor() {}

  // Create a new category
  createCategory(categoryData) {
    return ConfessionCategoryModel.create(categoryData);
  }

  // Find all categories
  findAllCategories() {
    return ConfessionCategoryModel.find({ status: 1 }).sort({ name: 1 });
  }

  // Find category by ID
  findCategoryById(id) {
    return ConfessionCategoryModel.findById(id);
  }

  // Find category by name
  findCategoryByName(name) {
    return ConfessionCategoryModel.findOne({ name: name, status: 1 });
  }

  // Update category
  updateCategory(id, categoryData) {
    return ConfessionCategoryModel.findByIdAndUpdate(
      id,
      { ...categoryData, updatedAt: new Date() },
      { new: true }
    );
  }

  // Delete category
  deleteCategory(id) {
    return ConfessionCategoryModel.findByIdAndDelete(id);
  }

  // Count categories
  countCategories() {
    return ConfessionCategoryModel.countDocuments({ status: 1 });
  }
};
