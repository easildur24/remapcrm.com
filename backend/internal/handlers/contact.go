package handlers

import (
	"net/http"
	"regexp"
	"strings"
	"remapcrm-backend/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

// Helper function to convert string to *string
func stringPtr(s string) *string {
	return &s
}

// Helper function to validate email format
func isValidEmail(email string) bool {
	emailRegex := regexp.MustCompile(`^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$`)
	return emailRegex.MatchString(email)
}

type ContactHandler struct {
	db *gorm.DB
}

func NewContactHandler(db *gorm.DB) *ContactHandler {
	return &ContactHandler{db: db}
}

// GetContacts retrieves all contacts
func (h *ContactHandler) GetContacts(c *gin.Context) {
	if h.db == nil {
		// Return mock data when database is not available
		mockContacts := []models.Contact{
			{
				ID:        "1",
				FirstName: "John",
				LastName:  "Doe",
				Email:     stringPtr("john.doe@example.com"),
				Phone:     stringPtr("+1-555-0123"),
				Addresses: []models.Address{
					{
						ID:      "1",
						Street:  "123 Main St",
						City:    "New York",
						State:   "NY",
						ZipCode: "10001",
						Type:    "home",
					},
				},
			},
			{
				ID:        "2",
				FirstName: "Jane",
				LastName:  "Smith",
				Email:     stringPtr("jane.smith@example.com"),
				Phone:     stringPtr("+1-555-0124"),
				Addresses: []models.Address{
					{
						ID:      "2",
						Street:  "456 Oak Ave",
						City:    "Los Angeles",
						State:   "CA",
						ZipCode: "90210",
						Type:    "work",
					},
				},
			},
		}
		c.JSON(http.StatusOK, mockContacts)
		return
	}

	var contacts []models.Contact
	if err := h.db.Preload("Addresses").Find(&contacts).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch contacts"})
		return
	}

	c.JSON(http.StatusOK, contacts)
}

// GetContact retrieves a single contact by ID
func (h *ContactHandler) GetContact(c *gin.Context) {
	id := c.Param("id")

	if h.db == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var contact models.Contact
	if err := h.db.Preload("Addresses").First(&contact, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Contact not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch contact"})
		return
	}

	c.JSON(http.StatusOK, contact)
}

// CreateContact creates a new contact
func (h *ContactHandler) CreateContact(c *gin.Context) {
	if h.db == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var contact models.Contact
	if err := c.ShouldBindJSON(&contact); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Custom validation: require at least email OR phone
	emailEmpty := contact.Email == nil || *contact.Email == ""
	phoneEmpty := contact.Phone == nil || *contact.Phone == ""
	
	if emailEmpty && phoneEmpty {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Either email or phone number is required"})
		return
	}

	// Validate email format if provided
	if !emailEmpty && !isValidEmail(*contact.Email) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Please enter a valid email address"})
		return
	}

	// Convert empty strings to nil for proper NULL handling in database
	if contact.Email != nil && *contact.Email == "" {
		contact.Email = nil
	}
	if contact.Phone != nil && *contact.Phone == "" {
		contact.Phone = nil
	}

	if err := h.db.Create(&contact).Error; err != nil {
		// Handle unique constraint violations with user-friendly messages
		if strings.Contains(err.Error(), "contacts_email_unique") || strings.Contains(err.Error(), "email") {
			c.JSON(http.StatusConflict, gin.H{"error": "A contact with this email address already exists"})
			return
		}
		if strings.Contains(err.Error(), "phone") && strings.Contains(err.Error(), "unique") {
			c.JSON(http.StatusConflict, gin.H{"error": "A contact with this phone number already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create contact"})
		return
	}

	c.JSON(http.StatusCreated, contact)
}

// UpdateContact updates an existing contact
func (h *ContactHandler) UpdateContact(c *gin.Context) {
	id := c.Param("id")

	if h.db == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var contact models.Contact
	if err := h.db.First(&contact, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Contact not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch contact"})
		return
	}

	var updateData models.Contact
	if err := c.ShouldBindJSON(&updateData); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Custom validation: require at least email OR phone
	emailEmpty := updateData.Email == nil || *updateData.Email == ""
	phoneEmpty := updateData.Phone == nil || *updateData.Phone == ""
	
	if emailEmpty && phoneEmpty {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Either email or phone number is required"})
		return
	}

	// Validate email format if provided
	if !emailEmpty && !isValidEmail(*updateData.Email) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Please enter a valid email address"})
		return
	}

	// Convert empty strings to nil for proper NULL handling in database
	if updateData.Email != nil && *updateData.Email == "" {
		updateData.Email = nil
	}
	if updateData.Phone != nil && *updateData.Phone == "" {
		updateData.Phone = nil
	}

	if err := h.db.Model(&contact).Updates(updateData).Error; err != nil {
		// Handle unique constraint violations with user-friendly messages
		if strings.Contains(err.Error(), "contacts_email_unique") || strings.Contains(err.Error(), "email") {
			c.JSON(http.StatusConflict, gin.H{"error": "A contact with this email address already exists"})
			return
		}
		if strings.Contains(err.Error(), "phone") && strings.Contains(err.Error(), "unique") {
			c.JSON(http.StatusConflict, gin.H{"error": "A contact with this phone number already exists"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update contact"})
		return
	}

	c.JSON(http.StatusOK, contact)
}

// DeleteContact deletes a contact
func (h *ContactHandler) DeleteContact(c *gin.Context) {
	id := c.Param("id")

	if h.db == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	if err := h.db.Delete(&models.Contact{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete contact"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Contact deleted successfully"})
}

// GetDashboardStats returns statistics for the homepage dashboard
func (h *ContactHandler) GetDashboardStats(c *gin.Context) {
	if h.db == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	// Get total contacts
	var totalContacts int64
	h.db.Model(&models.Contact{}).Count(&totalContacts)

	// Get buyer contacts (contacts tagged as "Buyer")
	var buyerContacts int64
	h.db.Model(&models.Contact{}).
		Where("'Buyer' = ANY(tags)").
		Count(&buyerContacts)

	// Get seller contacts (contacts tagged as "Seller")
	var sellerContacts int64
	h.db.Model(&models.Contact{}).
		Where("'Seller' = ANY(tags)").
		Count(&sellerContacts)

	// Get total properties tracked
	var totalProperties int64
	h.db.Model(&models.Address{}).Count(&totalProperties)

	stats := map[string]interface{}{
		"totalContacts":    totalContacts,
		"buyerContacts":    buyerContacts,
		"sellerContacts":   sellerContacts,
		"propertiesTracked": totalProperties,
	}

	c.JSON(http.StatusOK, stats)
}

// GetFrequentContactTags returns the most frequently used tags for contacts
func (h *ContactHandler) GetFrequentContactTags(c *gin.Context) {
	userID := c.GetString("user_id")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	// Query to get most frequent contact tags
	var tagCounts []struct {
		Tag   string `json:"tag"`
		Count int    `json:"count"`
	}

	// SQL query to unnest contact tags array and count occurrences
	query := `
		SELECT unnest(tags) as tag, COUNT(*) as count
		FROM contacts 
		WHERE tags IS NOT NULL AND array_length(tags, 1) > 0
		GROUP BY unnest(tags)
		ORDER BY count DESC
		LIMIT 10
	`

	if err := h.db.Raw(query).Scan(&tagCounts).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch frequent contact tags"})
		return
	}

	// Extract just the tag names
	tags := make([]string, len(tagCounts))
	for i, tc := range tagCounts {
		tags[i] = tc.Tag
	}

	// Add essential contact tags if not already present
	essentialTags := []string{"Buyer", "Seller", "Investor", "Referral Partner"}
	for _, essential := range essentialTags {
		found := false
		for _, existing := range tags {
			if existing == essential {
				found = true
				break
			}
		}
		if !found && len(tags) < 10 {
			tags = append(tags, essential)
		}
	}

	c.JSON(http.StatusOK, gin.H{"tags": tags})
}

// CreateAddress creates a new address for a contact
func (h *ContactHandler) CreateAddress(c *gin.Context) {
	if h.db == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var address models.Address
	if err := c.ShouldBindJSON(&address); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.db.Create(&address).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create address"})
		return
	}

	c.JSON(http.StatusCreated, address)
}

// UpdateAddress updates an existing address
func (h *ContactHandler) UpdateAddress(c *gin.Context) {
	id := c.Param("id")

	if h.db == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var address models.Address
	if err := h.db.First(&address, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Address not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch address"})
		return
	}

	var updateData models.Address
	if err := c.ShouldBindJSON(&updateData); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.db.Model(&address).Updates(updateData).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update address"})
		return
	}

	c.JSON(http.StatusOK, address)
}

// DeleteAddress deletes an address
func (h *ContactHandler) DeleteAddress(c *gin.Context) {
	id := c.Param("id")

	if h.db == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	if err := h.db.Delete(&models.Address{}, "id = ?", id).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete address"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Address deleted successfully"})
}

