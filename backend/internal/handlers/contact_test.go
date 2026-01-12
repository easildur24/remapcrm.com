package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"remapcrm-backend/internal/models"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/assert"
)

func TestContactHandler_GetContacts_WithoutDB(t *testing.T) {
	// Set Gin to test mode
	gin.SetMode(gin.TestMode)

	// Create a new handler without database
	handler := NewContactHandler(nil)

	// Create a new Gin router
	router := gin.New()
	router.GET("/contacts", handler.GetContacts)

	// Create a request
	req, _ := http.NewRequest("GET", "/contacts", nil)
	w := httptest.NewRecorder()

	// Perform the request
	router.ServeHTTP(w, req)

	// Assert the response
	assert.Equal(t, http.StatusOK, w.Code)

	var contacts []models.Contact
	err := json.Unmarshal(w.Body.Bytes(), &contacts)
	assert.NoError(t, err)
	assert.Len(t, contacts, 2) // Mock data returns 2 contacts
	assert.Equal(t, "John", contacts[0].FirstName)
	assert.Equal(t, "Jane", contacts[1].FirstName)
}

func TestContactHandler_CreateContact_WithoutDB(t *testing.T) {
	gin.SetMode(gin.TestMode)

	handler := NewContactHandler(nil)
	router := gin.New()
	router.POST("/contacts", handler.CreateContact)

	contact := models.Contact{
		FirstName: "Test",
		LastName:  "User",
		Email:     "test@example.com",
		Phone:     "+1-555-0123",
	}

	jsonData, _ := json.Marshal(contact)
	req, _ := http.NewRequest("POST", "/contacts", bytes.NewBuffer(jsonData))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	// Should return service unavailable when no database
	assert.Equal(t, http.StatusServiceUnavailable, w.Code)
}

func TestContactHandler_GetContact_WithoutDB(t *testing.T) {
	gin.SetMode(gin.TestMode)

	handler := NewContactHandler(nil)
	router := gin.New()
	router.GET("/contacts/:id", handler.GetContact)

	req, _ := http.NewRequest("GET", "/contacts/123", nil)
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	// Should return service unavailable when no database
	assert.Equal(t, http.StatusServiceUnavailable, w.Code)
}

func TestContactHandler_CreateContact_InvalidData(t *testing.T) {
	gin.SetMode(gin.TestMode)

	handler := NewContactHandler(nil)
	router := gin.New()
	router.POST("/contacts", handler.CreateContact)

	// Invalid JSON
	req, _ := http.NewRequest("POST", "/contacts", bytes.NewBufferString("invalid json"))
	req.Header.Set("Content-Type", "application/json")
	w := httptest.NewRecorder()

	router.ServeHTTP(w, req)

	assert.Equal(t, http.StatusServiceUnavailable, w.Code) // No DB available
}
