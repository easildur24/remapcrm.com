package api

import (
	"remapcrm-backend/internal/handlers"
	"remapcrm-backend/internal/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
	"gorm.io/gorm"
)

func SetupRouter(db *gorm.DB) *gin.Engine {
	router := gin.Default()

	// CORS middleware
	config := cors.DefaultConfig()
	config.AllowAllOrigins = true
	config.AllowMethods = []string{"GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"}
	config.AllowHeaders = []string{"Origin", "Content-Length", "Content-Type", "Authorization"}
	router.Use(cors.New(config))

	// Initialize handlers
	contactHandler := handlers.NewContactHandler(db)
	addressHandler := handlers.NewAddressHandler(db)
	authHandler := &handlers.AuthHandler{DB: db}
	openHouseHandler := handlers.NewOpenHouseHandler(db)

	// Health check endpoint
	router.GET("/health", func(c *gin.Context) {
		c.JSON(200, gin.H{
			"status":  "ok",
			"message": "RemapCRM API is running",
			"service": "remapcrm-backend",
		})
	})

	// API routes
	api := router.Group("/api")
	{
		// Authentication routes (public)
		auth := api.Group("/auth")
		{
			auth.POST("/login", authHandler.Login)
			auth.POST("/register", authHandler.Register)
		}

		// Protected routes (require authentication)
		protected := api.Group("/")
		protected.Use(middleware.AuthMiddleware())
		{
			// User profile
			protected.GET("/me", authHandler.Me)
			
			// Dashboard stats
			protected.GET("/dashboard/stats", contactHandler.GetDashboardStats)

			// Contact routes
			contacts := protected.Group("/contacts")
			{
				contacts.GET("", contactHandler.GetContacts)
				contacts.POST("", contactHandler.CreateContact)
				contacts.GET("/:id", contactHandler.GetContact)
				contacts.PUT("/:id", contactHandler.UpdateContact)
				contacts.DELETE("/:id", contactHandler.DeleteContact)
				
				// Contact tag routes
				contacts.GET("/frequent-tags", contactHandler.GetFrequentContactTags)
			}
			

			// Address routes (contact-associated)
			addresses := protected.Group("/addresses")
			{
				addresses.POST("", contactHandler.CreateAddress)
				addresses.PUT("/:id", contactHandler.UpdateAddress)
				addresses.DELETE("/:id", contactHandler.DeleteAddress)
				
				// Standalone address routes
				addresses.GET("/all", addressHandler.GetAllAddresses)
				addresses.GET("/standalone", addressHandler.GetStandaloneAddresses)
				addresses.POST("/standalone", addressHandler.CreateStandaloneAddress)
				addresses.PUT("/standalone/:id", addressHandler.UpdateStandaloneAddress)
				addresses.DELETE("/standalone/:id", addressHandler.DeleteStandaloneAddress)
				
				// Tag-related routes
				addresses.GET("/frequent-tags", addressHandler.GetFrequentTags)
			}

			// Open House routes
			openHouses := protected.Group("/open-houses")
			{
				openHouses.GET("", openHouseHandler.GetOpenHouses)
				openHouses.GET("/:id", openHouseHandler.GetOpenHouse)
				openHouses.POST("", openHouseHandler.CreateOpenHouse)
				openHouses.PUT("/:id", openHouseHandler.UpdateOpenHouse)
				openHouses.DELETE("/:id", openHouseHandler.DeleteOpenHouse)
				
				// Visitor log routes
				openHouses.GET("/:id/visitors", openHouseHandler.GetOpenHouseVisitors)
				openHouses.POST("/:id/visitors", openHouseHandler.CreateOpenHouseVisitor)
				openHouses.PUT("/:id/visitors/:visitorId", openHouseHandler.UpdateOpenHouseVisitor)
				openHouses.DELETE("/:id/visitors/:visitorId", openHouseHandler.DeleteOpenHouseVisitor)
				openHouses.POST("/:id/visitors/:visitorId/link-contact", openHouseHandler.LinkVisitorToContact)
			}
		}
	}

	return router
}
