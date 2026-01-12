package handlers

import (
	"net/http"
	"remapcrm-backend/internal/models"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

type OpenHouseHandler struct {
	DB *gorm.DB
}

func NewOpenHouseHandler(db *gorm.DB) *OpenHouseHandler {
	return &OpenHouseHandler{DB: db}
}

// GetOpenHouses retrieves all open houses with their addresses
func (h *OpenHouseHandler) GetOpenHouses(c *gin.Context) {
	if h.DB == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var openHouses []models.OpenHouse
	if err := h.DB.Preload("Address").Find(&openHouses).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch open houses"})
		return
	}

	c.JSON(http.StatusOK, openHouses)
}

// GetOpenHouse retrieves a single open house by ID
func (h *OpenHouseHandler) GetOpenHouse(c *gin.Context) {
	id := c.Param("id")
	
	if h.DB == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var openHouse models.OpenHouse
	if err := h.DB.Preload("Address").First(&openHouse, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Open house not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch open house"})
		return
	}

	c.JSON(http.StatusOK, openHouse)
}

// CreateOpenHouse creates a new open house
func (h *OpenHouseHandler) CreateOpenHouse(c *gin.Context) {
	if h.DB == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var openHouse models.OpenHouse
	if err := c.ShouldBindJSON(&openHouse); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Verify the address exists
	var address models.Address
	if err := h.DB.First(&address, "id = ?", openHouse.AddressID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusBadRequest, gin.H{"error": "Address not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify address"})
		return
	}

	// Validate that start time is before end time
	if !openHouse.StartTime.Before(openHouse.EndTime) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Start time must be before end time"})
		return
	}

	if err := h.DB.Create(&openHouse).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create open house"})
		return
	}

	// Load the address relationship
	h.DB.Preload("Address").First(&openHouse, "id = ?", openHouse.ID)

	c.JSON(http.StatusCreated, openHouse)
}

// UpdateOpenHouse updates an existing open house
func (h *OpenHouseHandler) UpdateOpenHouse(c *gin.Context) {
	id := c.Param("id")
	
	if h.DB == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var openHouse models.OpenHouse
	if err := h.DB.First(&openHouse, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Open house not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch open house"})
		return
	}

	var updateData models.OpenHouse
	if err := c.ShouldBindJSON(&updateData); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Verify the address exists if it's being updated
	if updateData.AddressID != "" {
		var address models.Address
		if err := h.DB.First(&address, "id = ?", updateData.AddressID).Error; err != nil {
			if err == gorm.ErrRecordNotFound {
				c.JSON(http.StatusBadRequest, gin.H{"error": "Address not found"})
				return
			}
			c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to verify address"})
			return
		}
	}

	// Validate that start time is before end time
	if !updateData.StartTime.IsZero() && !updateData.EndTime.IsZero() && !updateData.StartTime.Before(updateData.EndTime) {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Start time must be before end time"})
		return
	}

	if err := h.DB.Model(&openHouse).Updates(updateData).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update open house"})
		return
	}

	// Load the address relationship
	h.DB.Preload("Address").First(&openHouse, "id = ?", openHouse.ID)

	c.JSON(http.StatusOK, openHouse)
}

// DeleteOpenHouse deletes an open house
func (h *OpenHouseHandler) DeleteOpenHouse(c *gin.Context) {
	id := c.Param("id")
	
	if h.DB == nil {
		c.JSON(http.StatusServiceUnavailable, gin.H{"error": "Database not available"})
		return
	}

	var openHouse models.OpenHouse
	if err := h.DB.First(&openHouse, "id = ?", id).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Open house not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch open house"})
		return
	}

	if err := h.DB.Delete(&openHouse).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete open house"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Open house deleted successfully"})
}


// GetOpenHouseVisitors retrieves all visitors for a specific open house
func (h *OpenHouseHandler) GetOpenHouseVisitors(c *gin.Context) {
	openHouseID := c.Param("id")

	var visitors []models.OpenHouseVisitor
	if err := h.DB.Where("open_house_id = ?", openHouseID).Find(&visitors).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch visitors"})
		return
	}

	c.JSON(http.StatusOK, visitors)
}

// CreateOpenHouseVisitor adds a new visitor to an open house
func (h *OpenHouseHandler) CreateOpenHouseVisitor(c *gin.Context) {
	openHouseID := c.Param("id")

	var visitor models.OpenHouseVisitor
	if err := c.ShouldBindJSON(&visitor); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Set the open house ID
	visitor.OpenHouseID = openHouseID

	if err := h.DB.Create(&visitor).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create visitor entry"})
		return
	}

	c.JSON(http.StatusCreated, visitor)
}

// UpdateOpenHouseVisitor updates a visitor entry
func (h *OpenHouseHandler) UpdateOpenHouseVisitor(c *gin.Context) {
	visitorID := c.Param("visitorId")

	var visitor models.OpenHouseVisitor
	if err := h.DB.First(&visitor, "id = ?", visitorID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Visitor not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch visitor"})
		return
	}

	var updateData models.OpenHouseVisitor
	if err := c.ShouldBindJSON(&updateData); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	if err := h.DB.Model(&visitor).Updates(updateData).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update visitor"})
		return
	}

	c.JSON(http.StatusOK, visitor)
}

// DeleteOpenHouseVisitor removes a visitor entry
func (h *OpenHouseHandler) DeleteOpenHouseVisitor(c *gin.Context) {
	visitorID := c.Param("visitorId")

	if err := h.DB.Delete(&models.OpenHouseVisitor{}, "id = ?", visitorID).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to delete visitor"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Visitor deleted successfully"})
}

// LinkVisitorToContact links a visitor to a contact
func (h *OpenHouseHandler) LinkVisitorToContact(c *gin.Context) {
	visitorID := c.Param("visitorId")
	
	var requestData struct {
		ContactID string `json:"contactId" binding:"required"`
	}
	
	if err := c.ShouldBindJSON(&requestData); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	var visitor models.OpenHouseVisitor
	if err := h.DB.First(&visitor, "id = ?", visitorID).Error; err != nil {
		if err == gorm.ErrRecordNotFound {
			c.JSON(http.StatusNotFound, gin.H{"error": "Visitor not found"})
			return
		}
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch visitor"})
		return
	}

	// Update visitor with contact ID
	visitor.ContactID = &requestData.ContactID
	if err := h.DB.Save(&visitor).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to link visitor to contact"})
		return
	}

	c.JSON(http.StatusOK, visitor)
}

