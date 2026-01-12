package models

import (
	"time"

	"github.com/google/uuid"
	"github.com/lib/pq"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type Contact struct {
	ID               string         `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	FirstName        string         `json:"firstName" gorm:"not null" binding:"required"`
	LastName         string         `json:"lastName" gorm:"not null" binding:"required"`
	Email            *string        `json:"email" gorm:""`
	Phone            *string        `json:"phone" gorm:"" binding:""`
	Tags             pq.StringArray `json:"tags" gorm:"type:text[]" binding:"-"`
	Addresses        []Address      `json:"addresses" gorm:"foreignKey:ContactID"`
	CreatedAt        time.Time      `json:"createdAt"`
	UpdatedAt        time.Time      `json:"updatedAt"`
}

type Address struct {
	ID               string    `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	ContactID        *string   `json:"contactId" gorm:"type:uuid"`
	Contact          *Contact  `json:"contact,omitempty" gorm:"foreignKey:ContactID"`
	Street           string    `json:"street" gorm:"not null" binding:"required"`
	Street2          string    `json:"street2" gorm:""`
	City             string    `json:"city" gorm:"not null" binding:"required"`
	State            string    `json:"state" gorm:"not null" binding:"required"`
	ZipCode          string    `json:"zipCode" gorm:"not null" binding:"required"`
	Country          string    `json:"country" gorm:"default:'US'" binding:""`
	Type             string    `json:"type" gorm:"not null" binding:"required,oneof=House Condo Land"`
	Tags             pq.StringArray `json:"tags" gorm:"type:text[]" binding:"-"`
	FormattedAddress string    `json:"formattedAddress" gorm:""`
	Latitude         *float64  `json:"latitude" gorm:""`
	Longitude        *float64  `json:"longitude" gorm:""`
	CreatedAt        time.Time `json:"createdAt"`
	UpdatedAt        time.Time `json:"updatedAt"`
}

// BeforeCreate hook to generate UUID
func (c *Contact) BeforeCreate(tx *gorm.DB) error {
	if c.ID == "" {
		c.ID = uuid.New().String()
	}
	return nil
}

func (a *Address) BeforeCreate(tx *gorm.DB) error {
	if a.ID == "" {
		a.ID = uuid.New().String()
	}
	return nil
}

// OpenHouse represents an open house event
type OpenHouse struct {
	ID        string    `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	AddressID string    `json:"addressId" gorm:"type:uuid;not null" binding:"required"`
	Address   *Address  `json:"address" gorm:"foreignKey:AddressID"`
	StartTime time.Time `json:"startTime" gorm:"not null" binding:"required"`
	EndTime   time.Time `json:"endTime" gorm:"not null" binding:"required"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

// BeforeCreate hook to generate UUID
func (oh *OpenHouse) BeforeCreate(tx *gorm.DB) error {
	if oh.ID == "" {
		oh.ID = uuid.New().String()
	}
	return nil
}

// OpenHouseVisitor represents a visitor who attended an open house
type OpenHouseVisitor struct {
	ID          string    `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	OpenHouseID string    `json:"openHouseId" gorm:"type:uuid;not null"`
	OpenHouse   *OpenHouse `json:"openHouse,omitempty" gorm:"foreignKey:OpenHouseID"`
	Name        string    `json:"name" gorm:"not null" binding:"required"`
	Phone       string    `json:"phone" gorm:""`
	Email       string    `json:"email" gorm:""`
	Notes       string    `json:"notes" gorm:"type:text"`
	ContactID   *string   `json:"contactId" gorm:"type:uuid"` // Reference to contact if converted
	Contact     *Contact  `json:"contact,omitempty" gorm:"foreignKey:ContactID"`
	CreatedAt   time.Time `json:"createdAt"`
	UpdatedAt   time.Time `json:"updatedAt"`
}

// BeforeCreate hook to generate UUID
func (ohv *OpenHouseVisitor) BeforeCreate(tx *gorm.DB) error {
	if ohv.ID == "" {
		ohv.ID = uuid.New().String()
	}
	return nil
}


// User represents a user in the system
type User struct {
	ID        string    `json:"id" gorm:"type:uuid;primary_key;default:gen_random_uuid()"`
	Username  string    `json:"username" gorm:"unique;not null" binding:"required"`
	Password  string    `json:"-" gorm:"not null" binding:"required"` // "-" excludes from JSON
	Email     string    `json:"email" gorm:"unique;not null" binding:"required,email"`
	FirstName string    `json:"firstName" gorm:"not null" binding:"required"`
	LastName  string    `json:"lastName" gorm:"not null" binding:"required"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

// BeforeCreate hook to generate UUID and hash password
func (u *User) BeforeCreate(tx *gorm.DB) error {
	if u.ID == "" {
		u.ID = uuid.New().String()
	}
	
	// Hash password before saving
	if u.Password != "" {
		hashedPassword, err := bcrypt.GenerateFromPassword([]byte(u.Password), bcrypt.DefaultCost)
		if err != nil {
			return err
		}
		u.Password = string(hashedPassword)
	}
	
	return nil
}

// CheckPassword verifies if the provided password matches the user's password
func (u *User) CheckPassword(password string) bool {
	err := bcrypt.CompareHashAndPassword([]byte(u.Password), []byte(password))
	return err == nil
}
