package handlers

import (
	"net/http"
	"remapcrm-backend/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type AddressHandler struct {
	DB *gorm.DB
}

func NewAddressHandler(db *gorm.DB) *AddressHandler {
	return &AddressHandler{DB: db}
}

// GetAllAddresses retrieves all addresses (both standalone and contact-associated)
func (h *AddressHandler) GetAllAddresses(c *gin.Context) {
	// Get all addresses with explicit tags field selection
	var addresses []map[string]interface{}
	if err := h.DB.Table("addresses").Select("*").Find(&addresses).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch addresses"})
		return
	}

	// Transform to include contact names
	var result []map[string]interface{}
	for _, addr := range addresses {
		// Add contact name if address is associated with a contact
		if contactID, ok := addr["contact_id"]; ok && contactID != nil {
			var contact models.Contact
			if err := h.DB.Where("id = ?", contactID).First(&contact).Error; err == nil {
				addr["contactName"] = contact.FirstName + " " + contact.LastName
			}
		}
		
		result = append(result, addr)
	}

	c.JSON(http.StatusOK, result)
}

// CreateStandaloneAddress creates a new standalone address (not associated with a contact)
func (h *AddressHandler) CreateStandaloneAddress(c *gin.Context) {
	var address models.Address
	if err := c.ShouldBindJSON(&address); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Ensure ContactID is nil for standalone addresses
	address.ContactID = nil

	if err := h.DB.Create(&address).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create address"})
		return
	}

	c.JSON(http.StatusCreated, address)
}

// GetStandaloneAddresses retrieves only standalone addresses (not associated with contacts)
func (h *AddressHandler) GetStandaloneAddresses(c *gin.Context) {
	var addresses []models.Address
	if err := h.DB.Where("contact_id IS NULL").Find(&addresses).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch standalone addresses"})
		return
	}

	c.JSON(http.StatusOK, addresses)
}

// UpdateStandaloneAddress updates a standalone address
func (h *AddressHandler) UpdateStandaloneAddress(c *gin.Context) {
	id := c.Param("id")

	var address models.Address
	if err := h.DB.Where("id = ? AND contact_id IS NULL", id).First(&address).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Standalone address not found"})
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

	// Ensure we don't accidentally associate with a contact
	updateData.ContactID = nil

	if err := h.DB.Model(&address).Updates(updateData).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update address"})
		return
	}

	c.JSON(http.StatusOK, address)
}

// DeleteStandaloneAddress deletes a standalone address
func (h *AddressHandler) DeleteStandaloneAddress(c *gin.Context) {
	id := c.Param("id")

	// Only allow deletion of standalone addresses (not associated with contacts)
	if err := h.DB.Where("id = ? AND contact_id IS NULL", id).Delete(&models.Address{}).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete address"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Address deleted successfully"})
}

// GetFrequentTags returns the most frequently used tags for the current user
func (h *AddressHandler) GetFrequentTags(c *gin.Context) {
	userID := c.GetString("user_id")
	if userID == "" {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "User not authenticated"})
		return
	}

	// Query to get most frequent tags from all addresses (for now, since it's single-user)
	var tagCounts []struct {
		Tag   string `json:"tag"`
		Count int    `json:"count"`
	}

	// SQL query to unnest tags array and count occurrences
	query := `
		SELECT unnest(tags) as tag, COUNT(*) as count
		FROM addresses 
		WHERE tags IS NOT NULL AND array_length(tags, 1) > 0
		GROUP BY unnest(tags)
		ORDER BY count DESC
		LIMIT 10
	`

	if err := h.DB.Raw(query).Scan(&tagCounts).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch frequent tags"})
		return
	}

	// Extract just the tag names
	tags := make([]string, len(tagCounts))
	for i, tc := range tagCounts {
		tags[i] = tc.Tag
	}

	// Add essential property tags if not already present
	essentialTags := []string{"Investment", "Luxury", "Waterfront", "Pool"}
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
