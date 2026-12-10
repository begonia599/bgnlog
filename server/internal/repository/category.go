package repository

import (
	"blog-server/internal/model"

	"gorm.io/gorm"
)

type CategoryRepository struct {
	db *gorm.DB
}

func NewCategoryRepository(db *gorm.DB) *CategoryRepository {
	return &CategoryRepository{db: db}
}

// List returns categories ordered for display; categoryType "" means all kinds.
func (r *CategoryRepository) List(categoryType string) ([]model.Category, error) {
	var categories []model.Category
	query := r.db.Order("sort_order ASC, id ASC")
	if categoryType != "" {
		query = query.Where("type = ?", categoryType)
	}
	err := query.Find(&categories).Error
	return categories, err
}

// PublishedCounts returns category id -> number of published articles of the
// category's own kind.
func (r *CategoryRepository) PublishedCounts() (map[uint]int64, error) {
	var rows []struct {
		ID uint
		N  int64
	}
	err := r.db.Table("articles").
		Select("articles.category_id AS id, COUNT(*) AS n").
		Joins("JOIN categories ON categories.id = articles.category_id AND categories.type = articles.type").
		Where("articles.status = ?", "published").
		Group("articles.category_id").
		Scan(&rows).Error
	counts := make(map[uint]int64, len(rows))
	for _, row := range rows {
		counts[row.ID] = row.N
	}
	return counts, err
}

func (r *CategoryRepository) GetByID(id uint) (*model.Category, error) {
	var cat model.Category
	err := r.db.First(&cat, id).Error
	return &cat, err
}

func (r *CategoryRepository) GetBySlug(slug string) (*model.Category, error) {
	var cat model.Category
	err := r.db.Where("slug = ?", slug).First(&cat).Error
	return &cat, err
}

func (r *CategoryRepository) Create(cat *model.Category) error {
	return r.db.Create(cat).Error
}

func (r *CategoryRepository) Update(cat *model.Category) error {
	return r.db.Save(cat).Error
}

func (r *CategoryRepository) Delete(id uint) error {
	return r.db.Delete(&model.Category{}, id).Error
}
