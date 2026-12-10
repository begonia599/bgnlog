package model

import "time"

type Category struct {
	ID          uint   `gorm:"primaryKey" json:"id"`
	Name        string `gorm:"size:100;uniqueIndex;not null" json:"name"`
	Slug        string `gorm:"size:100;uniqueIndex;not null" json:"slug"`
	Description string `gorm:"size:500" json:"description"`
	SortOrder   int    `gorm:"default:0" json:"sort_order"`
	// Type scopes the category to 文稿 ("post") or 手记 ("note"); each kind
	// has its own set of categories.
	Type      string    `gorm:"size:20;default:post;not null;index" json:"type"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	// ArticleCount is the number of published articles in the category
	// (filled on list, not stored).
	ArticleCount int64 `gorm:"-" json:"article_count"`
}
